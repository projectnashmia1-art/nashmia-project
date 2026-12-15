/**
 * Server-Side Real-Time Email Event Hub
 *
 * Broadcasts newly synced or sent booking emails immediately to connected browsers
 * via instant-resolve HTTP long-polling (/api/emails/live-events) and optional SSE subscribers.
 */

export type EmailStreamEventName = "email:new" | "email:sent" | "email:sync" | "ready";

export interface BufferedEmailStreamEvent {
  seq: number;
  event: EmailStreamEventName;
  payload: Record<string, unknown>;
  timestamp: number;
}

interface SseSubscriber {
  id: number;
  controller: ReadableStreamDefaultController<Uint8Array>;
}

interface PollWaiter {
  sinceSeq: number;
  resolve: (result: { seq: number; events: BufferedEmailStreamEvent[] }) => void;
  timer: ReturnType<typeof setTimeout>;
  cleanupAbort?: () => void;
}

const MAX_BUFFERED_EVENTS = 60;
const encoder = new TextEncoder();
const subscribers = new Set<SseSubscriber>();
const pollWaiters = new Set<PollWaiter>();
const eventBuffer: BufferedEmailStreamEvent[] = [];

let nextSubscriberId = 1;
let currentSeq = 0;

export function getCurrentEmailEventSeq(): number {
  return currentSeq;
}

export function getEmailEventsSince(sinceSeq: number): BufferedEmailStreamEvent[] {
  if (sinceSeq >= currentSeq) return [];
  return eventBuffer.filter((item) => item.seq > sinceSeq);
}

export function subscribeEmailStream(
  controller: ReadableStreamDefaultController<Uint8Array>,
): () => void {
  const entry: SseSubscriber = {
    id: nextSubscriberId++,
    controller,
  };
  subscribers.add(entry);

  return () => {
    subscribers.delete(entry);
  };
}

export function waitForEmailEvents(
  sinceSeq: number,
  timeoutMs = 15000,
  signal?: AbortSignal,
): Promise<{ seq: number; events: BufferedEmailStreamEvent[] }> {
  const immediate = getEmailEventsSince(sinceSeq);
  if (immediate.length > 0) {
    return Promise.resolve({ seq: currentSeq, events: immediate });
  }

  if (signal?.aborted) {
    return Promise.resolve({ seq: currentSeq, events: [] });
  }

  return new Promise((resolve) => {
    const waiter: PollWaiter = {
      sinceSeq,
      resolve,
      timer: setTimeout(() => {
        pollWaiters.delete(waiter);
        waiter.cleanupAbort?.();
        resolve({ seq: currentSeq, events: [] });
      }, timeoutMs),
    };

    if (signal) {
      const onAbort = () => {
        clearTimeout(waiter.timer);
        pollWaiters.delete(waiter);
        resolve({ seq: currentSeq, events: [] });
      };
      signal.addEventListener("abort", onAbort, { once: true });
      waiter.cleanupAbort = () => signal.removeEventListener("abort", onAbort);
    }

    pollWaiters.add(waiter);
  });
}

export function publishEmailStreamEvent(
  event: EmailStreamEventName,
  payload: Record<string, unknown>,
): void {
  currentSeq += 1;
  const entry: BufferedEmailStreamEvent = {
    seq: currentSeq,
    event,
    payload,
    timestamp: Date.now(),
  };

  eventBuffer.push(entry);
  if (eventBuffer.length > MAX_BUFFERED_EVENTS) {
    eventBuffer.splice(0, eventBuffer.length - MAX_BUFFERED_EVENTS);
  }

  // Instantly wake up all waiting HTTP long-poll browser clients (<1ms)
  if (pollWaiters.size > 0) {
    for (const waiter of Array.from(pollWaiters)) {
      const missed = getEmailEventsSince(waiter.sinceSeq);
      if (missed.length > 0) {
        clearTimeout(waiter.timer);
        waiter.cleanupAbort?.();
        pollWaiters.delete(waiter);
        waiter.resolve({ seq: currentSeq, events: missed });
      }
    }
  }

  // Also push to any raw SSE stream subscribers if attached
  if (subscribers.size > 0) {
    try {
      const chunk = encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
      for (const sub of Array.from(subscribers)) {
        try {
          sub.controller.enqueue(chunk);
        } catch {
          subscribers.delete(sub);
        }
      }
    } catch {
      // Ignore serialization error
    }
  }
}

export function getEmailStreamClientCount(): number {
  return subscribers.size + pollWaiters.size;
}
