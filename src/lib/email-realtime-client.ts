/**
 * Client-Side Real-Time Email Push Listener
 *
 * Maintains a single shared instant-resolve long-poll loop to /api/emails/live-events
 * per browser tab, delivering newly synced or sent booking emails in real time (<50ms).
 */

export interface RealtimeEmailPayload {
  event: "email:new" | "email:sent" | "email:sync" | "ready";
  email?: {
    id: string;
    threadId: string;
    userId?: string;
    fromEmail: string;
    fromName?: string | null;
    toEmail: string;
    toName?: string | null;
    subject: string;
    body: string;
    bodyHtml?: string | null;
    snippet?: string | null;
    emailType: string;
    status: string;
    direction: "inbound" | "outbound";
    gmailMessageId?: string | null;
    gmailThreadId?: string | null;
    bookingId?: string | null;
    bookingReference?: string | null;
    movementNumber?: string | null;
    forwarderId?: string | null;
    createdAt: string;
    updatedAt: string;
    sentAt?: string | null;
    attachments?: Array<{
      name?: string;
      filename?: string;
      size?: string | number;
      mimeType?: string;
      attachmentId?: string;
    }>;
    confirmationStatus?: string | null;
    confirmationConfidence?: number;
    confirmationReason?: string | null;
    confirmationDetectedBy?: string;
  };
  bookingId?: string | null;
  movementNumber?: string | null;
  actionTaken?: string;
  confirmationStatus?: string | null;
  newMessages?: number;
  syncedAt?: string;
}

type RealtimeEmailListener = (payload: RealtimeEmailPayload) => void;

const listeners = new Set<RealtimeEmailListener>();
let activeAbortController: AbortController | null = null;
let isLoopRunning = false;
let currentSeq: number | null = null;
let lastHealthyPollAt = 0;

function dispatchToListeners(payload: RealtimeEmailPayload) {
  listeners.forEach((fn) => {
    try {
      fn(payload);
    } catch (err) {
      console.warn("[EmailRealtimeClient] Listener error:", err);
    }
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("nashmia:realtime-email", { detail: payload }));
  }
}

async function runRealtimePollLoop() {
  if (typeof window === "undefined" || isLoopRunning) return;
  isLoopRunning = true;

  try {
    while (listeners.size > 0) {
      const ac = new AbortController();
      activeAbortController = ac;

      try {
        const isInit = currentSeq === null;
        const url = isInit
          ? "/api/emails/live-events?init=1"
          : `/api/emails/live-events?sinceSeq=${currentSeq}`;

        const timeoutId = setTimeout(() => ac.abort(), 22000);
        const res = await fetch(url, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: ac.signal,
        });
        clearTimeout(timeoutId);

        if (!res.ok) {
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }

        const data = (await res.json()) as {
          seq?: number;
          events?: Array<{
            seq: number;
            event: RealtimeEmailPayload["event"];
            payload: Record<string, unknown>;
          }>;
        };

        lastHealthyPollAt = Date.now();

        if (typeof data.seq === "number") {
          currentSeq = data.seq;
        }

        if (isInit) {
          dispatchToListeners({ event: "ready" });
        }

        if (Array.isArray(data.events) && data.events.length > 0) {
          for (const item of data.events) {
            dispatchToListeners({
              ...(item.payload || {}),
              event: item.event,
            } as RealtimeEmailPayload);
          }
        }
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") {
          if (listeners.size === 0) break;
          // Aborted due to timeout or wake-up; brief pause before next poll
          await new Promise((r) => setTimeout(r, 300));
        } else {
          await new Promise((r) => setTimeout(r, 1500));
        }
      } finally {
        if (activeAbortController === ac) {
          activeAbortController = null;
        }
      }
    }
  } finally {
    isLoopRunning = false;
  }
}

export function isEmailStreamHealthy(): boolean {
  if (typeof window === "undefined") return false;
  return isLoopRunning && Date.now() - lastHealthyPollAt < 30000;
}

export function subscribeRealtimeEmails(listener: RealtimeEmailListener): () => void {
  listeners.add(listener);
  if (!isLoopRunning) {
    void runRealtimePollLoop();
  }

  const handleWake = () => {
    if (document.visibilityState === "visible" && !isLoopRunning && listeners.size > 0) {
      void runRealtimePollLoop();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("visibilitychange", handleWake);
    window.addEventListener("online", handleWake);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("visibilitychange", handleWake);
      window.removeEventListener("online", handleWake);
    }
    if (listeners.size === 0 && activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
      currentSeq = null;
    }
  };
}
