import fs from "fs";
import path from "path";
import { supabase, isSupabaseConfigured } from "./supabase";
import { safeUuid } from "./supabase-services";
import { validateOutboundBookingEmail } from "./booking-email-filter";
import firebaseConfig from "../../firebase-applet-config.json";

export interface StoredGmailConnection {
  id: string;
  user_id: string | null;
  google_email: string;
  google_user_id?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  access_token: string;
  refresh_token?: string | null;
  token_expires_at?: string | null;
  scope?: string | null;
  token_type?: string | null;
  status: string; // 'connected' | 'active' | 'disconnected' | 'expired' | 'revoked'
  last_sync_at?: string | null;
  sync_history_id?: string | null;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ClientGmailStatusResponse {
  isConnected: boolean;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  lastSyncAt?: string | null;
  tokenExpiresAt?: string | null;
  accessToken?: string | null;
}

const SERVER_STORAGE_FILE = path.join(process.cwd(), ".server_gmail_connections.json");

// Circuit breaker to stop hammering Google OAuth token endpoint when a refresh_token is permanently invalid/revoked/client-mismatched
const refreshFailureCooldowns = new Map<
  string,
  { until: number; errorCode: string; message: string }
>();

function clearRefreshCooldown(email?: string | null): void {
  if (!email) return;
  refreshFailureCooldowns.delete(email.trim().toLowerCase());
}

function getConnectionStatusPriority(status?: string | null): number {
  const s = (status || "").toLowerCase();
  if (s === "connected" || s === "active") return 3;
  if (s === "reauth_required" || s === "expired") return 1;
  if (s === "disconnected" || s === "revoked") return 0;
  return 2;
}

function sortConnectionsByHealthAndRecency(list: StoredGmailConnection[]): StoredGmailConnection[] {
  return [...list].sort((a, b) => {
    const prioDiff = getConnectionStatusPriority(b.status) - getConnectionStatusPriority(a.status);
    if (prioDiff !== 0) return prioDiff;

    const aHasRefresh = a.refresh_token ? 1 : 0;
    const bHasRefresh = b.refresh_token ? 1 : 0;
    if (bHasRefresh !== aHasRefresh) return bHasRefresh - aHasRefresh;

    return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
  });
}

/**
 * Resolves Google OAuth credentials safely from environment or configuration
 */
export function resolveGoogleCredentials(): { clientId: string; clientSecret: string } {
  const clientId =
    process.env.GOOGLE_CLIENT_ID ||
    (firebaseConfig as { oAuthClientId?: string })?.oAuthClientId ||
    "463842413221-vie9drapegc0vcaduqpc54lpfjmp70ho.apps.googleusercontent.com";

  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.CLIENT_SECRET || "";

  return { clientId, clientSecret };
}

/**
 * Server-side fallback persistence to guarantee tokens are never lost across refreshes,
 * even if Supabase schema cache hasn't registered gmail_connections yet.
 */
function readServerFallbackStorage(): StoredGmailConnection[] {
  try {
    if (fs.existsSync(SERVER_STORAGE_FILE)) {
      const content = fs.readFileSync(SERVER_STORAGE_FILE, "utf-8");
      return JSON.parse(content) as StoredGmailConnection[];
    }
  } catch (err) {
    console.warn("[ServerGmailToken] Error reading fallback storage:", err);
  }
  return [];
}

function writeServerFallbackStorage(connections: StoredGmailConnection[]): void {
  try {
    fs.writeFileSync(SERVER_STORAGE_FILE, JSON.stringify(connections, null, 2), "utf-8");
  } catch (err) {
    console.warn("[ServerGmailToken] Error writing fallback storage:", err);
  }
}

/**
 * Saves or updates connection in server fallback store
 */
function saveToFallbackStore(connection: StoredGmailConnection): void {
  const list = readServerFallbackStorage();
  const existingIdx = list.findIndex(
    (c) =>
      c.id === connection.id ||
      c.google_email.toLowerCase() === connection.google_email.toLowerCase() ||
      (connection.user_id && c.user_id === connection.user_id),
  );

  const safeStatus =
    connection.status && connection.status !== "expired" ? connection.status : "connected";

  if (existingIdx >= 0) {
    const prev = list[existingIdx];
    list[existingIdx] = {
      ...prev,
      ...connection,
      status: safeStatus !== "disconnected" ? safeStatus : prev.status || "connected",
      // Retain existing refresh token if new one is missing
      refresh_token: connection.refresh_token || prev.refresh_token || null,
      updated_at: new Date().toISOString(),
    };
  } else {
    list.push({
      ...connection,
      status: safeStatus,
    });
  }

  writeServerFallbackStorage(list);
}

/**
 * Finds active connection from server fallback store
 */
function getFromFallbackStore(userId?: string | null): StoredGmailConnection | null {
  const list = readServerFallbackStorage().filter((c) => c.status !== "disconnected");
  const validUserUuid = safeUuid(userId);

  if (validUserUuid) {
    const userMatches = sortConnectionsByHealthAndRecency(
      list.filter((c) => c.user_id === validUserUuid),
    );
    if (userMatches[0]) return userMatches[0];
  }

  // Fallback to healthiest & most recently updated account that hasn't been explicitly disconnected
  const sorted = sortConnectionsByHealthAndRecency(list);
  return sorted[0] || null;
}

/**
 * Saves a Gmail connection to Supabase gmail_connections table,
 * and maintains server fallback store.
 */
export async function persistGmailConnection(connection: StoredGmailConnection): Promise<boolean> {
  // Always update server fallback storage
  saveToFallbackStore(connection);

  if (!isSupabaseConfigured) {
    return true;
  }

  try {
    const validUserUuid = safeUuid(connection.user_id);
    const dbPayload = {
      user_id: validUserUuid,
      google_email: connection.google_email,
      google_user_id: connection.google_user_id || null,
      display_name: connection.display_name || connection.google_email,
      avatar_url: connection.avatar_url || null,
      access_token: connection.access_token,
      refresh_token: connection.refresh_token || null,
      token_expires_at: connection.token_expires_at || null,
      scope: connection.scope || null,
      token_type: connection.token_type || "Bearer",
      status: connection.status || "connected",
      last_sync_at: connection.last_sync_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Attempt upsert in Supabase gmail_connections
    const { error } = await supabase
      .from("gmail_connections")
      .upsert(dbPayload, { onConflict: "user_id,google_email" });

    if (error) {
      // If error code is PGRST205, table not migrated yet; fallback store is active
      if (error.code === "PGRST205") {
        console.warn(
          "[ServerGmailToken] Supabase gmail_connections table pending migration in project. Saved to secure server storage.",
        );
      } else {
        console.warn("[ServerGmailToken] Supabase gmail_connections upsert notice:", error.message);
      }
      return false;
    }

    console.log(
      "[ServerGmailToken] Successfully persisted Gmail connection to Supabase for:",
      connection.google_email,
    );
    return true;
  } catch (err) {
    console.warn("[ServerGmailToken] Could not persist to Supabase:", err);
    return false;
  }
}

/**
 * Refreshes an expired access token using Google OAuth2 token endpoint and stored refresh_token
 */
export async function refreshGoogleAccessToken(
  connection: StoredGmailConnection,
): Promise<{ success: boolean; accessToken?: string; tokenExpiresAt?: string; error?: string }> {
  if (!connection.refresh_token) {
    console.warn(
      `[ServerGmailToken] Cannot refresh token for ${connection.google_email}: No refresh_token stored.`,
    );
    return { success: false, error: "No refresh_token stored for this connection." };
  }

  const emailKey = connection.google_email.trim().toLowerCase();
  const activeCooldown = refreshFailureCooldowns.get(emailKey);
  if (activeCooldown && Date.now() < activeCooldown.until) {
    return { success: false, error: activeCooldown.message };
  }

  const { clientId, clientSecret } = resolveGoogleCredentials();

  if (!clientSecret) {
    const errorMsg = "client_secret is missing.";
    refreshFailureCooldowns.set(emailKey, {
      until: Date.now() + 10 * 60 * 1000,
      errorCode: "missing_client_secret",
      message: errorMsg,
    });
    console.warn(
      `[ServerGmailToken] Cannot refresh Google token for ${connection.google_email}: client_secret is missing. Interactive re-authorization via popup required.`,
    );
    return { success: false, error: errorMsg };
  }

  console.log(
    `[ServerGmailToken] Refreshing expired access token for ${connection.google_email}...`,
  );

  try {
    const postBody = new URLSearchParams({
      client_id: clientId,
      refresh_token: connection.refresh_token,
      grant_type: "refresh_token",
      client_secret: clientSecret,
    });

    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: postBody.toString(),
    });

    const data = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
      scope?: string;
      token_type?: string;
      error?: string;
      error_description?: string;
    };

