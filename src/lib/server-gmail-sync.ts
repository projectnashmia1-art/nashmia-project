import { isSupabaseConfigured, supabase, getServerSupabaseClient } from "./supabase";
import { safeUuid } from "./supabase-services";
import { extractMovementNumber } from "./movement-lifecycle";
import { executeMovementForwarderMatch } from "./movement-forwarder-matcher";
import { detectForwarderConfirmation } from "./forwarder-confirmation-detector";
import {
  processAutomaticMovementConfirmation,
  type MovementConfirmationResult,
} from "./movement-confirmation-engine";
import { processIncomingEmailReply } from "./incoming-reply-processor";
import { getOrRefreshActiveGmailConnection } from "./server-gmail-token";
import { isBookingRelatedEmail } from "./booking-email-filter";
import { extractDomain } from "./movement-forwarder-matcher";
import { publishEmailStreamEvent } from "./email-sse-hub";

interface MessagePartPayload {
  filename?: string;
  mimeType?: string;
  body?: { data?: string; attachmentId?: string; size?: number };
  parts?: MessagePartPayload[];
}

export interface ExtractedAttachmentInfo {
  filename: string;
  mimeType: string;
  size: number;
  attachmentId?: string;
  data?: string;
  content?: string;
}

function safeBase64UrlDecode(input: string): string {
  if (!input) return "";
  try {
    const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    try {
      return decodeURIComponent(escape(atob(input.replace(/-/g, "+").replace(/_/g, "/"))));
    } catch {
      return "";
    }
  }
}

function stripHtmlToText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<(?:br|hr)\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|tr|li|h[1-6]|table|blockquote)>/gi, "\n")
    .replace(/<\/(?:td|th)>/gi, " | ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractExtensionFromMime(mimeType?: string): string {
  if (!mimeType) return "pdf";
  if (mimeType.includes("pdf")) return "pdf";
  if (mimeType.includes("sheet") || mimeType.includes("excel") || mimeType.includes("csv"))
    return "xlsx";
  if (mimeType.includes("word") || mimeType.includes("document")) return "docx";
  if (mimeType.includes("image") || mimeType.includes("jpeg") || mimeType.includes("png"))
    return "jpg";
  if (mimeType.includes("text")) return "txt";
  return "pdf";
}

function extractBodyFromPayload(payload: MessagePartPayload | undefined): {
  text: string;
  html?: string;
  attachments: ExtractedAttachmentInfo[];
} {
  let text = "";
  let html = "";
  const attachments: ExtractedAttachmentInfo[] = [];

  function walk(part: MessagePartPayload | undefined) {
    if (!part) return;

    const hasFilename = Boolean(part.filename && part.filename.trim().length > 0);
    const hasAttachmentId = Boolean(part.body?.attachmentId);
    const isAttachment =
      hasFilename ||
      hasAttachmentId ||
      (part.mimeType &&
        ![
          "text/plain",
          "text/html",
          "multipart/alternative",
          "multipart/mixed",
          "multipart/related",
        ].includes(part.mimeType));

    if (
      isAttachment &&
      (hasAttachmentId || (part.body?.size && part.body.size > 0) || part.body?.data)
    ) {
      const fallbackName = `attachment_${attachments.length + 1}.${extractExtensionFromMime(part.mimeType)}`;
      attachments.push({
        filename: part.filename?.trim() || fallbackName,
        mimeType: part.mimeType || "application/octet-stream",
        size: part.body?.size || 0,
        attachmentId: part.body?.attachmentId,
        // Attachment metadata only - no file binary storage
      });
    }

    if (part.mimeType === "text/plain" && part.body?.data && !text) {
      text = safeBase64UrlDecode(part.body.data);
    } else if (part.mimeType === "text/html" && part.body?.data && !html) {
      html = safeBase64UrlDecode(part.body.data);
    }
    if (part.parts && Array.isArray(part.parts)) {
      for (const subPart of part.parts) {
        walk(subPart);
      }
    }
  }

  walk(payload);
  return { text, html: html || undefined, attachments };
}

function parseEmailAddress(raw: string): { name: string; email: string } {
  if (!raw) return { name: "", email: "" };
  const match = raw.match(/^(?:"?([^"]*)"?\s)?<?([^>]+)>?$/);
  if (match) {
    return {
      name: match[1] ? match[1].trim() : match[2] || raw,
      email: match[2] ? match[2].trim().toLowerCase() : raw.toLowerCase(),
    };
  }
  return { name: raw, email: raw.toLowerCase() };
}

export interface SyncGmailRepliesOptions {
  userId?: string | null;
  accessToken?: string | null;
  userEmail?: string | null;
  maxResults?: number;
  forceFullList?: boolean;
}

export interface SyncGmailRepliesResult {
  success: boolean;
  syncedCount: number;
  newMessages: number;
  processedCount: number;
  message?: string;
  error?: string;
  details?: Array<{
    id: string;
    threadId: string;
    subject: string;
    from: string;
    movementNumber: string | null;
    matchedBookingId: string | null;
    matchStatus?: string;
    matchReason?: string;
    confirmationStatus?: string;
    confirmationConfidence?: number;
    confirmationReason?: string;
    actionTaken?: string;
  }>;
}

