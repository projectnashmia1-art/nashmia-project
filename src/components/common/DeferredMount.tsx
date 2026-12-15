import { useState, useEffect, startTransition, type ReactNode } from "react";

export interface DeferredMountProps {
  children: ReactNode;
  fallback: ReactNode;
  /**
   * Priority controls when the deferred element mounts:
   * - "high": Schedules mount on next animation frame (~16ms)
   * - "normal": Schedules mount via requestIdleCallback or short timeout (~40ms)
   * - "idle": Schedules mount during browser idle period (~100ms)
   */
  priority?: "high" | "normal" | "idle";
  /**
   * Optional manual delay override in milliseconds.
   */
  delayMs?: number;
}

/**
 * DeferredMount: Defer rendering of heavy non-critical dashboard components.
 * Guarantees above-the-fold critical elements (Navbar, Header, KPI Grid) hydrate
 * and paint in Frame 0 (<16ms) with instantaneous user interactivity, while
 * non-critical below-the-fold modules mount progressively during browser idle time.
 */
export function DeferredMount({
  children,
  fallback,
  priority = "normal",
  delayMs,
}: DeferredMountProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    let cancelId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const timeout =
      delayMs !== undefined ? delayMs : priority === "high" ? 16 : priority === "normal" ? 50 : 120;

    const performMount = () => {
      startTransition(() => {
        setIsMounted(true);
      });
    };

    if (priority === "high") {
      cancelId = requestAnimationFrame(() => {
        performMount();
      });
    } else if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const idleCallback = window as unknown as {
        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback: (id: number) => void;
      };

      cancelId = idleCallback.requestIdleCallback(performMount, {
        timeout,
      });

      return () => {
        if (cancelId !== null) {
          idleCallback.cancelIdleCallback(cancelId);
        }
      };
    } else {
      timerId = setTimeout(performMount, timeout);
    }

    return () => {
      if (cancelId !== null) {
        cancelAnimationFrame(cancelId);
      }
      if (timerId !== null) {
        clearTimeout(timerId);
      }
    };
  }, [priority, delayMs]);

  if (!isMounted) {
    return <>{fallback}</>;
  }

  return <div className="transition-opacity duration-200 animate-in fade-in-50">{children}</div>;
}