    if (!response.ok || !data.access_token) {
      const errorCode = data.error || `http_${response.status}`;
      const errorDetail =
        data.error_description || data.error || "Token refresh rejected by Google.";
      const errorMsg = `${errorCode}: ${errorDetail}`;
      console.warn(
        `[ServerGmailToken] Google token refresh failed (${response.status} ${errorCode}) for ${connection.google_email}: ${errorDetail}`,
      );

      // Apply circuit breaker on terminal OAuth errors to avoid hammering Google every 30s
      const isTerminal =
        response.status === 400 ||
        response.status === 401 ||
        ["invalid_grant", "unauthorized_client", "invalid_client"].includes(errorCode);
      const cooldownMs = isTerminal ? 15 * 60 * 1000 : 60 * 1000;
      refreshFailureCooldowns.set(emailKey, {
        until: Date.now() + cooldownMs,
        errorCode,
        message: errorMsg,
      });

      // Preserve the connection record so account isn't cleared, but record diagnostic error
      connection.metadata = {
        ...(connection.metadata || {}),
        refresh_error: errorMsg,
        refresh_error_at: new Date().toISOString(),
      };
      // If refresh_token is definitively revoked or client-mismatched, clear stale refresh_token
      // on the local record so background sync pauses cleanly until the user reconnects.
      if (isTerminal) {
        connection.refresh_token = null;
        if (connection.status === "expired") {
          connection.status = "reauth_required";
        }
        saveToFallbackStore(connection);
      }

      return { success: false, error: errorMsg };
    }