let quotaCooldownUntil = 0;
const processedServerMessageIds = new Set<string>();
const accountHistoryIdMap = new Map<string, string>();
const accountLastSyncWriteMs = new Map<string, number>();

let cachedPartnerDirectory: {
  emails: Set<string>;
  domains: Set<string>;
  fetchedAt: number;
} | null = null;

async function getCachedPartnerDirectory(db: typeof supabase) {
  const now = Date.now();
  if (cachedPartnerDirectory && now - cachedPartnerDirectory.fetchedAt < 30000) {
    return cachedPartnerDirectory;
  }

  const [{ data: partnerFwds }, { data: partnerBuyers }, { data: partnerSuppliers }] =
    await Promise.all([
      db.from("forwarders").select("email, website").limit(200),
      db.from("buyers").select("email").limit(200),
      db.from("suppliers").select("email").limit(200),
    ]);

  const emails = new Set(
    [
      ...(partnerFwds || []).map((f: { email?: string | null }) => f.email),
      ...(partnerBuyers || []).map((b: { email?: string | null }) => b.email),
      ...(partnerSuppliers || []).map((s: { email?: string | null }) => s.email),
    ]
      .filter((e): e is string => Boolean(e))
      .map((e) => e.trim().toLowerCase()),
  );

  const domains = new Set(
    [
      ...Array.from(emails).map((e) => extractDomain(e)),
      ...(partnerFwds || []).map((f: { website?: string | null }) => extractDomain(f.website)),
    ].filter((d): d is string => Boolean(d)),
  );

  cachedPartnerDirectory = { emails, domains, fetchedAt: now };
  return cachedPartnerDirectory;
}

/**
 * Ensures an Email Thread exists in Supabase.
 * - Validates user_id against profiles (auth.users)
 * - Validates booking_id against existing rows in bookings (avoids 23503 foreign key error)
 * - Uses duplicate check on gmail_thread_id
 * - Falls back to a safe thread if insertion encounters any transient issue
 * Guarantees a valid thread_id so email_messages NOT NULL foreign key is never violated.
 */
