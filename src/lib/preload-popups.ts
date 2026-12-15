/**
 * Idle Popup Preloader
 * Pre-warms lazy-loaded modal/drawer JS chunks during browser idle time
 * after the route paints, eliminating network fetch stalls on first click.
 */

const scheduledLoaders = new Set<string>();

export function scheduleIdlePreload(
  key: string,
  loader: () => Promise<unknown>,
  delayMs = 280,
): () => void {
  if (typeof window === "undefined" || scheduledLoaders.has(key)) {
    return () => {};
  }

  let cancelled = false;
  let idleId: number | null = null;
  let timeoutId: number | null = null;

  const run = () => {
    if (cancelled || scheduledLoaders.has(key)) return;
    scheduledLoaders.add(key);
    void loader().catch(() => {
      scheduledLoaders.delete(key);
    });
  };

  timeoutId = window.setTimeout(() => {
    if (cancelled) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(run, { timeout: 1200 });
    } else {
      run();
    }
  }, delayMs);

  return () => {
    cancelled = true;
    if (timeoutId !== null) window.clearTimeout(timeoutId);
    const win = window as Window & { cancelIdleCallback?: (id: number) => void };
    if (idleId !== null && typeof win.cancelIdleCallback === "function") {
      win.cancelIdleCallback(idleId);
    }
  };
}