    clearRefreshCooldown(emailKey);
    const expiresIn = data.expires_in || 3599;
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    connection.access_token = data.access_token;
    connection.token_expires_at = tokenExpiresAt;
    connection.status = "connected";
    connection.metadata = {
      ...(connection.metadata || {}),
      refresh_error: null,
      last_refreshed_at: new Date().toISOString(),
    };
    connection.updated_at = new Date().toISOString();

    if (data.scope) {
      connection.scope = data.scope;
    }

    await persistGmailConnection(connection);

    console.log(
      `[ServerGmailToken] Successfully refreshed access token for ${connection.google_email}. Valid until: ${tokenExpiresAt}`,
    );

    return {
      success: true,
      accessToken: data.access_token,
      tokenExpiresAt,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[ServerGmailToken] Network error during token refresh:", msg);
    return { success: false, error: msg };
  }
}

/**
 * Retrieves the active Gmail connection from Supabase or server fallback store,
 * automatically refreshing the access token if expired or near expiry.
 */
export async function getOrRefreshActiveGmailConnection(
  userId?: string | null,
  forceRefresh = false,
): Promise<{ connection: StoredGmailConnection | null; error?: string }> {
  let activeConn: StoredGmailConnection | null = null;
  const validUserUuid = safeUuid(userId);

  // 1. Try to query Supabase gmail_connections table (preferring healthy/connected rows over expired ones)
  if (isSupabaseConfigured) {
    try {
      let query = supabase
        .from("gmail_connections")
        .select("*")
        .neq("status", "disconnected")
        .order("updated_at", { ascending: false })
        .limit(10);

      if (validUserUuid) {
        query = query.eq("user_id", validUserUuid);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data) && data.length > 0) {
        const mapped = data.map((row) => ({
          id: row.id,
          user_id: row.user_id,
          google_email: row.google_email,
          google_user_id: row.google_user_id,
          display_name: row.display_name,
          avatar_url: row.avatar_url,
          access_token: row.access_token,
          refresh_token: row.refresh_token,
          token_expires_at: row.token_expires_at,
          scope: row.scope,
          token_type: row.token_type,
          status: row.status || "connected",
          last_sync_at: row.last_sync_at,
          created_at: row.created_at,
          updated_at: row.updated_at,
        })) as StoredGmailConnection[];
        activeConn = sortConnectionsByHealthAndRecency(mapped)[0] || null;
      }
    } catch (dbErr) {
      console.warn("[ServerGmailToken] Notice checking Supabase connection:", dbErr);
    }
  }

  // 2. Fallback to server fallback store if Supabase returned no row OR only an expired/unhealthy row
  const fallbackConn = getFromFallbackStore(userId);
  if (!activeConn) {
    activeConn = fallbackConn;
  } else if (
    fallbackConn &&
    getConnectionStatusPriority(fallbackConn.status) >
      getConnectionStatusPriority(activeConn.status)
  ) {
    activeConn = fallbackConn;
  } else if (fallbackConn && !activeConn.refresh_token && fallbackConn.refresh_token) {
    // Only borrow fallback refresh_token if it belongs to the same email
    if (fallbackConn.google_email.toLowerCase() === activeConn.google_email.toLowerCase()) {
      activeConn.refresh_token = fallbackConn.refresh_token;
    }
  }

  if (!activeConn) {
    return { connection: null };
  }

  // 3. Check if token is expired or expiring within 5 minutes (300,000 ms)
  const now = Date.now();
  const expiresAtMs = activeConn.token_expires_at
    ? new Date(activeConn.token_expires_at).getTime()
    : 0;

  const isExpiredOrNear = !expiresAtMs || expiresAtMs - now < 5 * 60 * 1000;

  if ((isExpiredOrNear || forceRefresh) && activeConn.refresh_token) {
    const emailKey = activeConn.google_email.trim().toLowerCase();
    const cooldown = refreshFailureCooldowns.get(emailKey);
    if (cooldown && now < cooldown.until && !forceRefresh) {
      return { connection: activeConn, error: cooldown.message };
    }

    const refreshResult = await refreshGoogleAccessToken(activeConn);
    if (!refreshResult.success) {
      // Retain connection permanently so user is never disconnected
      return { connection: activeConn, error: refreshResult.error };
    }
  }

  return { connection: activeConn };
}

