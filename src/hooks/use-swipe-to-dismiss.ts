import { useEffect, useRef, useState, useCallback } from "react";
export {
  useVerticalSwipeGesture,
  type VerticalSwipeGestureOptions,
  type VerticalSwipeGestureResult,
} from "./use-vertical-swipe-gesture";

export interface SwipeToDismissOptions {
  onDismiss: () => void;
  direction?: "down" | "right" | "left";
  threshold?: number; // Minimum px dragged to trigger dismiss (default: 65)
  velocityThreshold?: number; // Minimum velocity in px/ms to trigger dismiss (default: 0.35)
  enabled?: boolean;
  onDragProgress?: (progress: number) => void;
  onlyHandle?: boolean; // When true, only dragging via the drag handle triggers dismiss
}

interface TouchSample {
  x: number;
  y: number;
  time: number;
}

function isScrollableNode(node: HTMLElement): boolean {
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

function hasScrolledParent(target: HTMLElement | null, boundary: HTMLElement): boolean {
  let curr: HTMLElement | null = target;
  while (curr && curr !== boundary && curr !== document.body) {
    if (isScrollableNode(curr) && curr.scrollTop > 1) {
      return true;
    }
    curr = curr.parentElement;
  }
  if (boundary && isScrollableNode(boundary) && boundary.scrollTop > 1) {
    return true;
  }
  return false;
}

function isInteractiveControl(target: HTMLElement): boolean {
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='combobox'], [role='slider'], [role='spinbutton'], [role='listbox'], [role='switch'], button, a, label[for], [data-prevent-swipe]",
    ),
  );
}

