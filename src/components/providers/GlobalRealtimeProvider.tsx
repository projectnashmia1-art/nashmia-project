import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSupabaseRealtime } from "@/hooks/use-supabase-realtime";
import { isSupabaseConfigured } from "@/lib/supabase";
import { queryKeys } from "@/services/data-fetching.service";

/**
 * Global Realtime Provider
 * Subscribes to all Supabase PostgreSQL tables over WebSocket channels,
 * ensuring any change (INSERT, UPDATE, DELETE) instantly syncs across all pages
 * without requiring the user to manually refresh their browser.
 */
export function GlobalRealtimeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isDeferredRealtimeReady, setIsDeferredRealtimeReady] = useState(false);

  useEffect(() => {
    // Enable secondary directories and auxiliary realtime after critical initial paint has completed
    const timer = setTimeout(() => {
      setIsDeferredRealtimeReady(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Helper to invalidate queries on change
  const handleRealtimeChange = useCallback(
    (tableName: string) => {
      console.info(
        `[Global Realtime] Postgres change on "${tableName}", invalidating query caches...`,
      );

      if (
        tableName === "bookings" ||
        tableName === "booking_containers" ||
        tableName === "booking_events"
      ) {
        void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
        void queryClient.invalidateQueries({ queryKey: ["dashboard-requests"] });
        void queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
        void queryClient.invalidateQueries({ queryKey: ["booking-requests"] });
      }

      if (tableName === "buyers") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.buyers() });
      }

      if (tableName === "suppliers") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.suppliers() });
      }

      if (tableName === "forwarders" || tableName === "rate_cards") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.forwarders() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.rateCards() });
      }

      if (tableName === "shipping_lines") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.shippingLines() });
      }

      if (tableName === "email_messages" || tableName === "email_threads") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.emails() });
      }

      if (
        tableName === "forwarder_requests" ||
        tableName === "quotations" ||
        tableName === "quotation_versions"
      ) {
        void queryClient.invalidateQueries({ queryKey: ["all-forwarder-requests"] });
        void queryClient.invalidateQueries({ queryKey: ["dashboard-requests"] });
        void queryClient.invalidateQueries({ queryKey: ["booking-requests"] });
        void queryClient.invalidateQueries({ queryKey: queryKeys.requests() });
      }

      if (tableName === "notifications") {
        void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      }
    },
    [queryClient],
  );

  const onBookingsChange = useCallback(
    () => handleRealtimeChange("bookings"),
    [handleRealtimeChange],
  );
  const onContainersChange = useCallback(
    () => handleRealtimeChange("booking_containers"),
    [handleRealtimeChange],
  );
  const onEventsChange = useCallback(
    () => handleRealtimeChange("booking_events"),
    [handleRealtimeChange],
  );
  const onBuyersChange = useCallback(() => handleRealtimeChange("buyers"), [handleRealtimeChange]);
  const onSuppliersChange = useCallback(
    () => handleRealtimeChange("suppliers"),
    [handleRealtimeChange],
  );
  const onForwardersChange = useCallback(
    () => handleRealtimeChange("forwarders"),
    [handleRealtimeChange],
  );
  const onShippingLinesChange = useCallback(
    () => handleRealtimeChange("shipping_lines"),
    [handleRealtimeChange],
  );
  const onRateCardsChange = useCallback(
    () => handleRealtimeChange("rate_cards"),
    [handleRealtimeChange],
  );
  const onEmailMessagesChange = useCallback(
    () => handleRealtimeChange("email_messages"),
    [handleRealtimeChange],
  );
  const onNotificationsChange = useCallback(
    () => handleRealtimeChange("notifications"),
    [handleRealtimeChange],
  );
  const onForwarderRequestsChange = useCallback(
    () => handleRealtimeChange("forwarder_requests"),
    [handleRealtimeChange],
  );
  const onQuotationsChange = useCallback(
    () => handleRealtimeChange("quotations"),
    [handleRealtimeChange],
  );

  // 1. Core Bookings & Containers Realtime (Active immediately)
  useSupabaseRealtime("bookings", onBookingsChange, isSupabaseConfigured);
  useSupabaseRealtime("booking_containers", onContainersChange, isSupabaseConfigured);
  useSupabaseRealtime("booking_events", onEventsChange, isSupabaseConfigured);

  // 2. Master Directories Realtime (Deferred by 1.2s to eliminate hydration CPU contention)
  useSupabaseRealtime("buyers", onBuyersChange, isSupabaseConfigured && isDeferredRealtimeReady);
  useSupabaseRealtime(
    "suppliers",
    onSuppliersChange,
    isSupabaseConfigured && isDeferredRealtimeReady,
  );
  useSupabaseRealtime(
    "forwarders",
    onForwardersChange,
    isSupabaseConfigured && isDeferredRealtimeReady,
  );
  useSupabaseRealtime(
    "shipping_lines",
    onShippingLinesChange,
    isSupabaseConfigured && isDeferredRealtimeReady,
  );
  useSupabaseRealtime(
    "rate_cards",
    onRateCardsChange,
    isSupabaseConfigured && isDeferredRealtimeReady,
  );

  // 3. Communications & Quotations Realtime
  useSupabaseRealtime("email_messages", onEmailMessagesChange, isSupabaseConfigured);
  useSupabaseRealtime("notifications", onNotificationsChange, isSupabaseConfigured);
  useSupabaseRealtime(
    "forwarder_requests",
    onForwarderRequestsChange,
    isSupabaseConfigured && isDeferredRealtimeReady,
  );
  useSupabaseRealtime(
    "quotations",
    onQuotationsChange,
    isSupabaseConfigured && isDeferredRealtimeReady,
  );

  // 4. Listen for cross-tab and in-window custom events with debounced targeted invalidation
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const handleWindowEvent = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
        void queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
        void queryClient.invalidateQueries({ queryKey: ["dashboard-requests"] });
        void queryClient.invalidateQueries({ queryKey: ["booking-requests"] });
        void queryClient.invalidateQueries({ queryKey: ["movements"] });
        void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      }, 300);
    };

    window.addEventListener("nashmia_bookings_updated", handleWindowEvent);
    window.addEventListener("nashmia_booking_confirmed", handleWindowEvent);
    window.addEventListener("nashmia_movement_cutoff_updated", handleWindowEvent);
    window.addEventListener("nashmia_notification_inserted", handleWindowEvent);
    window.addEventListener("supabase_realtime_bookings_change", handleWindowEvent);
    window.addEventListener("storage", handleWindowEvent);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      window.removeEventListener("nashmia_bookings_updated", handleWindowEvent);
      window.removeEventListener("nashmia_booking_confirmed", handleWindowEvent);
      window.removeEventListener("nashmia_movement_cutoff_updated", handleWindowEvent);
      window.removeEventListener("nashmia_notification_inserted", handleWindowEvent);
      window.removeEventListener("supabase_realtime_bookings_change", handleWindowEvent);
      window.removeEventListener("storage", handleWindowEvent);
    };
  }, [queryClient]);

  return <>{children}</>;
}
