import { useState, useEffect, lazy, Suspense, type ReactNode } from "react";
import { AppSidebar } from "@/components/nashmia/AppSidebar";
import { PageTransition } from "@/components/common/PageTransition";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import type { DrawerTab } from "@/components/nashmia/movements/MovementLifecycleDrawer";
import type { FullBookingRecord } from "@/lib/supabase-services";

import { scheduleIdlePreload } from "@/lib/preload-popups";

const loadMovementLifecycleDrawer = () =>
  import("@/components/nashmia/movements/MovementLifecycleDrawer").then((mod) => ({
    default: mod.MovementLifecycleDrawer,
  }));

const MovementLifecycleDrawer = lazy(loadMovementLifecycleDrawer);

export interface AppLayoutProps {
  children: ReactNode | ((props: { onOpenMobileMenu: () => void }) => ReactNode);
  bg?: string;
  maxWidth?: string;
  mainClassName?: string;
}

export function AppLayout({
  children,
  bg = "bg-white dark:bg-[#090B0E]",
  maxWidth = "max-w-[1520px]",
  mainClassName = "px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12",
}: AppLayoutProps) {
  const [navOpen, setNavOpen] = useState(false);
  const queryClient = useQueryClient();

  // Global Movement Lifecycle Drawer in-place state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerRef, setDrawerRef] = useState<string | null>(null);
  const [drawerBookingId, setDrawerBookingId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab | null>(null);
  const [drawerInitialBooking, setDrawerInitialBooking] = useState<
    FullBookingRecord | Record<string, unknown> | null
  >(null);

  useEffect(() => {
    const handleOpenMovement = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          movementNumber?: string;
          reference?: string;
          bookingReference?: string;
          bookingId?: string;
          defaultTab?: DrawerTab;
          tab?: DrawerTab;
          isDocument?: boolean;
          booking?: FullBookingRecord | Record<string, unknown>;
        }>
      ).detail;

      if (!detail) return;
      const ref =
        detail.movementNumber || detail.reference || detail.bookingReference || detail.bookingId;

      if (ref && ref.trim()) {
        const cleanRef = ref.trim().toUpperCase();
        setDrawerRef(cleanRef);
        setDrawerBookingId(detail.bookingId || null);
        setDrawerTab(detail.defaultTab || detail.tab || (detail.isDocument ? "documents" : null));
        setDrawerInitialBooking(detail.booking || null);
        setDrawerOpen(true);
      }
    };

    window.addEventListener("nashmia_open_movement_drawer", handleOpenMovement);
    const cancelPreload = scheduleIdlePreload(
      "MovementLifecycleDrawer",
      loadMovementLifecycleDrawer,
      250,
    );
    return () => {
      window.removeEventListener("nashmia_open_movement_drawer", handleOpenMovement);
      cancelPreload();
    };
  }, []);

  return (
    <div
      className={cn(
        "relative w-full min-w-full max-w-full min-h-screen min-h-[100dvh] m-0 p-0 overflow-x-clip",
        bg,
      )}
    >
      <div className="env-light" aria-hidden />

      {/* Minimal White Rail + Slide-Over Navigation Drawer */}
      <AppSidebar open={navOpen} onOpenChange={setNavOpen} />

      <div className="w-full min-w-0 max-w-full lg:pl-[60px]">
        <main
          className={cn(
            "relative z-0 min-h-screen min-h-[100dvh] w-full min-w-0 max-w-full overflow-x-clip",
            mainClassName,
          )}
        >
          <div className={cn("mx-auto w-full min-w-0 max-w-full", maxWidth)}>
            <PageTransition>
              {typeof children === "function"
                ? children({ onOpenMobileMenu: () => setNavOpen(true) })
                : children}
            </PageTransition>
          </div>
        </main>
      </div>

      {/* Global In-Place Movement Drawer: opens seamlessly across all pages without navigation */}
      {drawerOpen && drawerRef && (
        <Suspense fallback={null}>
          <MovementLifecycleDrawer
            isOpen={drawerOpen}
            onClose={() => {
              setDrawerOpen(false);
              setDrawerRef(null);
              setDrawerTab(null);
              setDrawerInitialBooking(null);
            }}
            initialReference={drawerRef}
            bookingId={drawerBookingId}
            initialBooking={drawerInitialBooking}
            defaultTab={drawerTab ?? undefined}
            onMovementUpdated={() => {
              void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
              void queryClient.invalidateQueries({ queryKey: ["movements"] });
              void queryClient.invalidateQueries({ queryKey: ["booking-requests"] });
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