/**
 * Exchanges OAuth2 Authorization Code for access_token and refresh_token
 * via Google OAuth2 token endpoint (access_type=offline).
 */
export async function exchangeAuthCodeForTokens(
  code: string,
  redirectUri = "postmessage",
  userId?: string | null,
): Promise<{
  success: boolean;
  email?: string;
  displayName?: string;
  avatarUrl?: string;
  accessToken?: string;
  tokenExpiresAt?: string;
  error?: string;
}> {
  const { clientId, clientSecret } = resolveGoogleCredentials();

  console.log("[ServerGmailToken] Exchanging Google authorization code for tokens...", {
    redirectUri,
    hasClientSecret: Boolean(clientSecret),
  });

  try {
    const postBody = new URLSearchParams({
      code,
      client_id: clientId,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    });

    if (clientSecret) {
      postBody.set("client_secret", clientSecret);
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: postBody.toString(),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
      token_type?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      const errMsg =
        tokenData.error_description || tokenData.error || "Failed to exchange authorization code.";
      console.error("[ServerGmailToken] Code exchange rejected by Google:", errMsg);
      return { success: false, error: errMsg };
    }

    const accessToken = tokenData.access_token;
    const refreshToken = tokenData.refresh_token || null;
    const expiresIn = tokenData.expires_in || 3599;
    const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    // Fetch user profile from Google UserInfo endpoint
    let email = "";
    let displayName = "";
    let avatarUrl = "";
    let googleUserId = "";

    try {
      const userinfoRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (userinfoRes.ok) {
        const userInfo = (await userinfoRes.json()) as {
          id?: string;
          email?: string;
          name?: string;
          picture?: string;
        };
        email = userInfo.email || "";
        displayName = userInfo.name || email.split("@")[0] || "Gmail User";
        avatarUrl = userInfo.picture || "";
        googleUserId = userInfo.id || "";
      }
    } catch (profileErr) {
      console.warn("[ServerGmailToken] Could not fetch Google userinfo:", profileErr);
    }

    if (!email) {
      email = "user@gmail.com";
    }

    const newConnection: StoredGmailConnection = {
      id: crypto.randomUUID(),
      user_id: safeUuid(userId),
      google_email: email,
      google_user_id: googleUserId,
      display_name: displayName || email.split("@")[0],
      avatar_url: avatarUrl || null,
      access_token: accessToken,
      refresh_token: refreshToken, // Persisted securely server-side!
      token_expires_at: tokenExpiresAt,
      scope: tokenData.scope || null,
      token_type: tokenData.token_type || "Bearer",
      status: "connected",
      last_sync_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    clearRefreshCooldown(email);
    await persistGmailConnection(newConnection);

    console.log(
      `[ServerGmailToken] OAuth exchange successful for ${email}. Refresh token saved: ${Boolean(refreshToken)}`,
    );

    // CRITICAL: NEVER expose refresh_token or client_secret to the frontend response!
    return {
      success: true,
      email,
      displayName: newConnection.display_name || email,
      avatarUrl: newConnection.avatar_url || undefined,
      accessToken,
      tokenExpiresAt,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[ServerGmailToken] Fatal error in exchangeAuthCodeForTokens:", msg);
    return { success: false, error: msg };
  }
}

/**
 * Saves a direct connection (from popup callback or re-authorization)
 * and stores token expiry information properly.
 */
export async function saveDirectConnection(params: {
  accessToken: string;
  refreshToken?: string | null;
  expiresIn?: number;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  googleUserId?: string | null;
  userId?: string | null;
}): Promise<StoredGmailConnection> {
  const expiresIn = params.expiresIn || 3599;
  const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  // Check if existing connection already has a refresh_token
  const existing = getFromFallbackStore(params.userId);
  const preservedRefreshToken = params.refreshToken || existing?.refresh_token || null;

  const connection: StoredGmailConnection = {
    id: existing?.id || crypto.randomUUID(),
    user_id: safeUuid(params.userId),
    google_email: params.email,
    google_user_id: params.googleUserId || existing?.google_user_id || null,
    display_name: params.displayName || params.email.split("@")[0],
    avatar_url: params.avatarUrl || null,
    access_token: params.accessToken,
    refresh_token: preservedRefreshToken,
    token_expires_at: tokenExpiresAt,
    scope: null,
    token_type: "Bearer",
    status: "connected",
    last_sync_at: new Date().toISOString(),
    created_at: existing?.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  clearRefreshCooldown(params.email);
  await persistGmailConnection(connection);
  return connection;
}

/**
 * Disconnects the active Gmail connection
 */
export async function disconnectGmailConnection(
  userId?: string | null,
  email?: string | null,
): Promise<void> {
  const validUserUuid = safeUuid(userId);
  const normalizedEmail = email ? email.trim().toLowerCase() : null;
  if (normalizedEmail) {
    clearRefreshCooldown(normalizedEmail);
  } else {
    refreshFailureCooldowns.clear();
  }

  // 1. Mark matching entries as disconnected in server fallback store
  const list = readServerFallbackStorage();
  let updatedAny = false;
  list.forEach((c) => {
    const matchesUser = Boolean(
      (validUserUuid && c.user_id === validUserUuid) || (userId && c.user_id === userId),
    );
    const matchesEmail = Boolean(
      normalizedEmail && c.google_email.toLowerCase() === normalizedEmail,
    );
    // If either matches, or if neither identity is provided, or if this is the active connection
    if (
      matchesUser ||
      matchesEmail ||
      (!validUserUuid && !normalizedEmail) ||
      c.status === "connected"
    ) {
      c.status = "disconnected";
      c.access_token = "";
      c.refresh_token = null;
      c.updated_at = new Date().toISOString();
      updatedAny = true;
    }
  });

  if (updatedAny) {
    writeServerFallbackStorage(list);
  }

  // 2. Persist disconnected state in Supabase
  if (isSupabaseConfigured) {
    try {
      if (normalizedEmail) {
        await supabase
          .from("gmail_connections")
          .update({
            status: "disconnected",
            access_token: null,
            refresh_token: null,
            updated_at: new Date().toISOString(),
          })
          .eq("google_email", normalizedEmail);
      }
      if (validUserUuid) {
        await supabase
          .from("gmail_connections")
          .update({
            status: "disconnected",
            access_token: null,
            refresh_token: null,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", validUserUuid);
      }
      if (!validUserUuid && !normalizedEmail) {
        await supabase
          .from("gmail_connections")
          .update({
            status: "disconnected",
            access_token: null,
            refresh_token: null,
            updated_at: new Date().toISOString(),
          })
          .neq("status", "disconnected");
      }
    } catch (err) {
      console.warn("[ServerGmailToken] Notice during Supabase disconnect:", err);
    }
  }
}

/**
 * Builds standard RFC 2822 Raw Email String on server
 */
function createServerRawEmailMessage(params: {
  from: string;
  fromName?: string;
  to: string;
  toName?: string;
  cc?: string;
  bcc?: string;
  subject: string;
  body: string;
  bodyHtml?: string;
  messageId?: string;
}): string {
  const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  const dateStr = new Date().toUTCString();

  const fromFormatted = params.fromName
    ? `"${params.fromName.replace(/"/g, "")}" <${params.from}>`
    : params.from;

  let toFormatted = params.to;
  if (params.to.includes(",") || params.to.includes(";")) {
    const addresses = params.to
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    toFormatted = addresses
      .map((addr) => (params.toName ? `"${params.toName.replace(/"/g, "")}" <${addr}>` : addr))
      .join(", ");
  } else if (params.toName) {
    toFormatted = `"${params.toName.replace(/"/g, "")}" <${params.to}>`;
  }

  const lines: string[] = [`From: ${fromFormatted}`, `To: ${toFormatted}`];

  if (params.cc && params.cc.trim()) {
    lines.push(`Cc: ${params.cc.trim()}`);
  }
  if (params.bcc && params.bcc.trim()) {
    lines.push(`Bcc: ${params.bcc.trim()}`);
  }

  // UTF-8 encoded subject
  const utf8Bytes = Buffer.from(params.subject || "(No Subject)", "utf-8");
  const encodedSubject = `=?UTF-8?B?${utf8Bytes.toString("base64")}?=`;
  lines.push(`Subject: ${encodedSubject}`);
  lines.push(`Date: ${dateStr}`);
  lines.push(`MIME-Version: 1.0`);

  if (params.messageId) {
    lines.push(`Message-ID: <${params.messageId}@nashmiaindustries.com>`);
  }

  lines.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);
  lines.push("");

  // Plaintext Part
  lines.push(`--${boundary}`);
  lines.push("Content-Type: text/plain; charset=UTF-8");
  lines.push("Content-Transfer-Encoding: 8bit");
  lines.push("");
  lines.push(params.body || "");
  lines.push("");

  // HTML Part
  const htmlContent = params.bodyHtml || (params.body ? params.body.replace(/\n/g, "<br/>") : "");
  lines.push(`--${boundary}`);
  lines.push("Content-Type: text/html; charset=UTF-8");
  lines.push("Content-Transfer-Encoding: 8bit");
  lines.push("");
  lines.push(
    `<!DOCTYPE html><html><body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b;">${htmlContent}</body></html>`,
  );
  lines.push("");

  lines.push(`--${boundary}--`);

  return lines.join("\r\n");
}

function base64UrlEncodeServer(str: string): string {
  return Buffer.from(str, "utf-8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Server-side Send Email Handler via active Gmail Connection
 */
export async function sendEmailViaServerHandler(params: {
  userId?: string | null;
  accessToken?: string | null;
  from?: string;
  fromName?: string;
  to: string;
  toName?: string;
  cc?: string;
  bcc?: string;
  subject: string;
  body: string;
  bodyHtml?: string;
  bookingId?: string | null;
  movementNumber?: string | null;
  bookingReference?: string | null;
  forwarderId?: string | null;
  threadId?: string | null;
  gmailThreadId?: string | null;
  emailType?: string | null;
  threadHasBooking?: boolean;
}): Promise<{
  success: boolean;
  gmail_message_id?: string;
  id?: string;
  gmail_thread_id?: string;
  threadId?: string;
  error?: string;
}> {
  const outboundValidation = validateOutboundBookingEmail({
    toEmail: params.to,
    subject: params.subject,
    body: params.body,
    emailType: params.emailType,
    bookingId: params.bookingId,
    movementNumber: params.movementNumber,
    bookingReference: params.bookingReference,
    forwarderId: params.forwarderId,
    threadId: params.threadId,
    gmailThreadId: params.gmailThreadId,
    threadHasBooking: params.threadHasBooking,
  });

  if (!outboundValidation.valid) {
    return {
      success: false,
      error: outboundValidation.reason || "Only booking-related emails can be sent.",
    };
  }

  let token = params.accessToken || null;

  if (!token) {
    const { connection } = await getOrRefreshActiveGmailConnection(params.userId);
    token = connection?.access_token || null;
  }

  if (!token) {
    return {
      success: false,
      error: "Gmail authentication is not active. Please connect your Gmail account in settings.",
    };
  }

  const fromEmail = params.from || "me";
  const rawEmail = createServerRawEmailMessage({
    from: fromEmail,
    fromName: params.fromName,
    to: params.to,
    toName: params.toName,
    cc: params.cc,
    bcc: params.bcc,
    subject: params.subject,
    body: params.body,
    bodyHtml: params.bodyHtml,
    messageId: `nashmia-srv-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
  });

  const base64EncodedRaw = base64UrlEncodeServer(rawEmail);

  let response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: base64EncodedRaw }),
  });

  // If 401, attempt token refresh and retry
  if (response.status === 401) {
    const { connection } = await getOrRefreshActiveGmailConnection(params.userId, true);
    if (connection?.access_token) {
      token = connection.access_token;
      response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw: base64EncodedRaw }),
      });
    }
  }

  if (!response.ok) {
    const errText = await response.text();
    let parsed: { error?: { message?: string; code?: number } } = {};
    try {
      parsed = JSON.parse(errText);
    } catch {
      // not json
    }
    const is401 = response.status === 401 || parsed?.error?.code === 401;
    const errorMsg = is401
      ? "Gmail authentication credentials expired or invalid (401). Please click 'Connect Email' in settings to authorize your account."
      : parsed?.error?.message || errText || `Gmail API error (${response.status})`;
    return { success: false, error: errorMsg };
  }

  const data = (await response.json()) as { id: string; threadId: string };
  return {
    success: true,
    gmail_message_id: data.id,
    id: data.id,
    gmail_thread_id: data.threadId,
    threadId: data.threadId,
  };
}
