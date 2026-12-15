import { useEffect, useRef, useState, useCallback } from "react";

export interface VerticalSwipeGestureOptions {
  /**
   * Callback invoked when a downward swipe gesture meets the threshold or velocity to dismiss.
   */
  onDismiss: () => void;
  /**
   * Minimum distance in pixels dragged downward to trigger dismissal.
   * Default: 75
   */
  threshold?: number;
  /**
   * Minimum velocity in px/ms downward to trigger dismissal on flick gestures.
   * Default: 0.35
   */
  velocityThreshold?: number;
  /**
   * Whether the swipe gesture detection is enabled. Typically true on mobile viewports (< 640px).
   * Default: true
   */
  enabled?: boolean;
  /**
   * When true, only touch gestures originating directly on the drag handle will initiate dismissal.
   * Ideal for dense form modals with heavy scrollable areas.
   * Default: false
   */
  onlyHandle?: boolean;
  /**
   * Callback providing normalized drag progress (0 to 1) for fading backdrops or dynamic transforms.
   */
  onDragProgress?: (progress: number) => void;
  /**
   * Callback fired when dragging begins.
   */
  onDragStart?: () => void;
  /**
   * Callback fired when dragging ends, indicating whether dismissal was triggered.
   */
  onDragEnd?: (dismissed: boolean) => void;
}

export interface VerticalSwipeGestureResult<T extends HTMLElement = HTMLElement> {
  elementRef: React.MutableRefObject<T | null>;
  handleRef: React.MutableRefObject<HTMLElement | null>;
  /**
   * Callback ref to pass to the sheet/dialog container element.
   * Triggers listener attachment reliably even inside dynamic Radix Portals.
   */
  setElementRef: (node: T | null) => void;
  /**
   * Callback ref to pass to the drag handle element.
   */
  setHandleRef: (node: HTMLElement | null) => void;
  isDragging: boolean;
  resetPosition: (animate?: boolean) => void;
  triggerDismiss: () => void;
}

interface TouchSample {
  x: number;
  y: number;
  time: number;
}

/**
 * Checks if an element is a vertically scrollable container.
 */
function isScrollableContainer(node: HTMLElement): boolean {
  if (!node || node === document.body || node === document.documentElement) {
    return false;
  }
  try {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const isScrollableType =
      overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
    return isScrollableType && node.scrollHeight > node.clientHeight + 2;
  } catch {
    return false;
  }
}

/**
 * Traverses from target up to the boundary element.
 * Returns true if ANY ancestor has scrolled down (scrollTop > 1), meaning downward touch
 * is intended to scroll the content upward, NOT drag the sheet down.
 */
function hasScrolledAncestor(target: HTMLElement | null, boundary: HTMLElement): boolean {
  let curr: HTMLElement | null = target;
  while (curr && curr !== boundary && curr !== document.body) {
    if (isScrollableContainer(curr) && curr.scrollTop > 1) {
      return true;
    }
    curr = curr.parentElement;
  }
  if (boundary && isScrollableContainer(boundary) && boundary.scrollTop > 1) {
    return true;
  }
  return false;
}

/**
 * Checks whether an element is an interactive control that should take priority
 * over bottom sheet dismissal dragging.
 */
function isInteractiveElement(target: HTMLElement): boolean {
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='combobox'], [role='slider'], [role='spinbutton'], [role='listbox'], [role='switch'], button, a, label[for], [data-prevent-swipe]",
    ),
  );
}

/**
 * Custom hook for detecting vertical swipe-down gestures on mobile bottom sheets.
 * Uses stateful callback refs for reliable portal attachment, rolling instantaneous
 * release velocity tracking, overscroll protection, and zero-flicker dismissal.
 */