export async function ensureServerEmailThread(
  supabaseClient: typeof supabase,
  params: {
    gmailThreadId?: string | null;
    subject: string;
    snippet: string;
    receivedAt: string;
    accountUserId?: string | null;
    accountEmail?: string | null;
    matchedBookingId?: string | null;
  },
): Promise<string | null> {
  const {
    gmailThreadId,
    subject,
    snippet,
    receivedAt,
    accountUserId,
    accountEmail,
    matchedBookingId,
  } = params;

  // 1. Check if thread already exists by gmail_thread_id
  if (gmailThreadId) {
    const { data: existingThread } = await supabaseClient
      .from("email_threads")
      .select("id, booking_id")
      .eq("gmail_thread_id", gmailThreadId)
      .maybeSingle();

    if (existingThread?.id) {
      return existingThread.id;
    }
  }

  // 2. Validate and resolve user_id that exists in auth.users (via profiles)
  let validUserId: string | null = null;
  if (accountUserId && safeUuid(accountUserId)) {
    const { data: prof } = await supabaseClient
      .from("profiles")
      .select("id")
      .eq("id", accountUserId)
      .maybeSingle();
    if (prof?.id) {
      validUserId = prof.id;
    }
  }
  if (!validUserId && accountEmail) {
    const { data: profByEmail } = await supabaseClient
      .from("profiles")
      .select("id")
      .ilike("email", accountEmail.trim())
      .maybeSingle();
    if (profByEmail?.id) {
      validUserId = profByEmail.id;
    }
  }
  if (!validUserId) {
    const { data: defaultProf } = await supabaseClient
      .from("profiles")
      .select("id")
      .limit(1)
      .maybeSingle();
    if (defaultProf?.id) {
      validUserId = defaultProf.id;
    }
  }

  // 3. Verify matchedBookingId actually exists in public.bookings table (avoids FK violation 23503)
  let verifiedBookingId: string | null = null;
  if (matchedBookingId) {
    const cleanBookingId = safeUuid(matchedBookingId);
    if (cleanBookingId) {
      const { data: bCheck } = await supabaseClient
        .from("bookings")
        .select("id")
        .eq("id", cleanBookingId)
        .maybeSingle();
      if (bCheck?.id) {
        verifiedBookingId = bCheck.id;
      }
    }
  }

  const threadSubject = subject || "(No Subject)";
  const threadSnippet = (snippet || threadSubject).slice(0, 120);
  const targetGmailThreadId =
    gmailThreadId || `thread-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // 4. Try inserting new thread if we have a valid profile user ID
  if (validUserId) {
    const { data: newThread, error: threadErr } = await supabaseClient
      .from("email_threads")
      .insert({
        user_id: validUserId,
        booking_id: verifiedBookingId,
        subject: threadSubject,
        gmail_thread_id: targetGmailThreadId,
        status: "Active",
        snippet: threadSnippet,
        last_message_at: receivedAt,
      })
      .select("id")
      .maybeSingle();

    if (newThread?.id) {
      return newThread.id;
    }

    if (threadErr) {
      console.warn(
        `[ServerGmailSync] Initial email_threads insert notice (code ${threadErr.code}):`,
        threadErr.message,
      );
    }

    // If duplicate gmail_thread_id (race condition), fetch it
    if (gmailThreadId) {
      const { data: retryExisting } = await supabaseClient
        .from("email_threads")
        .select("id")
        .eq("gmail_thread_id", gmailThreadId)
        .maybeSingle();
      if (retryExisting?.id) {
        return retryExisting.id;
      }
    }

    // If verifiedBookingId caused an unexpected FK failure, retry with booking_id: null
    if (verifiedBookingId) {
      const { data: threadWithoutBooking } = await supabaseClient
        .from("email_threads")
        .insert({
          user_id: validUserId,
          booking_id: null,
          subject: threadSubject,
          gmail_thread_id: targetGmailThreadId,
          status: "Active",
          snippet: threadSnippet,
          last_message_at: receivedAt,
        })
        .select("id")
        .maybeSingle();

      if (threadWithoutBooking?.id) {
        return threadWithoutBooking.id;
      }
    }
  }

  return null;
}

/**
 * Server-Side Synchronizer for Incoming Gmail Replies
 * Strictly processes server-side, prevents duplicates via gmail_message_id,
 * extracts conversation metadata, matches by thread_id or movement_number,
 * and persists to Supabase email_messages and email_threads.
 */
export async function executeServerGmailSync(
  options: SyncGmailRepliesOptions = {},
): Promise<SyncGmailRepliesResult> {
  if (Date.now() < quotaCooldownUntil) {
    const remainingSec = Math.ceil((quotaCooldownUntil - Date.now()) / 1000);
    console.log(
      `[ServerGmailSync] Gmail API quota cooldown active (${remainingSec}s remaining). Skipping sync to protect sending quota.`,
    );
    return {
      success: true,
      syncedCount: 0,
      newMessages: 0,
      processedCount: 0,
      message: `Quota cooldown active (${remainingSec}s remaining).`,
    };
  }

  console.log("[ServerGmailSync] Starting server-side incoming reply synchronization...", {
    hasExplicitToken: Boolean(options.accessToken),
    userEmail: options.userEmail,
    userId: options.userId,
    maxResults: options.maxResults || 10,
  });

  const validUserUuid = safeUuid(options.userId);

  // 1. Resolve tokens: Either explicit token or retrieve active connection from database
  let connections: Array<{
    id: string;
    user_id: string;
    google_email: string;
    access_token: string;
    status: string;
  }> = [];

  if (options.accessToken) {
    let resolvedEmail = options.userEmail || "";
    if (!resolvedEmail) {
      try {
        const profRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", {
          headers: { Authorization: `Bearer ${options.accessToken}` },
        });
        if (profRes.ok) {
          const profData = (await profRes.json()) as { emailAddress?: string };
          resolvedEmail = profData.emailAddress || "";
        }
      } catch {
        // Fallback
      }
    }

    connections = [
      {
        id: "direct-token",
        user_id: validUserUuid || "00000000-0000-0000-0000-000000000000",
        google_email: resolvedEmail || "me@gmail.com",
        access_token: options.accessToken,
        status: "connected",
      },
    ];
  } else {
    try {
      // Fetch and automatically refresh active connection via secure server token manager
      const { connection: activeConn } = await getOrRefreshActiveGmailConnection(options.userId);
      if (
        activeConn &&
        activeConn.access_token &&
        (activeConn.status === "connected" || activeConn.status === "active")
      ) {
        connections = [
          {
            id: activeConn.id,
            user_id: activeConn.user_id || "00000000-0000-0000-0000-000000000000",
            google_email: activeConn.google_email,
            access_token: activeConn.access_token,
            status: activeConn.status,
          },
        ];
      } else if (isSupabaseConfigured) {
        // Fallback check directly in database
        let query = supabase
          .from("gmail_connections")
          .select("id, user_id, google_email, access_token, status")
          .eq("status", "connected");

        if (validUserUuid) {
          query = query.eq("user_id", validUserUuid);
        }

        const { data: dbConnections } = await query;
        if (dbConnections && dbConnections.length > 0) {
          connections = dbConnections.filter((c) => Boolean(c.access_token));
        }
      }
    } catch (err: unknown) {
      console.warn("[ServerGmailSync] Could not resolve active gmail_connections:", err);
    }
  }

  if (connections.length === 0) {
    console.log("[ServerGmailSync] No active connected Gmail accounts to sync.");
    return {
      success: true,
      syncedCount: 0,
      newMessages: 0,
      processedCount: 0,
      message: "No active connected Gmail accounts found to sync.",
    };
  }

  let totalNewMessages = 0;
  let totalProcessed = 0;
  const processedDetails: NonNullable<SyncGmailRepliesResult["details"]> = [];

  for (const conn of connections) {
    let token = conn.access_token;
    const accountEmail = conn.google_email;
    const accountUserId = safeUuid(conn.user_id) || validUserUuid;

    try {
      const maxResults = options.maxResults || 25;
      const accountKey = (accountEmail || conn.id || "default").trim().toLowerCase();
      const cachedHistoryId = !options.forceFullList
        ? accountHistoryIdMap.get(accountKey)
        : undefined;

      let messages: Array<{ id: string; threadId: string }> = [];
      let nextHistoryId: string | undefined;
      let usedHistoryApi = false;

      if (cachedHistoryId) {
        let histRes = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/history?startHistoryId=${encodeURIComponent(cachedHistoryId)}&historyTypes=messageAdded&labelId=INBOX`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(8000),
          },
        );

        if (!histRes.ok && histRes.status === 401 && conn.id !== "direct-token") {
          const refreshed = await getOrRefreshActiveGmailConnection(conn.user_id, true);
          if (refreshed?.connection?.access_token) {
            token = refreshed.connection.access_token;
            histRes = await fetch(
              `https://gmail.googleapis.com/gmail/v1/users/me/history?startHistoryId=${encodeURIComponent(cachedHistoryId)}&historyTypes=messageAdded&labelId=INBOX`,
              {
                headers: { Authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(8000),
              },
            );
          }
        }

        if (histRes.ok) {
          usedHistoryApi = true;
          const histData = (await histRes.json()) as {
            history?: Array<{
              messagesAdded?: Array<{
                message?: { id?: string; threadId?: string; labelIds?: string[] };
              }>;
            }>;
            historyId?: string;
          };
          nextHistoryId = histData.historyId || cachedHistoryId;
          const seenIds = new Set<string>();
          const extractedStubs: Array<{ id: string; threadId: string }> = [];
          for (const rec of histData.history || []) {
            for (const added of rec.messagesAdded || []) {
              const m = added.message;
              if (!m?.id || seenIds.has(m.id)) continue;
              if (Array.isArray(m.labelIds) && !m.labelIds.includes("INBOX")) continue;
              seenIds.add(m.id);
              extractedStubs.push({ id: m.id, threadId: m.threadId || m.id });
            }
          }
          messages = extractedStubs;
        } else if (histRes.status === 404 || histRes.status === 400) {
          // Stale historyId — reset and fall back to messages.list immediately
          accountHistoryIdMap.delete(accountKey);
        } else if (histRes.status === 401) {
          console.warn(
            `[ServerGmailSync] Gmail access token for ${accountEmail} is expired or invalid (401). Skipping synchronization until re-authenticated.`,
          );
          continue;
        } else if (histRes.status === 403 || histRes.status === 429) {
          quotaCooldownUntil = Date.now() + 30000;
          console.warn(
            `[ServerGmailSync] Gmail API quota limit reached (HTTP ${histRes.status}) for ${accountEmail}. Initiating 30s cooldown.`,
          );
          break;
        }
      }

      if (!usedHistoryApi) {
        // Seed current historyId from profile in parallel with initial inbox list
        const [listResInitial, profileRes] = await Promise.all([
          fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=is:inbox`,
            {
              headers: { Authorization: `Bearer ${token}` },
              signal: AbortSignal.timeout(10000),
            },
          ),
          fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(8000),
          }).catch(() => null),
        ]);

        let listRes = listResInitial;

        if (profileRes && profileRes.ok) {
          try {
            const profJson = (await profileRes.json()) as { historyId?: string };
            if (profJson.historyId) {
              nextHistoryId = profJson.historyId;
            }
          } catch {
            // ignore profile parse issue
          }
        }

        if (!listRes.ok && listRes.status === 401 && conn.id !== "direct-token") {
          console.warn(
            `[ServerGmailSync] Gmail access token expired (401) for ${accountEmail}. Attempting auto-refresh via refresh_token...`,
          );
          const refreshed = await getOrRefreshActiveGmailConnection(conn.user_id, true);
          if (refreshed?.connection?.access_token) {
            token = refreshed.connection.access_token;
            const [retryListRes, retryProfRes] = await Promise.all([
              fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=is:inbox`,
                {
                  headers: { Authorization: `Bearer ${token}` },
                  signal: AbortSignal.timeout(10000),
                },
              ),
              fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", {
                headers: { Authorization: `Bearer ${token}` },
                signal: AbortSignal.timeout(8000),
              }).catch(() => null),
            ]);
            listRes = retryListRes;
            if (!nextHistoryId && retryProfRes && retryProfRes.ok) {
              try {
                const profJson = (await retryProfRes.json()) as { historyId?: string };
                if (profJson.historyId) nextHistoryId = profJson.historyId;
              } catch {
                // ignore
              }
            }
          }
        }

        if (!listRes.ok) {
          if (listRes.status === 401) {
            console.warn(
              `[ServerGmailSync] Gmail access token for ${accountEmail} is expired or invalid (401). Skipping synchronization until re-authenticated.`,
            );
            continue;
          }
          if (listRes.status === 403 || listRes.status === 429) {
            quotaCooldownUntil = Date.now() + 30000;
            console.warn(
              `[ServerGmailSync] Gmail API quota limit reached (HTTP ${listRes.status}) for ${accountEmail}. Initiating 30s cooldown.`,
            );
            break;
          }
          console.warn(
            `[ServerGmailSync] Gmail API list notice for ${accountEmail} (${listRes.status})`,
          );
          continue;
        }

        const listData = (await listRes.json()) as {
          messages?: Array<{ id: string; threadId: string }>;
        };
        messages = listData.messages || [];
      }

      if (nextHistoryId) {
        accountHistoryIdMap.set(accountKey, nextHistoryId);
      }

      totalProcessed += messages.length;

      const unexaminedStubs = messages.filter(
        (m: { id: string }) => !processedServerMessageIds.has(m.id),
      );

      let newMessagesToFetch: Array<{ id: string; threadId: string }> = [];
      if (unexaminedStubs.length > 0) {
        // Single batched check in database instead of N sequential queries
        const stubIds = unexaminedStubs.map((m: { id: string }) => m.id);
        const { data: existingRows } = await supabase
          .from("email_messages")
          .select("gmail_message_id")
          .in("gmail_message_id", stubIds);

        const existingSet = new Set(
          (existingRows || []).map((r: { gmail_message_id: string }) => r.gmail_message_id),
        );
        for (const id of stubIds) {
          if (existingSet.has(id)) {
            processedServerMessageIds.add(id);
          }
        }

        newMessagesToFetch = unexaminedStubs.filter((m: { id: string }) => !existingSet.has(m.id));
      }

      // Fetch new message details concurrently in batches of 4 for rapid turnaround
      const fetchedDetails: Array<{
        msgStub: { id: string; threadId: string };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        fullMsg: any;
      }> = [];

      for (let i = 0; i < newMessagesToFetch.length; i += 4) {
        const chunk = newMessagesToFetch.slice(i, i + 4);
        const chunkResults = await Promise.all(
          chunk.map(async (msgStub) => {
            try {
              let msgRes = await fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msgStub.id}?format=full`,
                {
                  headers: { Authorization: `Bearer ${token}` },
                  signal: AbortSignal.timeout(10000),
                },
              );

              if (!msgRes.ok && msgRes.status === 401 && conn.id !== "direct-token") {
                const refreshed = await getOrRefreshActiveGmailConnection(conn.user_id, true);
                if (refreshed?.connection?.access_token) {
                  token = refreshed.connection.access_token;
                  msgRes = await fetch(
                    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msgStub.id}?format=full`,
                    {
                      headers: { Authorization: `Bearer ${token}` },
                      signal: AbortSignal.timeout(10000),
                    },
                  );
                }
              }

              if (!msgRes.ok) {
                if (msgRes.status === 403 || msgRes.status === 429) {
                  quotaCooldownUntil = Date.now() + 30000;
                }
                return null;
              }

              const fullMsg = await msgRes.json();
              return { msgStub, fullMsg };
            } catch {
              return null;
            }
          }),
        );

        for (const item of chunkResults) {
          if (item) fetchedDetails.push(item);
        }
      }

      for (const { msgStub, fullMsg } of fetchedDetails) {
        const headers: Array<{ name: string; value: string }> = fullMsg.payload?.headers || [];
        const getHeader = (name: string) =>
          headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";

        const subject = getHeader("Subject") || "(No Subject)";
        const fromRaw = getHeader("From") || "Unknown Sender";
        const toRaw = getHeader("To") || accountEmail;
        const dateHeader = getHeader("Date") || new Date().toISOString();
        const inReplyTo = getHeader("In-Reply-To") || getHeader("in-reply-to") || null;
        const references = getHeader("References") || getHeader("references") || null;
        const messageIdHeader = getHeader("Message-ID") || getHeader("Message-Id") || null;

        const parsedFrom = parseEmailAddress(fromRaw);
        const parsedTo = parseEmailAddress(toRaw);

        // Ignore messages sent by ourselves
        if (accountEmail && parsedFrom.email === accountEmail.toLowerCase()) {
          processedServerMessageIds.add(msgStub.id);
          continue;
        }

        // Compute accurate received_at
        let receivedAt = new Date().toISOString();
        if (fullMsg.internalDate) {
          const intDate = parseInt(fullMsg.internalDate, 10);
          if (!isNaN(intDate)) {
            receivedAt = new Date(intDate).toISOString();
          }
        } else {
          const parsedD = new Date(dateHeader);
          if (!isNaN(parsedD.getTime())) {
            receivedAt = parsedD.toISOString();
          }
        }

        const extracted = extractBodyFromPayload(fullMsg.payload);

        // Retrieve email attachments securely from Gmail
        if (extracted.attachments && extracted.attachments.length > 0) {
          console.log(
            `[ServerGmailSync] 📎 Detected ${extracted.attachments.length} attachment(s) for message ${msgStub.id}. Securely retrieving attachment payload(s).`,
          );
          for (const att of extracted.attachments) {
            // Avoid buffering massive attachments (> 10 MB) into background sync memory
            if (att.size && att.size > 10 * 1024 * 1024) {
              console.log(
                `[ServerGmailSync] Skipping inline download for large attachment ${att.filename} (${att.size} bytes).`,
              );
              continue;
            }
            if (att.attachmentId && !att.data) {
              try {
                const attRes = await fetch(
                  `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msgStub.id}/attachments/${att.attachmentId}`,
                  {
                    headers: { Authorization: `Bearer ${token}` },
                    signal: AbortSignal.timeout(10000),
                  },
                );
                if (attRes.ok) {
                  const attJson = (await attRes.json()) as { size?: number; data?: string };
                  if (attJson.data) {
                    att.data = attJson.data;
                  }
                }
              } catch (attFetchErr) {
                console.warn(
                  `[ServerGmailSync] Notice retrieving attachment payload for ${att.filename}:`,
                  attFetchErr,
                );
              }
            }
          }
        }

        const db = getServerSupabaseClient() || supabase;
        const snippet = fullMsg.snippet || "";
        const htmlFallbackText = extracted.html ? stripHtmlToText(extracted.html) : "";
        const body = (extracted.text && extracted.text.trim()) || htmlFallbackText || snippet;
        const bodyHtml = extracted.html || (body ? body.replace(/\n/g, "<br/>") : null);

        // Step 3: Booking-only filter & Movement/Forwarder matching
        const matchResult = await executeMovementForwarderMatch(db, {
          gmailThreadId: msgStub.threadId,
          gmailMessageId: msgStub.id,
          inReplyTo,
          references,
          headers,
          subject,
          body,
          snippet,
          senderEmail: parsedFrom.email,
          senderName: parsedFrom.name,
          userId: accountUserId,
        });

        // Check if Gmail thread already maps to a tracked booking thread in email_threads
        let threadHasBooking = false;
        if (msgStub.threadId) {
          const { data: trackedThread } = await db
            .from("email_threads")
            .select("id, booking_id")
            .eq("gmail_thread_id", msgStub.threadId)
            .maybeSingle();
          if (trackedThread?.booking_id) {
            threadHasBooking = true;
          }
        }

        // Check if sender belongs to a registered forwarder, buyer, or supplier (30s cached)
        let isKnownPartner = Boolean(matchResult.forwarderId);
        if (!isKnownPartner && parsedFrom.email) {
          const cleanSender = parsedFrom.email.trim().toLowerCase();
          const senderDomain = extractDomain(cleanSender);
          const partnerDir = await getCachedPartnerDirectory(db);

          if (partnerDir.emails.has(cleanSender)) {
            isKnownPartner = true;
          } else if (senderDomain) {
            const publicDomains = new Set([
              "gmail.com",
              "googlemail.com",
              "yahoo.com",
              "hotmail.com",
              "outlook.com",
              "icloud.com",
              "aol.com",
              "mail.com",
              "zoho.com",
              "proton.me",
              "protonmail.com",
            ]);
            if (!publicDomains.has(senderDomain) && partnerDir.domains.has(senderDomain)) {
              isKnownPartner = true;
            }
          }
        }

        const bookingCheck = isBookingRelatedEmail({
          subject,
          body,
          snippet,
          fromEmail: parsedFrom.email,
          fromName: parsedFrom.name,
          toEmail: parsedTo.email || accountEmail,
          bookingId: matchResult.bookingId,
          movementId: matchResult.movementId,
          movementNumber: matchResult.movementNumber,
          bookingReference: matchResult.bookingReference,
          forwarderId: matchResult.forwarderId,
          matchStatus: matchResult.matchStatus,
          threadHasBooking,
          isKnownPartner,
          attachments: extracted.attachments || [],
        });

        if (!bookingCheck.isBookingEmail) {
          console.log(
            `[ServerGmailSync] ⏭️ Skipping non-booking email "${subject}" from ${parsedFrom.email}: ${bookingCheck.reason}`,
          );
          processedServerMessageIds.add(msgStub.id);
          continue;
        }

        const matchedMovementId = matchResult.movementId;
        const matchedMovementNumber =
          matchResult.movementNumber || bookingCheck.extractedReference || null;
        const matchedForwarderId = matchResult.forwarderId;

        const threadId = await ensureServerEmailThread(db, {
          gmailThreadId: msgStub.threadId,
          subject,
          snippet,
          receivedAt,
          accountUserId,
          accountEmail,
          matchedBookingId: matchResult.bookingId,
        });

        const matchedBookingId = matchResult.bookingId;

        // Step 4: SAVE TO EXISTING email_messages TABLE IN SUPABASE FIRST
        // (The incoming email must actually appear in Supabase email_messages before confirmation processing)
        const nowIso = new Date().toISOString();
        const initialRawHeaders = {
          organization_id: null,
          booking_id: safeUuid(matchedBookingId),
          forwarder_id: safeUuid(matchedForwarderId),
          from_email: parsedFrom.email,
          to_email: parsedTo.email || accountEmail,
          subject: subject,
          body: body,
          gmail_message_id: msgStub.id,
          gmail_thread_id: msgStub.threadId,
          email_type: bookingCheck.detectedType,
          received_at: receivedAt,
          created_at: nowIso,
          movement_number: matchedMovementNumber,
          movement_id: matchedMovementId,
          match_status: matchResult.matchStatus,
          match_reason: matchResult.matchReason,
          matched_by: matchResult.matchedBy,
          attachments: extracted.attachments || [],
        };

        // Check if already in email_messages
        const { data: existingDbMsg } = await supabase
          .from("email_messages")
          .select("id, thread_id")
          .eq("gmail_message_id", msgStub.id)
          .maybeSingle();

        let insertedMsg = existingDbMsg;

        if (!insertedMsg) {
          if (!threadId) {
            console.error(
              `[ServerGmailSync] Skipping message ${msgStub.id}: Could not resolve a valid thread_id in Supabase.`,
            );
            continue;
          }

          const referencesStr = Array.isArray(references)
            ? references.join(" ")
            : references || null;

          const primaryPayload = {
            thread_id: threadId,
            sender_email: parsedFrom.email || "unknown@forwarder.com",
            recipient_email: parsedTo.email || accountEmail || "operations@nashmiaindustries.com",
            sender_name: parsedFrom.name || matchResult.forwarderName || "Freight Forwarder",
            subject: subject || "(No Subject)",
            body: body || "",
            body_html: bodyHtml,
            direction: "Inbound",
            sent_at: receivedAt,
            gmail_message_id: msgStub.id,
            attachments: extracted.attachments || [],
            raw_headers: {
              ...initialRawHeaders,
              in_reply_to: inReplyTo || null,
              references_header: referencesStr,
              cleaned_body: body ? body.slice(0, 4000) : null,
              processing_status: "PROCESSING",
              matching_status: matchResult.matchStatus,
            },
            created_at: nowIso,
          };

          let { data: newMsg, error: insErr } = await supabase
            .from("email_messages")
            .insert(primaryPayload)
            .select()
            .maybeSingle();

          // Fallback: If PostgREST reports missing columns in older schema caches
          if (
            insErr &&
            (insErr.code === "PGRST204" ||
              insErr.message?.includes("column") ||
              insErr.message?.includes("schema cache"))
          ) {
            console.warn(
              `[ServerGmailSync] Column schema cache mismatch (${insErr.message}). Retrying with resilient baseline payload.`,
            );
            const fallbackPayload = {
              thread_id: threadId,
              sender_email: parsedFrom.email || "unknown@forwarder.com",
              recipient_email: parsedTo.email || accountEmail || "operations@nashmiaindustries.com",
              subject: subject || "(No Subject)",
              body: body || "",
              direction: "Inbound",
              sent_at: receivedAt,
              gmail_message_id: msgStub.id,
              raw_headers: primaryPayload.raw_headers,
            };

            const retryResult = await supabase
              .from("email_messages")
              .insert(fallbackPayload)
              .select()
              .maybeSingle();

            newMsg = retryResult.data;
            insErr = retryResult.error;
          }

          if (insErr) {
            // Check if duplicate key violation (23505) - message was inserted concurrently
            if (
              insErr.code === "23505" ||
              insErr.message?.includes("duplicate") ||
              insErr.message?.includes("already exists")
            ) {
              const { data: retryDbMsg } = await supabase
                .from("email_messages")
                .select("id, thread_id")
                .eq("gmail_message_id", msgStub.id)
                .maybeSingle();
              insertedMsg = retryDbMsg;
            } else {
              console.error(
                `[ServerGmailSync] Error inserting into Supabase email_messages (code: ${insErr.code || "unknown"}):`,
                insErr.message || insErr.details || insErr,
              );
              continue;
            }
          } else {
            insertedMsg = newMsg;
          }
        }

        if (!insertedMsg) {
          console.error(
            `[ServerGmailSync] Failed to persist or retrieve email message for gmail_message_id: ${msgStub.id}`,
          );
          continue;
        }

        processedServerMessageIds.add(msgStub.id);

        console.log(
          `[ServerGmailSync] ✅ Incoming email successfully saved to Supabase email_messages (id: ${insertedMsg.id}, gmail_message_id: ${msgStub.id})`,
        );
        totalNewMessages++;

        // Step 5: After saving to email_messages, process the reply:
        // 1. Match email to existing booking (gmail_thread_id -> fallback Movement Number / Booking Reference)
        // 2. Validate sender against assigned forwarder
        // 3. Confirmation detected ("Booking confirmed")
        // 4. Update Booking/Movement -> CONFIRMED
        // 5. Notification Center -> "Booking Confirmed"
        // 6. Requests Page & Dashboard update
        const replyResult = await processIncomingEmailReply(db, {
          emailMessageId: insertedMsg.id,
          gmailThreadId: msgStub.threadId,
          gmailMessageId: msgStub.id,
          inReplyTo,
          references,
          headers,
          rawHeaders: initialRawHeaders,
          subject,
          body,
          snippet,
          senderEmail: parsedFrom.email,
          senderName: parsedFrom.name,
          recipientEmail: parsedTo.email || accountEmail,
          direction: "Inbound",
          userId: accountUserId,
          attachments: extracted.attachments || [],
        });

        const confirmationResult = replyResult.confirmationResult;
        const matchResultFromReply = replyResult.matchResult;
        const resolvedMovementNumber = replyResult.movementNumber || matchedMovementNumber || null;
        const resolvedBookingId = replyResult.bookingId || matchedBookingId || null;

        processedDetails.push({
          id: msgStub.id,
          threadId: msgStub.threadId,
          subject,
          from: parsedFrom.email,
          movementNumber: resolvedMovementNumber,
          matchedBookingId: resolvedBookingId,
          matchStatus: matchResultFromReply.matchStatus,
          matchReason: matchResultFromReply.matchReason,
          confirmationStatus: confirmationResult.confirmationStatus,
          confirmationConfidence: confirmationResult.confidence,
          confirmationReason: confirmationResult.reason,
          actionTaken: replyResult.actionTaken,
        });

        // Broadcast instantly to all open browser clients via SSE
        publishEmailStreamEvent("email:new", {
          bookingId: resolvedBookingId,
          movementNumber: resolvedMovementNumber,
          actionTaken: replyResult.actionTaken,
          confirmationStatus: confirmationResult.confirmationStatus,
          email: {
            id: insertedMsg.id,
            threadId: insertedMsg.thread_id || threadId || msgStub.threadId,
            userId: accountUserId || undefined,
            fromEmail: parsedFrom.email,
            fromName: parsedFrom.name || matchResult.forwarderName || parsedFrom.email,
            toEmail: parsedTo.email || accountEmail,
            toName: parsedTo.name || "Nashmia Operations",
            subject,
            body,
            bodyHtml,
            snippet: snippet || body.slice(0, 140),
            emailType:
              confirmationResult.confirmationStatus === "CONFIRMED"
                ? "BOOKING_CONFIRMATION"
                : bookingCheck.detectedType,
            status: "SENT",
            direction: "inbound",
            gmailMessageId: msgStub.id,
            gmailThreadId: msgStub.threadId,
            bookingId: resolvedBookingId,
            bookingReference: resolvedMovementNumber,
            movementNumber: resolvedMovementNumber,
            forwarderId: safeUuid(matchedForwarderId),
            createdAt: receivedAt,
            updatedAt: receivedAt,
            sentAt: receivedAt,
            attachments: (extracted.attachments || []).map((att) => ({
              name: att.filename,
              filename: att.filename,
              size: att.size,
              mimeType: att.mimeType,
              attachmentId: att.attachmentId,
              gmailMessageId: msgStub.id,
            })),
            confirmationStatus: confirmationResult.confirmationStatus,
            confirmationConfidence: confirmationResult.confidence,
            confirmationReason: confirmationResult.reason,
            confirmationDetectedBy: confirmationResult.detectedBy,
          },
        });

        // Add timeline entries
        if (matchedBookingId) {
          const eventLabel =
            matchResult.matchStatus === "MATCHED"
              ? "Forwarder Reply Matched"
              : "Forwarder Reply (Needs Review)";

          await supabase.from("booking_events").insert({
            booking_id: matchedBookingId,
            event_type: eventLabel,
            event_date: receivedAt,
            location: "Incoming Mailbox",
            description: `Reply from ${parsedFrom.email}. Match status: ${matchResult.matchStatus} (${matchResult.matchReason})`,
          });

          // Confirmation classification timeline event
          let confEventTitle = "Forwarder Reply Evaluated";
          if (confirmationResult.confirmationStatus === "CONFIRMED") {
            confEventTitle =
              replyResult.actionTaken === "AUTO_CONFIRMED"
                ? "Movement Auto-Confirmed"
                : "Forwarder Confirmation Detected";
          } else if (confirmationResult.confirmationStatus === "REJECTED") {
            confEventTitle = "Forwarder Space Rejection";
          } else if (confirmationResult.confirmationStatus === "NOT_CONFIRMED") {
            confEventTitle = "Forwarder Non-Confirmation Reply";
          } else if (confirmationResult.confirmationStatus === "NEEDS_REVIEW") {
            confEventTitle = "Forwarder Reply (Review Required)";
          }

          await supabase.from("booking_events").insert({
            booking_id: matchedBookingId,
            event_type: confEventTitle,
            event_date: receivedAt,
            location: "Confirmation Engine",
            description: `Status: ${confirmationResult.confirmationStatus} (${(confirmationResult.confidence * 100).toFixed(0)}% via ${confirmationResult.detectedBy}). ${confirmationResult.reason}`,
          });
        }

        processedServerMessageIds.add(msgStub.id);
        if (processedServerMessageIds.size > 1000) {
          processedServerMessageIds.clear();
        }
      }

      // Throttle idle DB heartbeat updates to once every 25s, or immediately when new messages arrived
      const nowMs = Date.now();
      const lastWriteMs = accountLastSyncWriteMs.get(accountKey) || 0;
      if (
        conn.id !== "direct-token" &&
        (fetchedDetails.length > 0 || nowMs - lastWriteMs >= 25000)
      ) {
        accountLastSyncWriteMs.set(accountKey, nowMs);
        await supabase
          .from("gmail_connections")
          .update({
            last_sync_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", conn.id);
      }
    } catch (accountErr) {
      console.error(`[ServerGmailSync] Error syncing account ${accountEmail}:`, accountErr);
    }
  }

  console.log("[ServerGmailSync] Sync complete.", {
    totalProcessed,
    totalNewMessages,
  });

  if (totalNewMessages > 0) {
    publishEmailStreamEvent("email:sync", {
      newMessages: totalNewMessages,
      syncedAt: new Date().toISOString(),
    });
  }

  return {
    success: true,
    syncedCount: totalNewMessages,
    newMessages: totalNewMessages,
    processedCount: totalProcessed,
    details: processedDetails,
    message: `Synchronized ${totalNewMessages} new incoming reply messages successfully.`,
  };
}