export function useSwipeToDismiss<T extends HTMLElement = HTMLElement>({
  onDismiss,
  direction = "down",
  threshold = 65,
  velocityThreshold = 0.35,
  enabled = true,
  onDragProgress,
  onlyHandle = false,
}: SwipeToDismissOptions) {
  const elementRef = useRef<T | null>(null);
  const handleRef = useRef<HTMLElement | null>(null);
  const [elementNode, setElementNode] = useState<T | null>(null);

  const onDismissRef = useRef(onDismiss);
  const onDragProgressRef = useRef(onDragProgress);
  onDismissRef.current = onDismiss;
  onDragProgressRef.current = onDragProgress;

  const isDraggingRef = useRef(false);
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

  const resetTransform = useCallback(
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
    },
    [clearTimers],
  );

  const applyTransform = useCallback(
    (delta: number) => {
      const el = elementRef.current;
      if (!el) return;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        const targetEl = elementRef.current;
        if (!targetEl) return;
        targetEl.style.transition = "none";

        let clampedDelta = 0;
        if (direction === "down") {
          clampedDelta = Math.max(0, delta);
          targetEl.style.transform = `translate3d(0, ${clampedDelta}px, 0)`;
        } else if (direction === "right") {
          clampedDelta = Math.max(0, delta);
          targetEl.style.transform = `translate3d(${clampedDelta}px, 0, 0)`;
        } else if (direction === "left") {
          clampedDelta = Math.min(0, delta);
          targetEl.style.transform = `translate3d(${clampedDelta}px, 0, 0)`;
        }

        const dim =
          direction === "down" ? targetEl.offsetHeight || 420 : targetEl.offsetWidth || 360;
        const progressScale = Math.min(280, Math.max(150, dim * 0.55));
        onDragProgressRef.current?.(Math.min(1, Math.abs(clampedDelta) / progressScale));
      });
    },
    [direction],
  );

  const triggerDismissAnimation = useCallback(() => {
    clearTimers();
    const el = elementRef.current;
    if (!el) {
      onDragProgressRef.current?.(1);
      onDismissRef.current();
      return;
    }

    el.style.transition = "transform 190ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out";
    if (direction === "down") {
      el.style.transform = "translate3d(0, 100%, 0)";
    } else if (direction === "right") {
      el.style.transform = "translate3d(100%, 0, 0)";
    } else if (direction === "left") {
      el.style.transform = "translate3d(-100%, 0, 0)";
    }
    el.style.opacity = "0.2";
    onDragProgressRef.current?.(1);

    cleanupTimerRef.current = window.setTimeout(() => {
      if (elementRef.current === el) {
        el.setAttribute("data-swipe-dismissed", "true");
      }
      onDismissRef.current();
    }, 185);
  }, [direction, clearTimers]);

  useEffect(() => {
    const el = elementNode || elementRef.current;
    if (!el) return;

    el.removeAttribute("data-swipe-dismissed");
    el.style.transform = "";
    el.style.transition = "";
    el.style.opacity = "";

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
      const isInteractive = isInteractiveControl(target);

      if (isInteractive && !isHandle) {
        isEligibleForDragRef.current = false;
        return;
      }

      if (onlyHandle && !isHandle && !isHeader) {
        isEligibleForDragRef.current = false;
        return;
      }

      const isScrolledDown = hasScrolledParent(target, el);
      if (isScrolledDown && !isHandle && direction === "down") {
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
          if (direction === "down" && deltaY > 2 && absY >= absX * 0.85) {
            isDraggingRef.current = true;
          } else if (direction === "right" && deltaX > 2 && absX >= absY * 0.85) {
            isDraggingRef.current = true;
          } else if (direction === "left" && deltaX < -2 && absX >= absY * 0.85) {
            isDraggingRef.current = true;
          }
        } else if (direction === "down") {
          if (isHeaderTouchRef.current) {
            if (deltaY > 4 && absY > absX * 1.1) {
              isDraggingRef.current = true;
            } else if (deltaY < -6 || (absX > 10 && absX > absY * 1.2)) {
              isEligibleForDragRef.current = false;
              return;
            }
          } else {
            if (deltaY < -4 || (absX > 7 && absX > absY * 1.15)) {
              isEligibleForDragRef.current = false;
              return;
            }
            if (deltaY > 5 && absY > absX * 1.15) {
              if (!hasScrolledParent(startTargetRef.current, el)) {
                isDraggingRef.current = true;
              } else {
                isEligibleForDragRef.current = false;
                return;
              }
            }
          }
        } else if (direction === "right") {
          if (absY > 7 && absY > absX * 1.15) {
            isEligibleForDragRef.current = false;
            return;
          }
          if (deltaX > 6 && absX > absY * 1.2) {
            isDraggingRef.current = true;
          }
        } else if (direction === "left") {
          if (absY > 7 && absY > absX * 1.15) {
            isEligibleForDragRef.current = false;
            return;
          }
          if (deltaX < -6 && absX > absY * 1.2) {
            isDraggingRef.current = true;
          }
        }
      }

      if (isDraggingRef.current) {
        if (cancelable) preventDefault();
        if (direction === "down") {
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
        } else if (direction === "right") {
          applyTransform(Math.max(0, deltaX));
        } else if (direction === "left") {
          applyTransform(Math.min(0, deltaX));
        }
      }
    };

    const onEnd = (cancelled = false) => {
      const samples = samplesRef.current;
      const start = startPosRef.current;
      const last = samples[samples.length - 1] ?? start;

      if (isDraggingRef.current && start && last && !cancelled) {
        const deltaY = last.y - start.y;
        const deltaX = last.x - start.x;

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
        const velocityY = (last.y - refSample.y) / dt;
        const velocityX = (last.x - refSample.x) / dt;

        let shouldDismiss = false;
        if (direction === "down") {
          const effectiveThreshold = Math.min(
            threshold,
            Math.max(48, (el.offsetHeight || 400) * 0.25),
          );
          const isPastThreshold = deltaY >= effectiveThreshold;
          const isFastFlick = velocityY >= velocityThreshold && deltaY > 24;
          const isStrongCancel = velocityY < -0.3 && deltaY < effectiveThreshold * 1.35;
          shouldDismiss =
            (isPastThreshold || isFastFlick) &&
            !isStrongCancel &&
            Math.abs(deltaY) > Math.abs(deltaX) * 1.05;
        } else if (direction === "right") {
          const isPastThreshold = deltaX >= threshold;
          const isFastFlick = velocityX >= velocityThreshold && deltaX > 24;
          shouldDismiss = (isPastThreshold || isFastFlick) && velocityX > -0.25;
        } else if (direction === "left") {
          const isPastThreshold = deltaX <= -threshold;
          const isFastFlick = velocityX <= -velocityThreshold && deltaX < -24;
          shouldDismiss = (isPastThreshold || isFastFlick) && velocityX < 0.25;
        }

        if (shouldDismiss) {
          triggerDismissAnimation();
        } else {
          resetTransform(true);
        }
      } else if (isDraggingRef.current) {
        resetTransform(true);
      }

      isDraggingRef.current = false;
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

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (isHandleTarget(target) || (isHeaderTarget(target) && !isInteractiveControl(target))) {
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
    direction,
    threshold,
    velocityThreshold,
    onlyHandle,
    applyTransform,
    resetTransform,
    triggerDismissAnimation,
    clearTimers,
  ]);

  return {
    elementRef,
    handleRef,
    setElementRef,
    setHandleRef,
  };
}