export function useVerticalSwipeGesture<T extends HTMLElement = HTMLElement>({
  onDismiss,
  threshold = 75,
  velocityThreshold = 0.35,
  enabled = true,
  onlyHandle = false,
  onDragProgress,
  onDragStart,
  onDragEnd,
}: VerticalSwipeGestureOptions): VerticalSwipeGestureResult<T> {
  const elementRef = useRef<T | null>(null);
  const handleRef = useRef<HTMLElement | null>(null);
  const [elementNode, setElementNode] = useState<T | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);

  // Keep latest callbacks in refs so listener effect never tears down mid-drag
  const onDismissRef = useRef(onDismiss);
  const onDragProgressRef = useRef(onDragProgress);
  const onDragStartRef = useRef(onDragStart);
  const onDragEndRef = useRef(onDragEnd);
  onDismissRef.current = onDismiss;
  onDragProgressRef.current = onDragProgress;
  onDragStartRef.current = onDragStart;
  onDragEndRef.current = onDragEnd;

  const startPosRef = useRef<TouchSample | null>(null);
  const startTargetRef = useRef<HTMLElement | null>(null);
  const samplesRef = useRef<TouchSample[]>([]);
  const isDirectHandleTouchRef = useRef(false);
  const isHeaderTouchRef = useRef(false);
  const isEligibleForDragRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);

  const setElementRef = useCallback((node: T | null) => {
    elementRef.current = node;
    setElementNode(node);
  }, []);

  const setHandleRef = useCallback((node: HTMLElement | null) => {
    handleRef.current = node;
  }, []);

  const clearTimers = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
  }, []);

  const resetPosition = useCallback(
    (animate = true) => {
      clearTimers();
      const el = elementRef.current;
      if (!el) return;

      el.removeAttribute("data-swipe-dismissed");
      if (animate) {
        el.style.transition =
          "transform 230ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease-out";
        el.style.transform = "";
        el.style.opacity = "";
        cleanupTimerRef.current = window.setTimeout(() => {
          if (elementRef.current === el) {
            el.style.transition = "";
          }
        }, 235);
      } else {
        el.style.transition = "";
        el.style.transform = "";
        el.style.opacity = "";
      }

      onDragProgressRef.current?.(0);

      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setIsDragging(false);
      }
    },
    [clearTimers],
  );

  const applyTransform = useCallback((delta: number) => {
    const el = elementRef.current;
    if (!el) return;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }

    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const targetEl = elementRef.current;
      if (!targetEl) return;

      const clampedY = Math.max(0, delta);
      targetEl.style.transition = "none";
      targetEl.style.transform = `translate3d(0, ${clampedY}px, 0)`;

      const sheetHeight = targetEl.offsetHeight || 420;
      const progressScale = Math.min(280, Math.max(160, sheetHeight * 0.55));
      const normalized = Math.min(1, Math.max(0, clampedY / progressScale));
      onDragProgressRef.current?.(normalized);
    });
  }, []);

  const triggerDismiss = useCallback(() => {
    clearTimers();
    const el = elementRef.current;
    if (!el) {
      onDragProgressRef.current?.(1);
      onDismissRef.current();
      return;
    }

    el.style.transition = "transform 190ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out";
    el.style.transform = "translate3d(0, 100%, 0)";
    el.style.opacity = "0.2";
    onDragProgressRef.current?.(1);

    cleanupTimerRef.current = window.setTimeout(() => {
      if (elementRef.current === el) {
        // Lock visually off-screen so Radix Dialog / Sheet exit classes don't snap back and double-animate
        el.setAttribute("data-swipe-dismissed", "true");
      }
      onDismissRef.current();
    }, 185);
  }, [clearTimers]);

  useEffect(() => {
    const el = elementNode || elementRef.current;
    if (!el) return;

    // Ensure a freshly mounted or re-opened sheet starts clean
    el.removeAttribute("data-swipe-dismissed");
    el.style.transform = "";
    el.style.transition = "";
    el.style.opacity = "";

    // Also watch Radix data-state transitions to clear dismissed marker if the same node is reopened
    const observer = new MutationObserver(() => {
      if (el.getAttribute("data-state") === "open") {
        el.removeAttribute("data-swipe-dismissed");
        el.style.transform = "";
        el.style.transition = "";
        el.style.opacity = "";
      }
    });
    observer.observe(el, { attributes: true, attributeFilter: ["data-state"] });

    if (!enabled) {
      return () => {
        observer.disconnect();
      };
    }

    const isHandleTarget = (target: HTMLElement | null) => {
      if (!target) return false;
      return Boolean(
        handleRef.current?.contains(target) ||
        target.closest("[data-swipe-handle]") ||
        target.getAttribute("data-swipe-handle"),
      );
    };

    const isHeaderTarget = (target: HTMLElement | null) => {
      if (!target) return false;
      return Boolean(target.closest("[data-sheet-header]"));
    };

    const onStart = (clientX: number, clientY: number, target: HTMLElement | null) => {
      if (!target) {
        isEligibleForDragRef.current = false;
        return;
      }

      if (target.closest("[data-prevent-swipe]")) {
        isEligibleForDragRef.current = false;
        return;
      }

      const isHandle = isHandleTarget(target);
      const isHeader = isHeaderTarget(target);
      const isInteractive = isInteractiveElement(target);

      // Interactive controls (buttons, inputs, selects, links) always win unless inside dedicated drag handle pill
      if (isInteractive && !isHandle) {
        isEligibleForDragRef.current = false;
        return;
      }

      // In onlyHandle mode, only handle or non-interactive sheet header initiates drag
      if (onlyHandle && !isHandle && !isHeader) {
        isEligibleForDragRef.current = false;
        return;
      }

      // If any scrollable container from target up to sheet root is scrolled down, let native scroll happen
      const scrolledDown = hasScrolledAncestor(target, el);
      if (scrolledDown && !isHandle) {
        isEligibleForDragRef.current = false;
        return;
      }

      const now = performance.now();
      isDirectHandleTouchRef.current = isHandle;
      isHeaderTouchRef.current = isHeader;
      isEligibleForDragRef.current = true;
      startTargetRef.current = target;
      startPosRef.current = { x: clientX, y: clientY, time: now };
      samplesRef.current = [{ x: clientX, y: clientY, time: now }];
      isDraggingRef.current = false;
    };

    const onMove = (
      clientX: number,
      clientY: number,
      cancelable: boolean,
      preventDefault: () => void,
    ) => {
      if (!startPosRef.current || !isEligibleForDragRef.current) return;

      const now = performance.now();
      const deltaX = clientX - startPosRef.current.x;
      const deltaY = clientY - startPosRef.current.y;

      samplesRef.current.push({ x: clientX, y: clientY, time: now });
      // Keep last 120ms of samples for accurate release flick velocity
      while (
        samplesRef.current.length > 2 &&
        samplesRef.current[0] &&
        now - samplesRef.current[0].time > 120
      ) {
        samplesRef.current.shift();
      }

      if (!isDraggingRef.current) {
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);

        if (isDirectHandleTouchRef.current) {
          // Dedicated handle engages immediately on 2px downward drag
          if (deltaY > 2 && absY >= absX * 0.85) {
            isDraggingRef.current = true;
            setIsDragging(true);
            onDragStartRef.current?.();
          }
        } else if (isHeaderTouchRef.current) {
          // Sheet header engages on 4px downward drag
          if (deltaY > 4 && absY > absX * 1.1) {
            isDraggingRef.current = true;
            setIsDragging(true);
            onDragStartRef.current?.();
          } else if (deltaY < -6 || (absX > 10 && absX > absY * 1.2)) {
            isEligibleForDragRef.current = false;
            return;
          }
        } else {
          // Body touch: early lockout if scrolling content down (swiping up) or horizontal table swipe
          if (deltaY < -4 || (absX > 7 && absX > absY * 1.15)) {
            isEligibleForDragRef.current = false;
            return;
          }
          if (deltaY > 5 && absY > absX * 1.15) {
            if (!hasScrolledAncestor(startTargetRef.current, el)) {
              isDraggingRef.current = true;
              setIsDragging(true);
              onDragStartRef.current?.();
            } else {
              isEligibleForDragRef.current = false;
              return;
            }
          }
        }
      }

      if (isDraggingRef.current) {
        if (cancelable) preventDefault();
        const positiveY = Math.max(0, deltaY);
        const effectiveThreshold = Math.min(
          threshold,
          Math.max(48, (el.offsetHeight || 400) * 0.25),
        );
        const dragged =
          positiveY > effectiveThreshold
            ? effectiveThreshold + (positiveY - effectiveThreshold) * 0.9
            : positiveY;
        applyTransform(dragged);
      }
    };

    const onEnd = (cancelled = false) => {
      const samples = samplesRef.current;
      const start = startPosRef.current;
      const last = samples[samples.length - 1] ?? start;

      if (isDraggingRef.current && start && last && !cancelled) {
        const deltaY = last.y - start.y;
        const deltaX = last.x - start.x;

        // Calculate instantaneous release velocity using a recent window (~60-110ms before release)
        let refSample = samples[0] ?? start;
        for (let i = samples.length - 2; i >= 0; i--) {
          const sample = samples[i];
          if (!sample) continue;
          if (last.time - sample.time >= 20) {
            refSample = sample;
            if (last.time - sample.time >= 65) break;
          }
        }
        const dt = Math.max(8, last.time - refSample.time);
        const releaseVelocityY = (last.y - refSample.y) / dt;

        const effectiveThreshold = Math.min(
          threshold,
          Math.max(48, (el.offsetHeight || 400) * 0.25),
        );

        const isPastThreshold = deltaY >= effectiveThreshold;
        const isFastFlick = releaseVelocityY >= velocityThreshold && deltaY > 24;
        const isStrongUpwardCancel = releaseVelocityY < -0.3 && deltaY < effectiveThreshold * 1.35;
        const isDominantVertical = Math.abs(deltaY) > Math.abs(deltaX) * 1.05;

        const shouldDismiss =
          (isPastThreshold || isFastFlick) && !isStrongUpwardCancel && isDominantVertical;

        onDragEndRef.current?.(shouldDismiss);

        if (shouldDismiss) {
          triggerDismiss();
        } else {
          resetPosition(true);
        }
      } else if (isDraggingRef.current) {
        onDragEndRef.current?.(false);
        resetPosition(true);
      }

      isDraggingRef.current = false;
      setIsDragging(false);
      startPosRef.current = null;
      startTargetRef.current = null;
      samplesRef.current = [];
      isDirectHandleTouchRef.current = false;
      isHeaderTouchRef.current = false;
      isEligibleForDragRef.current = false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (e.touches.length !== 1 || !touch) return;
      onStart(touch.clientX, touch.clientY, e.target as HTMLElement | null);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (e.touches.length !== 1 || !touch) return;
      onMove(touch.clientX, touch.clientY, e.cancelable, () => e.preventDefault());
    };

    const handleTouchEnd = () => onEnd(false);
    const handleTouchCancel = () => onEnd(true);

    // Mouse/pen pointer dragging on drag handle and sheet header (supports desktop DevTools testing)
    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (isHandleTarget(target) || (isHeaderTarget(target) && !isInteractiveElement(target))) {
        onStart(e.clientX, e.clientY, target);
        if (!isEligibleForDragRef.current) return;

        const onPointerMove = (pe: PointerEvent) => {
          onMove(pe.clientX, pe.clientY, pe.cancelable, () => pe.preventDefault());
        };
        const onPointerUp = (pe: PointerEvent) => {
          onEnd(pe.type === "pointercancel");
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("pointerup", onPointerUp);
          window.removeEventListener("pointercancel", onPointerUp);
        };
        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp);
        window.addEventListener("pointercancel", onPointerUp);
      }
    };

    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", handleTouchEnd, { passive: true });
    el.addEventListener("touchcancel", handleTouchCancel, { passive: true });
    el.addEventListener("pointerdown", handlePointerDown);

    return () => {
      observer.disconnect();
      clearTimers();
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
      el.removeEventListener("touchcancel", handleTouchCancel);
      el.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [
    elementNode,
    enabled,
    threshold,
    velocityThreshold,
    onlyHandle,
    applyTransform,
    resetPosition,
    triggerDismiss,
    clearTimers,
  ]);

  return {
    elementRef,
    handleRef,
    setElementRef,
    setHandleRef,
    isDragging,
    resetPosition,
    triggerDismiss,
  };
}
