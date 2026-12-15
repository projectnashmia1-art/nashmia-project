import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Persistent top hairline route transition bar mounted in __root.tsx.
 * Gives immediate visual feedback the instant navigation starts and smoothly
 * sweeps to completion as the new page settles.
 */
function RouteTransitionBar() {
  const { isLoading, pathname } = useRouterState({
    select: (s) => ({
      isLoading: s.isLoading || s.status === "pending",
      pathname: s.location.pathname,
    }),
  });

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const prevPathRef = useRef(pathname);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    if (isLoading) {
      clearTimer();
      setVisible(true);
      setProgress(0.62);
      return;
    }

    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      clearTimer();
      setVisible(true);
      setProgress(1);
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 320);
    } else if (visible) {
      clearTimer();
      setProgress(1);
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 240);
    }

    return clearTimer;
  }, [isLoading, pathname, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="route-progress-bar"
          aria-hidden="true"
          initial={{ opacity: 0, scaleX: 0.08 }}
          animate={{ opacity: 1, scaleX: progress }}
          exit={{ opacity: 0 }}
          transition={{
            scaleX: { duration: isLoading ? 0.45 : 0.28, ease: SMOOTH_EASE },
            opacity: { duration: 0.2, ease: "easeOut" },
          }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2px] origin-left bg-gradient-to-r from-[#6A80A9]/60 via-slate-900 to-[#6A80A9] dark:from-slate-400/50 dark:via-white dark:to-slate-300"
        />
      )}
    </AnimatePresence>
  );
}

/**
 * Global Smooth Page Transition
 * - GPU-composited opacity + fluid vertical glide & micro-scale settle (420ms)
 * - Releases will-change after settle so fixed modals/drawers stay viewport-anchored
 * - Respects OS prefers-reduced-motion automatically via MotionConfig
 */
export function PageTransition({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const pathname = useLocation({
    select: (loc) => loc.pathname,
  });
  const [isTransitioning, setIsTransitioning] = useState(true);

  useEffect(() => {
    setIsTransitioning(true);
  }, [pathname]);

  return (
    <motion.div
      key={pathname}
      data-page-transition="true"
      initial={{ opacity: 0, y: 20, scale: 0.988 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: SMOOTH_EASE }}
      onAnimationComplete={() => setIsTransitioning(false)}
      style={isTransitioning ? { willChange: "transform, opacity" } : undefined}
      className={`w-full min-w-0 max-w-full origin-top ${className}`.trim()}
    >
      {children}
    </motion.div>
  );
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.34, ease: SMOOTH_EASE }}>
      <RouteTransitionBar />
      {children}
    </MotionConfig>
  );
}
