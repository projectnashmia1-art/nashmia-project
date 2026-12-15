import {
  useState,
  useCallback,
  memo,
  useEffect,
  useMemo,
  createContext,
  useContext,
  useRef,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  BadgeCheck,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  Container,
  Copy,
  ExternalLink,
  FileText,
  Filter,
  Menu,
  MoreVertical,
  PackageCheck,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Ship,
  Timer,
  Trash2,
  Upload,
  Users,
  Warehouse,
  X,
  Edit3,
  type LucideIcon,
} from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { quickActions, type Movement } from "@/lib/nashmia-data";
import {
  getAllUpcomingCutOffs,
  normalizeMovementKey,
  type UpcomingCutoffItem,
} from "@/lib/movement-cutoff-service";
import { useAuth } from "@/lib/auth-context";
import {
  fetchDashboardMetricsFromSupabase,
  fetchBookingsFromSupabase,
  getLocalBookings,
  deduplicateBookings,
  deleteBookingFromSupabase,
  type FullBookingRecord,
  type DashboardMetrics,
} from "@/lib/supabase-services";
import { useSupabaseRealtime } from "@/hooks/use-supabase-realtime";
import {
  getLifecycleStageConfig,
  normalizeLifecycleStage,
  toDbMovementStatus,
  type LifecycleStage,
} from "@/lib/movement-lifecycle";
import { scheduleIdlePreload } from "@/lib/preload-popups";

const preloadExcelBookingUploadModal = () =>
  import("./movements/ExcelBookingUploadModal").then((m) => ({
    default: m.ExcelBookingUploadModal,
  }));
const preloadEditMovementModal = () =>
  import("./movements/EditMovementModal").then((m) => ({
    default: m.EditMovementModal,
  }));

const ExcelBookingUploadModal = lazy(preloadExcelBookingUploadModal);
const EditMovementModal = lazy(preloadEditMovementModal);
const InTransitContainer3DCard = lazy(() =>
  import("./dashboard/InTransitContainer3DCard").then((m) => ({
    default: m.InTransitContainer3DCard,
  })),
);
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PillPagination } from "./common/PillPagination";
import { DataLoadingErrorState } from "./common/DataLoadingErrorState";
import { useNotifications } from "@/lib/notifications-context";
import {
  KpiGridSkeleton,
  LifecycleSkeleton,
  RecentMovementsSkeleton,
  NeedsAttentionSkeleton,
  UpcomingCutoffsSkeleton,
} from "@/components/nashmia/skeletons/DashboardSkeletons";
import { NotificationsListSkeleton } from "@/components/nashmia/skeletons/NotificationSkeletons";
import { GlobalSearch } from "@/components/nashmia/search/GlobalSearch";
import { NotificationCenterTrigger } from "@/components/nashmia/NotificationCenterTrigger";

export const iconMap: Record<string, LucideIcon> = {
  Container,
  ClipboardList,
  BadgeCheck,
  Ship,
  Anchor,
  PackageCheck,
  Timer,
  AlertTriangle,
  FileText,
  Plus,
  Warehouse,
  Users,
  Receipt,
};

const DEFAULT_KPIS = [
  { label: "Total Containers", value: "0", trend: "0 active", icon: "Container" },
  { label: "Booking Requested", value: "0", trend: "0 pending", icon: "ClipboardList" },
  { label: "Booking Confirmed", value: "0", trend: "0 confirmed", icon: "BadgeCheck" },
  { label: "In Transit", value: "0", trend: "0 sailing", icon: "Ship" },
  { label: "Arrived", value: "0", trend: "0 arrived", icon: "Anchor" },
  { label: "Delivered", value: "0", trend: "0 completed", icon: "PackageCheck" },
];

export const DEFAULT_LIFECYCLE = [
  { stage: "Booking Requested", count: 0, state: "future" as const },
  { stage: "Booking Confirmed", count: 0, state: "future" as const },
  { stage: "Cargo Received at Warehouse", count: 0, state: "future" as const },
  { stage: "Stuffing & Sealing", count: 0, state: "future" as const },
  { stage: "Customs Cleared", count: 0, state: "future" as const },
  { stage: "Container Shipped from Warehouse", count: 0, state: "future" as const },
  { stage: "In Transit", count: 0, state: "future" as const },
  { stage: "Delivered", count: 0, state: "future" as const },
];

interface KpiStyleConfig {
  accentColor: string;
  iconBg: string;
  iconColor: string;
  iconBorder: string;
  topBarGradient: string;
  subtext: string;
}

const kpiStyleMap: Record<string, KpiStyleConfig> = {
  Container: {
    accentColor: "#0F172A",
    iconBg: "bg-slate-100 dark:bg-white/10",
    iconColor: "text-slate-900 dark:text-zinc-100",
    iconBorder: "border-slate-200 dark:border-white/15",
    topBarGradient: "from-slate-900 to-slate-950 dark:from-zinc-200 dark:to-white",
    subtext: "Fleet active in network",
  },
  ClipboardList: {
    accentColor: "#D97706",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    iconBorder: "border-amber-200/80",
    topBarGradient: "from-amber-400 to-amber-500",
    subtext: "Awaiting confirmation",
  },
  BadgeCheck: {
    accentColor: "#059669",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    iconBorder: "border-emerald-200/80",
    topBarGradient: "from-emerald-400 to-emerald-600",
    subtext: "Confirmed for loading",
  },
  Ship: {
    accentColor: "#0284C7",
    iconBg: "bg-sky-50",
    iconColor: "text-sky-600",
    iconBorder: "border-sky-200/80",
    topBarGradient: "from-sky-400 to-sky-600",
    subtext: "At sea / in transit",
  },
  Anchor: {
    accentColor: "#4F46E5",
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    iconBorder: "border-indigo-200/80",
    topBarGradient: "from-indigo-400 to-indigo-600",
    subtext: "Discharged at port",
  },
  PackageCheck: {
    accentColor: "#7C3AED",
    iconBg: "bg-purple-50",
    iconColor: "text-purple-600",
    iconBorder: "border-purple-200/80",
    topBarGradient: "from-purple-400 to-purple-600",
    subtext: "Completed & delivered",
  },
};

export const DEFAULT_ATTENTION = [
  {
    icon: "ClipboardList",
    label: "Bookings awaiting forwarder quotes",
    count: 0,
    to: "/requests",
  },
  {
    icon: "AlertTriangle",
    label: "Containers at sea needing tracking",
    count: 0,
    to: "/requests",
  },
  {
    icon: "FileText",
    label: "Commercial clearance & stuffing items",
    count: 0,
    to: "/requests",
  },
];

function deriveLiveDashboardMetrics(
  bookings: FullBookingRecord[],
  serverMetrics?: DashboardMetrics,
): DashboardMetrics {
  if (!bookings || bookings.length === 0) {
    return (
      serverMetrics || {
        totalContainers: 0,
        bookingRequests: 0,
        bookingConfirmed: 0,
        inTransit: 0,
        arrived: 0,
        delivered: 0,
        kpis: DEFAULT_KPIS,
        lifecycle: DEFAULT_LIFECYCLE,
        attention: DEFAULT_ATTENTION,
        cutoffs: [],
      }
    );
  }

  // De-duplicate bookings by unique booking ID / reference to prevent multi-forwarder duplicates
  const uniqueBookings = deduplicateBookings(bookings);

  let totalContainers = 0;
  let bookingRequests = 0;
  let bookingConfirmed = 0;
  let inTransit = 0;
  let arrived = 0;
  let delivered = 0;

  const stageCounts: Record<string, number> = {
    "Booking Requested": 0,
    "Booking Confirmed": 0,
    "Cargo Received at Warehouse": 0,
    "Stuffing & Sealing": 0,
    "Customs Cleared": 0,
    "Container Shipped from Warehouse": 0,
    "In Transit": 0,
    Arrived: 0,
    Delivered: 0,
  };

  for (const b of uniqueBookings) {
    const cnt = Math.max(1, Number(b.container_count) || 1);
    totalContainers += cnt;

    // Use authoritative normalization
    const stage: LifecycleStage = normalizeLifecycleStage(
      b.status,
      b.confirmation_status,
      b.id || b.movement_number || b.booking_reference,
      b.movement_status,
    );

    // Map to lifecycle stage
    if (stageCounts[stage] !== undefined) {
      stageCounts[stage] += 1;
    } else {
      stageCounts["Booking Requested"] += 1;
    }

    // Map to KPI cards (Count of Unique Main Bookings)
    switch (stage) {
      case "Booking Requested":
      case "Draft":
        bookingRequests += 1;
        break;
      case "Booking Confirmed":
      case "Cargo Received at Warehouse":
      case "Stuffing & Sealing":
      case "Customs Cleared":
      case "Container Shipped from Warehouse":
        bookingConfirmed += 1;
        break;
      case "In Transit":
        inTransit += 1;
        break;
      case "Arrived":
        arrived += 1;
        break;
      case "Delivered":
        delivered += 1;
        break;
      default:
        bookingRequests += 1;
        break;
    }
  }

  const kpis = [
    {
      label: "Total Containers",
      value: String(totalContainers),
      trend: `${totalContainers} in network`,
      icon: "Container",
    },
    {
      label: "Booking Requested",
      value: String(bookingRequests),
      trend: `${bookingRequests} pending`,
      icon: "ClipboardList",
    },
    {
      label: "Booking Confirmed",
      value: String(bookingConfirmed),
      trend: `${bookingConfirmed} confirmed`,
      icon: "BadgeCheck",
    },
    {
      label: "In Transit",
      value: String(inTransit),
      trend: `${inTransit} sailing`,
      icon: "Ship",
    },
    {
      label: "Arrived",
      value: String(arrived),
      trend: `${arrived} at port`,
      icon: "Anchor",
    },
    {
      label: "Delivered",
      value: String(delivered),
      trend: `${delivered} completed`,
      icon: "PackageCheck",
    },
  ];

  const requestedCount = (stageCounts["Booking Requested"] || 0) + (stageCounts["Draft"] || 0);

  const lifecycle = [
    {
      stage: "Booking Requested",
      count: requestedCount,
      state: (requestedCount > 0 ? "active" : "future") as "active" | "future" | "complete",
    },
    {
      stage: "Booking Confirmed",
      count: stageCounts["Booking Confirmed"] || 0,
      state: (stageCounts["Booking Confirmed"] > 0 ? "active" : "future") as
        "active" | "future" | "complete",
    },
    {
      stage: "Cargo Received at Warehouse",
      count: stageCounts["Cargo Received at Warehouse"] || 0,
      state: (stageCounts["Cargo Received at Warehouse"] > 0 ? "active" : "future") as
        "active" | "future" | "complete",
    },
    {
      stage: "Stuffing & Sealing",
      count: stageCounts["Stuffing & Sealing"] || 0,
      state: (stageCounts["Stuffing & Sealing"] > 0 ? "active" : "future") as
        "active" | "future" | "complete",
    },
    {
      stage: "Customs Cleared",
      count: stageCounts["Customs Cleared"] || 0,
      state: (stageCounts["Customs Cleared"] > 0 ? "active" : "future") as
        "active" | "future" | "complete",
    },
    {
      stage: "Container Shipped from Warehouse",
      count: stageCounts["Container Shipped from Warehouse"] || 0,
      state: (stageCounts["Container Shipped from Warehouse"] > 0 ? "active" : "future") as
        "active" | "future" | "complete",
    },
    {
      stage: "In Transit",
      count: (stageCounts["In Transit"] || 0) + (stageCounts["Arrived"] || 0),
      state: ((stageCounts["In Transit"] || 0) + (stageCounts["Arrived"] || 0) > 0
        ? "active"
        : "future") as "active" | "future" | "complete",
    },
    {
      stage: "Delivered",
      count: stageCounts["Delivered"] || 0,
      state: (stageCounts["Delivered"] > 0 ? "complete" : "future") as
        "active" | "future" | "complete",
    },
  ];

  const attentionList = [
    {
      icon: "ClipboardList",
      label: "Bookings awaiting forwarder quotes",
      count: bookingRequests,
      to: "/requests",
    },
    {
      icon: "AlertTriangle",
      label: "Containers at sea needing tracking",
      count: inTransit,
      to: "/requests",
    },
    {
      icon: "FileText",
      label: "Commercial clearance & stuffing items",
      count: (stageCounts["Customs Cleared"] || 0) + (stageCounts["Stuffing & Sealing"] || 0),
      to: "/requests",
    },
  ];

  return {
    totalContainers,
    bookingRequests,
    bookingConfirmed,
    inTransit,
    arrived,
    delivered,
    kpis,
    lifecycle,
    attention: attentionList,
    cutoffs:
      getAllUpcomingCutOffs(uniqueBookings).length > 0
        ? getAllUpcomingCutOffs(uniqueBookings)
        : serverMetrics?.cutoffs || [],
  };
}

interface DashboardDataContextValue {
  metrics: DashboardMetrics;
  bookings: FullBookingRecord[];
  isLoading: boolean;
  isError?: boolean;
  error?: unknown;
  isFetching?: boolean;
  refetch: () => void;
}

const DashboardDataContext = createContext<DashboardDataContextValue | null>(null);

/**
 * Unified Dashboard Provider that manages single-roundtrip queries and instant Realtime synchronization.
 * Prevents multiple components from opening redundant subscriptions or running duplicate queries.
 */
export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const { userId, organizationId, isConfigured } = useAuth();
  const queryClient = useQueryClient();

  const bookingsQuery = useQuery({
    queryKey: ["dashboard-bookings", organizationId || "global"],
    queryFn: () => fetchBookingsFromSupabase(userId, { organizationId }),
    initialData: () => {
      const local = getLocalBookings();
      return local.length > 0 ? local : undefined;
    },
    enabled: true,
    staleTime: 1000 * 60 * 5, // 5m cache freshness ensures instant UI rendering on navigation
    gcTime: 1000 * 60 * 60,
  });

  const {
    data: bookingsData,
    isLoading: bookingsIsLoading,
    isError: bookingsIsError,
    error: bookingsError,
    isFetching: bookingsIsFetching,
    refetch: bookingsRefetch,
  } = bookingsQuery;

  // Single multiplexed Realtime subscription: GlobalRealtimeHub handles all tables across one socket
  useSupabaseRealtime("bookings", undefined, isConfigured, { organizationId });

  useEffect(() => {
    const handleImmediateUpdate = (e?: Event) => {
      // Immediately trigger fresh refetch from DB / local cache
      void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
      void queryClient.invalidateQueries({ queryKey: ["booking-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["movements"] });
      void bookingsRefetch();

      if (e && "detail" in e) {
        const detail = (e as CustomEvent).detail;
        if (detail) {
          const targetId = (
            detail.bookingId ||
            detail.id ||
            detail.movementNumber ||
            detail.movementIdentifier ||
            detail.movementKey ||
            detail.bookingReference ||
            detail.reference ||
            ""
          )
            .trim()
            .toLowerCase();

          // Prepend new booking if attached
          if (detail.booking && typeof detail.booking === "object") {
            const rawBooking = detail.booking as FullBookingRecord;
            queryClient.setQueriesData<FullBookingRecord[]>(
              { queryKey: ["dashboard-bookings"] },
              (old) => {
                if (!old) return [rawBooking];
                const exists = old.some(
                  (b) =>
                    (rawBooking.id && b.id === rawBooking.id) ||
                    (rawBooking.movement_number &&
                      b.movement_number === rawBooking.movement_number) ||
                    (rawBooking.booking_reference &&
                      b.booking_reference === rawBooking.booking_reference),
                );
                if (exists) {
                  return old.map((b) =>
                    (rawBooking.id && b.id === rawBooking.id) ||
                    (rawBooking.movement_number &&
                      b.movement_number === rawBooking.movement_number) ||
                    (rawBooking.booking_reference &&
                      b.booking_reference === rawBooking.booking_reference)
                      ? {
                          ...b,
                          ...rawBooking,
                          buyer: rawBooking.buyer || b.buyer,
                          supplier: rawBooking.supplier || b.supplier,
                          forwarder: rawBooking.forwarder || b.forwarder,
                          buyer_name:
                            rawBooking.buyer_name ||
                            b.buyer_name ||
                            (rawBooking.buyer as { name?: string })?.name ||
                            (b.buyer as { name?: string })?.name,
                          supplier_name:
                            rawBooking.supplier_name ||
                            b.supplier_name ||
                            (rawBooking.supplier as { name?: string })?.name ||
                            (b.supplier as { name?: string })?.name,
                        }
                      : b,
                  );
                }
                return [rawBooking, ...old];
              },
            );
          }

          if (targetId) {
            queryClient.setQueriesData<FullBookingRecord[]>(
              { queryKey: ["dashboard-bookings"] },
              (old) => {
                if (!old) return old;
                return old.map((b) => {
                  const bId = (b.id || "").trim().toLowerCase();
                  const bMov = (b.movement_number || "").trim().toLowerCase();
                  const bRef = (b.booking_reference || "").trim().toLowerCase();
                  const isMatch =
                    bId === targetId ||
                    bMov === targetId ||
                    bRef === targetId ||
                    (targetId && normalizeMovementKey(bMov) === normalizeMovementKey(targetId)) ||
                    (targetId && normalizeMovementKey(bRef) === normalizeMovementKey(targetId));

                  if (isMatch) {
                    const isConfirmed =
                      detail.isConfirmed ||
                      detail.confirmationStatus === "CONFIRMED" ||
                      (typeof detail.status === "string" && detail.status.includes("Confirm"));

                    const existingConf = (b.confirmation_details as Record<string, unknown>) || {};
                    const newMovementStatus =
                      detail.movement_status ||
                      detail.movementStatus ||
                      (detail.status ? toDbMovementStatus(detail.status) : undefined) ||
                      b.movement_status;

                    const resolvedFwdName =
                      detail.forwarderName ||
                      detail.forwarder_name ||
                      detail.confirmed_forwarder_name ||
                      (existingConf.confirmed_forwarder_name as string) ||
                      (b.forwarder as { name?: string })?.name ||
                      (b as { forwarder_name?: string }).forwarder_name;

                    return {
                      ...b,
                      status: detail.status || b.status,
                      movement_status: newMovementStatus,
                      confirmation_status:
                        detail.confirmationStatus ||
                        (isConfirmed ? "CONFIRMED" : b.confirmation_status),
                      confirmed_at:
                        detail.confirmedAt ||
                        b.confirmed_at ||
                        (isConfirmed ? new Date().toISOString() : undefined),
                      confirmed_by: detail.confirmedBy || b.confirmed_by,
                      forwarder_name: resolvedFwdName || b.forwarder_name,
                      forwarder_id: detail.forwarderId || b.forwarder_id,
                      forwarder: resolvedFwdName
                        ? { name: resolvedFwdName, company_name: resolvedFwdName }
                        : b.forwarder,
                      vessel_name: detail.vesselName || b.vessel_name,
                      voyage_number: detail.voyageNumber || b.voyage_number,
                      cut_off_dates: detail.cutOffs || b.cut_off_dates,
                      cut_off_deadlines: detail.deadlines || b.cut_off_deadlines,
                      confirmation_details: {
                        ...existingConf,
                        confirmed_forwarder_name:
                          resolvedFwdName || (existingConf.confirmed_forwarder_name as string),
                        confirmed_forwarder_id:
                          detail.forwarderId || (existingConf.confirmed_forwarder_id as string),
                        confirmed_forwarder_email:
                          detail.forwarderEmail ||
                          (existingConf.confirmed_forwarder_email as string),
                        current_stage: detail.status || existingConf.current_stage,
                        lifecycle_stage: detail.status || existingConf.lifecycle_stage,
                        movement_status: newMovementStatus,
                        cut_off_dates: detail.cutOffs || existingConf.cut_off_dates,
                        cut_off_deadlines: detail.deadlines || existingConf.cut_off_deadlines,
                      },
                    } as FullBookingRecord;
                  }
                  return b;
                });
              },
            );
            void queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
          }
        }
      }
    };

    window.addEventListener("nashmia_booking_created", handleImmediateUpdate);
    window.addEventListener("nashmia_movement_created", handleImmediateUpdate);
    window.addEventListener("nashmia_booking_confirmed", handleImmediateUpdate);
    window.addEventListener("nashmia_movement_confirmed", handleImmediateUpdate);
    window.addEventListener("nashmia_booking_awarded", handleImmediateUpdate);
    window.addEventListener("nashmia_booking_status_updated", handleImmediateUpdate);
    window.addEventListener("nashmia_movement_status_updated", handleImmediateUpdate);
    window.addEventListener("nashmia_movement_cutoff_updated", handleImmediateUpdate);
    window.addEventListener("nashmia:cut-off-saved", handleImmediateUpdate);
    window.addEventListener("nashmia:document-saved", handleImmediateUpdate);
    window.addEventListener("nashmia_movement_updated", handleImmediateUpdate);
    window.addEventListener("nashmia:attachment-saved", handleImmediateUpdate);
    window.addEventListener("supabase_realtime_bookings_change", handleImmediateUpdate);
    window.addEventListener("nashmia_bookings_updated", handleImmediateUpdate);
    window.addEventListener("nashmia_multi_forwarder_updated", handleImmediateUpdate);
    window.addEventListener("nashmia_forwarder_offer_received", handleImmediateUpdate);
    window.addEventListener("nashmia:email-sent", handleImmediateUpdate);
    window.addEventListener("storage", handleImmediateUpdate);

    return () => {
      window.removeEventListener("nashmia_booking_created", handleImmediateUpdate);
      window.removeEventListener("nashmia_movement_created", handleImmediateUpdate);
      window.removeEventListener("nashmia_booking_confirmed", handleImmediateUpdate);
      window.removeEventListener("nashmia_movement_confirmed", handleImmediateUpdate);
      window.removeEventListener("nashmia_booking_awarded", handleImmediateUpdate);
      window.removeEventListener("nashmia_booking_status_updated", handleImmediateUpdate);
      window.removeEventListener("nashmia_movement_status_updated", handleImmediateUpdate);
      window.removeEventListener("nashmia_movement_updated", handleImmediateUpdate);
      window.removeEventListener("nashmia_movement_cutoff_updated", handleImmediateUpdate);
      window.removeEventListener("nashmia:cut-off-saved", handleImmediateUpdate);
      window.removeEventListener("nashmia:document-saved", handleImmediateUpdate);
      window.removeEventListener("nashmia:attachment-saved", handleImmediateUpdate);
      window.removeEventListener("supabase_realtime_bookings_change", handleImmediateUpdate);
      window.removeEventListener("nashmia_bookings_updated", handleImmediateUpdate);
      window.removeEventListener("nashmia_multi_forwarder_updated", handleImmediateUpdate);
      window.removeEventListener("nashmia_forwarder_offer_received", handleImmediateUpdate);
      window.removeEventListener("nashmia:email-sent", handleImmediateUpdate);
      window.removeEventListener("storage", handleImmediateUpdate);
    };
  }, [queryClient, userId, bookingsRefetch]);

  const liveMetrics = useMemo(() => {
    return deriveLiveDashboardMetrics(bookingsQuery.data || []);
  }, [bookingsQuery.data]);

  const contextValue = useMemo<DashboardDataContextValue>(
    () => ({
      metrics: liveMetrics,
      bookings: bookingsData || [],
      isLoading: bookingsIsLoading,
      isError: bookingsIsError,
      error: bookingsError,
      isFetching: bookingsIsFetching,
      refetch: () => void bookingsRefetch(),
    }),
    [
      liveMetrics,
      bookingsData,
      bookingsIsLoading,
      bookingsIsError,
      bookingsError,
      bookingsIsFetching,
      bookingsRefetch,
    ],
  );

  return (
    <DashboardDataContext.Provider value={contextValue}>{children}</DashboardDataContext.Provider>
  );
}

/**
 * Accesses unified dashboard data and realtime metrics efficiently.
 */
export function useDashboardData(): DashboardDataContextValue {
  const context = useContext(DashboardDataContext);
  const { userId, organizationId } = useAuth();

  // Fallback if rendered outside DashboardDataProvider
  const fallbackQuery = useQuery({
    queryKey: ["dashboard-bookings", organizationId || "global"],
    queryFn: () => fetchBookingsFromSupabase(userId, { organizationId }),
    enabled: !context,
    staleTime: 1000 * 30,
  });

  const fallbackMetrics = useMemo(() => {
    if (context) return context.metrics;
    return deriveLiveDashboardMetrics(fallbackQuery.data || []);
  }, [context, fallbackQuery.data]);

  if (context) {
    return context;
  }

  return {
    metrics: fallbackMetrics,
    bookings: fallbackQuery.data || [],
    isLoading: fallbackQuery.isLoading,
    isError: fallbackQuery.isError,
    error: fallbackQuery.error,
    isFetching: fallbackQuery.isFetching,
    refetch: () => {
      void fallbackQuery.refetch();
    },
  };
}

export const TopHeader = memo(function TopHeader({
  onOpenMobileMenu,
}: {
  onOpenMobileMenu?: () => void;
}) {
  const { profile, user } = useAuth();
  const { unreadCount, isMounted } = useNotifications();
  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Operations";

  return (
    <header className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Toggle navigation menu"
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-800 dark:text-zinc-200 shadow-2xs transition-all hover:bg-slate-50 dark:hover:bg-white/[0.06] lg:hidden"
          >
            <Menu className="size-5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-zinc-100 sm:text-[26px] lg:text-[30px] truncate">
            Good morning, {displayName}
          </h1>
          <p className="mt-0.5 sm:mt-1 text-[13px] sm:text-[14px] text-slate-500 dark:text-zinc-400">
            Here&apos;s what&apos;s happening across your container operations.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <GlobalSearch variant="dashboard" />

        <NotificationCenterTrigger
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 shadow-2xs transition-all duration-150 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
          iconClassName="size-[18px]"
        />

        <Link
          to="/new-booking"
          className="flex h-11 items-center gap-2 rounded-xl bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-4 text-[13.5px] font-semibold text-white dark:text-slate-950 shadow-[0_4px_14px_rgba(15,23,42,0.3)] dark:shadow-none transition-all duration-150"
        >
          <Plus className="size-4" />
          New Booking
        </Link>
      </div>
    </header>
  );
});

export const PageTitle = memo(function PageTitle() {
  const formattedToday = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-zinc-100 sm:text-[24px]">
          Container Operations
        </h2>
        <p className="mt-1 text-[14px] text-slate-500 dark:text-zinc-400">
          Monitor every movement from booking request to final delivery.
        </p>
      </div>
      <button
        type="button"
        className="flex h-10 w-fit items-center gap-2.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] px-3.5 text-[13px] font-semibold text-slate-800 dark:text-zinc-200 shadow-2xs transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06]"
      >
        <Calendar className="size-4 text-slate-900 dark:text-zinc-200" />
        {formattedToday}
        <ChevronDown className="size-3.5 text-slate-400 dark:text-zinc-500" />
      </button>
    </section>
  );
});

function formatKpiTitle(label: string): [string, string] {
  const clean = label.trim();
  if (clean === "Total Containers") return ["Total", "Containers"];
  if (clean === "Booking Requested" || clean === "Booking Requests") return ["Booking", "Requests"];
  if (clean === "Booking Confirmed") return ["Booking", "Confirmed"];
  if (clean === "In Transit") return ["In", "Transit"];
  if (clean === "Arrived") return ["Arrived", "At Port"];
  if (clean === "Delivered") return ["Cargo", "Delivered"];

  const words = clean.split(/\s+/);
  if (words.length <= 1) return [words[0] || "", ""];
  return [words[0], words.slice(1).join(" ")];
}

function renderKpiSparkline(iconName: string, index: number) {
  // 5-bar vertical equalizer (like in Active Accounts)
  if (iconName === "ClipboardList" || index === 1) {
    return (
      <div className="flex items-end gap-1 sm:gap-1.5 h-5 sm:h-6 pb-0.5 shrink-0 origin-bottom-right scale-85 sm:scale-100">
        <span className="w-1.5 h-2 rounded-full bg-slate-900/90 dark:bg-zinc-200/90" />
        <span className="w-1.5 h-3.5 rounded-full bg-slate-900/90 dark:bg-zinc-200/90" />
        <span className="w-1.5 h-6 rounded-full bg-slate-900 dark:bg-white" />
        <span className="w-1.5 h-5 rounded-full bg-slate-900 dark:bg-white" />
        <span className="w-1.5 h-2.5 rounded-full bg-slate-900/80 dark:bg-zinc-300/80" />
      </div>
    );
  }

  // 3x5 dot matrix pattern (like in Global Corridors / Connected Lines)
  if (iconName === "BadgeCheck" || index === 2) {
    return (
      <div className="grid grid-rows-3 grid-flow-col gap-x-1 sm:gap-x-1.5 gap-y-1 pb-1 shrink-0 origin-bottom-right scale-85 sm:scale-100">
        <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
        <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
        <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />

        <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />
        <span className="size-1 rounded-full bg-slate-400 dark:bg-zinc-500" />
        <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />

        <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
        <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
        <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />

        <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />
        <span className="size-1 rounded-full bg-slate-400 dark:bg-zinc-500" />
        <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />

        <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
        <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
        <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
      </div>
    );
  }

  // Stepped equalizer for Arrived
  if (iconName === "Anchor" || index === 4) {
    return (
      <div className="flex items-end gap-1 sm:gap-1.5 h-5 sm:h-6 pb-0.5 shrink-0 origin-bottom-right scale-85 sm:scale-100">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-zinc-600" />
        <span className="w-1.5 h-3.5 rounded-full bg-slate-600 dark:bg-zinc-400" />
        <span className="w-1.5 h-5 rounded-full bg-slate-800 dark:bg-zinc-200" />
        <span className="w-1.5 h-6 rounded-full bg-slate-900 dark:bg-white" />
        <span className="w-1.5 h-3 rounded-full bg-slate-700 dark:bg-zinc-300" />
      </div>
    );
  }

  // Arch pulse with node dot for Delivered
  if (iconName === "PackageCheck" || index === 5) {
    return (
      <div className="pb-1 shrink-0 origin-bottom-right scale-75 sm:scale-100">
        <svg className="w-16 h-5 overflow-visible" viewBox="0 0 64 22" fill="none">
          <path
            d="M 2 17 C 14 17 20 5 32 5 C 44 5 50 17 62 17"
            className="stroke-[#0f172a] dark:stroke-zinc-200"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="32" cy="5" r="2.5" className="fill-[#0f172a] dark:fill-white" />
        </svg>
      </div>
    );
  }

  // Default: Rhythmic bracket step arch sparkline
  return (
    <div className="pb-1 sm:pb-1.5 shrink-0 origin-bottom-right scale-75 sm:scale-100">
      <svg className="w-16 h-4 overflow-visible" viewBox="0 0 64 16" fill="none">
        <path
          d="M 2 13 C 4 13 5 6 8 6 C 11 6 12 13 14 13 H 18 C 20 13 21 6 24 6 C 27 6 28 13 30 13 H 34 C 36 13 37 6 40 6 C 43 6 44 13 46 13 H 50 C 52 13 53 6 56 6 C 59 6 60 13 62 13"
          className="stroke-[#0f172a] dark:stroke-zinc-200"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export const KpiGrid = memo(function KpiGrid() {
  const { metrics, isLoading } = useDashboardData();
  const safeKpiList = metrics?.kpis && metrics.kpis.length > 0 ? metrics.kpis : DEFAULT_KPIS;

  if (isLoading && (!metrics || !metrics.kpis || metrics.kpis.length === 0)) {
    return <KpiGridSkeleton />;
  }

  return (
    <div className="relative w-full min-w-0 max-w-full">
      {/* Subtle neutral ambient glow behind the KPI cards */}
      <div className="pointer-events-none absolute -top-8 inset-x-0 mx-auto h-72 w-full max-w-full sm:max-w-5xl bg-gradient-to-r from-slate-200/45 via-slate-100/30 to-slate-200/40 dark:from-white/[0.03] dark:via-transparent dark:to-white/[0.03] blur-3xl opacity-65 -z-10" />

      <section className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3 sm:gap-4.5">
        {safeKpiList.map((kpi, idx) => {
          const Icon = iconMap[kpi.icon] ?? Container;
          const [line1, line2] = formatKpiTitle(kpi.label);
          const isFeaturedDark =
            kpi.icon === "Ship" ||
            kpi.label.toLowerCase().includes("transit") ||
            (safeKpiList.length >= 4 && idx === 3);

          if (isFeaturedDark) {
            return (
              <Suspense
                key={kpi.label}
                fallback={
                  <article className="relative overflow-hidden rounded-md bg-gradient-to-br from-[#181b23] via-[#0e1015] to-[#08090c] p-4 sm:p-5.5 border border-slate-700/70 shadow-[0_14px_28px_-8px_rgba(0,0,0,0.45)] flex flex-col justify-between min-h-[116px] sm:min-h-[155px]">
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                      <div className="size-7 sm:size-10 rounded-full border border-white/15 bg-white/[0.08] flex items-center justify-center text-slate-100 shrink-0">
                        <Icon className="size-3.5 sm:size-4.5 stroke-[1.9] text-slate-100" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] sm:text-[14px] font-medium leading-[1.18] text-slate-200 truncate">
                          {line1}
                        </span>
                        <span className="text-[11px] sm:text-[14px] font-medium leading-[1.18] text-slate-200 truncate">
                          {line2}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 sm:mt-3 flex items-baseline min-w-0">
                      <span className="text-[22px] sm:text-[31px] font-bold text-white tracking-tight leading-none tabular-nums">
                        {kpi.value}
                      </span>
                      <span className="text-[11px] sm:text-[13px] font-normal text-slate-300/85 ml-1">
                        cgo
                      </span>
                    </div>
                  </article>
                }
              >
                <InTransitContainer3DCard
                  label={kpi.label}
                  line1={line1}
                  line2={line2}
                  value={kpi.value}
                  Icon={Icon}
                />
              </Suspense>
            );
          }

          return (
            <article
              key={kpi.label}
              className="group relative overflow-hidden rounded-[20px] sm:rounded-[26px] bg-white dark:bg-[#111318] p-3.5 sm:p-5.5 border border-slate-100/90 dark:border-white/10 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.06),0_2px_6px_-1px_rgba(0,0,0,0.02)] dark:shadow-none transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_38px_-8px_rgba(0,0,0,0.09)] dark:hover:border-white/20 flex flex-col justify-between min-h-[116px] sm:min-h-[155px]"
            >
              {/* Top: Icon circle + Two-line title */}
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div className="size-8 sm:size-12 rounded-full border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shadow-2xs shrink-0">
                  <Icon className="size-4 sm:size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[12px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                    {line1}
                  </span>
                  <span className="text-[12px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                    {line2}
                  </span>
                </div>
              </div>

              {/* Bottom: Big metric + sparkline */}
              <div className="mt-3 sm:mt-4 flex items-end justify-between gap-1">
                <span className="text-[22px] sm:text-[32px] font-bold text-slate-900 dark:text-white tracking-tight leading-none tabular-nums">
                  {kpi.value}
                </span>
                {renderKpiSparkline(kpi.icon, idx)}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
});

export const Lifecycle = memo(function Lifecycle() {
  const { metrics, isLoading } = useDashboardData();
  const safeLifecycleList =
    metrics?.lifecycle && metrics.lifecycle.length > 0 ? metrics.lifecycle : DEFAULT_LIFECYCLE;
  const max = Math.max(...safeLifecycleList.map((s) => s.count), 1);
  const totalContainersInPipeline = safeLifecycleList.reduce(
    (acc, curr) => acc + (curr.count || 0),
    0,
  );

  if (isLoading && (!metrics || !metrics.lifecycle || metrics.lifecycle.length === 0)) {
    return <LifecycleSkeleton />;
  }

  return (
    <section className="relative overflow-hidden rounded-[24px] sm:rounded-[26px] border border-slate-100/90 dark:border-white/10 bg-white dark:bg-[#111318] p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.06),0_2px_6px_-1px_rgba(0,0,0,0.02)] dark:shadow-none transition-all duration-300">
      {/* Subtle neutral ambient background glow */}
      <div className="pointer-events-none absolute -top-16 -right-12 h-60 w-80 bg-gradient-to-br from-slate-200/35 via-slate-100/20 to-transparent dark:from-white/[0.04] dark:via-transparent blur-3xl opacity-50 -z-10" />

      {/* Header with icon, title, count pill and status legend pills */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100/90 dark:border-white/10 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="size-11 sm:size-12 rounded-full border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shadow-2xs shrink-0">
            <Container className="size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-[18px] sm:text-[20px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight leading-snug">
                Container Lifecycle
              </h3>
              <span className="hidden sm:inline-flex items-center rounded-full bg-slate-100/90 dark:bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-zinc-300 border border-slate-200/60 dark:border-white/10 font-mono">
                {totalContainersInPipeline} in pipeline
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-slate-500 dark:text-zinc-400 font-normal">
              Real-time stage distribution across freight & cargo milestones.
            </p>
          </div>
        </div>

        {/* Status Legends in clean frosted pills */}
        <div className="flex items-center gap-2 sm:gap-2.5 text-[11.5px] font-medium">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50/80 dark:bg-emerald-500/15 px-2.5 py-1 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-500/30 shadow-2xs">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 dark:bg-white/[0.08] px-2.5 py-1 text-slate-900 dark:text-zinc-100 border border-slate-900/20 dark:border-white/15 shadow-2xs">
            <span className="size-1.5 rounded-full bg-slate-950 dark:bg-white animate-pulse" />
            Active Gate
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1 text-slate-500 dark:text-zinc-400 border border-slate-200/60 dark:border-white/10 shadow-2xs">
            <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600" />
            Upcoming
          </span>
        </div>
      </div>

      {/* Connected Stage Cards Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
        {safeLifecycleList.map((s, i) => {
          const percent = Math.min(100, Math.round((s.count / max) * 100));
          const isActive = s.state === "active";
          const isComplete = s.state === "complete";

          return (
            <div
              key={s.stage}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-[20px] p-3 sm:p-3.5 text-center transition-all duration-300 hover:-translate-y-1",
                isActive &&
                  "border border-slate-900/35 dark:border-white/25 bg-gradient-to-b from-slate-100/90 via-slate-50/70 to-white dark:from-white/[0.08] dark:via-white/[0.04] dark:to-[#161922] shadow-[0_8px_22px_-6px_rgba(15,23,42,0.22)] dark:shadow-none ring-1 ring-slate-900/20 dark:ring-white/15",
                isComplete &&
                  "border border-emerald-100/90 dark:border-emerald-500/25 bg-gradient-to-b from-emerald-50/40 via-emerald-50/15 to-white dark:from-emerald-500/10 dark:via-emerald-500/[0.04] dark:to-[#161922] shadow-[0_4px_16px_-4px_rgba(16,185,129,0.08)] dark:shadow-none hover:border-emerald-200 dark:hover:border-emerald-500/40",
                !isActive &&
                  !isComplete &&
                  "border border-slate-100 dark:border-white/10 bg-slate-50/40 dark:bg-[#161922]/70 shadow-2xs hover:border-slate-200 dark:hover:border-white/20 hover:bg-white dark:hover:bg-[#161922]",
              )}
            >
              {/* Step badge pill */}
              <div className="flex items-center justify-center">
                <span
                  className={cn(
                    "flex size-7.5 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-200",
                    isActive &&
                      "bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-[0_0_12px_rgba(15,23,42,0.5)] dark:shadow-none ring-4 ring-slate-900/10 dark:ring-white/10",
                    isComplete &&
                      "bg-emerald-500 text-white shadow-[0_0_8px_rgba(16,185,129,0.35)]",
                    !isActive &&
                      !isComplete &&
                      "border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111318] text-slate-400 dark:text-zinc-500",
                  )}
                >
                  {isComplete ? <Check className="size-3 stroke-[3]" /> : i + 1}
                </span>
              </div>

              {/* Stage Title */}
              <p className="mt-2.5 text-[11.5px] font-semibold leading-tight tracking-tight text-slate-800 dark:text-zinc-200 min-h-[28px] flex items-center justify-center">
                {s.stage}
              </p>

              {/* Big Metric Value */}
              <p className="font-mono mt-1.5 text-[22px] sm:text-[24px] font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                {s.count}
              </p>

              {/* Mini Progress capsule indicator */}
              <div className="mt-2.5 w-full">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100/90 dark:bg-white/[0.08]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      isActive
                        ? "bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-300"
                        : isComplete
                          ? "bg-emerald-500"
                          : "bg-slate-300/70 dark:bg-zinc-600/70",
                    )}
                    style={{ width: `${Math.max(percent, s.count > 0 ? 15 : 6)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Footer Info Ribbon */}
      <div className="mt-5 pt-3.5 border-t border-slate-100/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-[12px] text-slate-500 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-slate-950 dark:bg-white" />
          <span>Automated EDI tracking & milestone updates enabled</span>
        </div>
        <Link
          to="/requests"
          className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-zinc-100 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <span>View Requests & Quotations</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </section>
  );
});

export const NeedsAttention = memo(function NeedsAttention() {
  const { metrics, isLoading } = useDashboardData();
  const navigate = useNavigate();
  const safeAttentionList =
    metrics?.attention && metrics.attention.length > 0 ? metrics.attention : DEFAULT_ATTENTION;

  if (isLoading && (!metrics || !metrics.attention || metrics.attention.length === 0)) {
    return <NeedsAttentionSkeleton />;
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.03)] dark:shadow-none">
      <h3 className="text-[18px] font-semibold text-slate-900 dark:text-zinc-100">
        Needs Attention
      </h3>
      <p className="mt-1 text-[13.5px] text-slate-500 dark:text-zinc-400">
        Items waiting on an operator decision.
      </p>
      <div className="mt-5 space-y-2">
        {safeAttentionList.map((row) => {
          const Icon = iconMap[row.icon] ?? AlertTriangle;
          return (
            <button
              key={row.label}
              type="button"
              onClick={() => {
                if (row.to) {
                  navigate({ to: row.to });
                }
              }}
              className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] px-3.5 py-3 text-left transition-all duration-150 hover:border-slate-200 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-rose-200/70 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <Icon className="size-[17px]" />
              </span>
              <span className="min-w-0 flex-1 text-[13.5px] font-medium text-slate-700 dark:text-zinc-200">
                {row.label}
              </span>
              <span className="num rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2.5 py-0.5 text-[12px] font-bold text-slate-800 dark:text-zinc-100 shadow-2xs">
                {row.count}
              </span>
              <ArrowRight className="size-4 shrink-0 text-slate-400 dark:text-zinc-500 opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" />
            </button>
          );
        })}
      </div>
    </section>
  );
});

function StageBadge({
  stage,
  confirmationStatus,
  refOrId,
  movementStatus,
}: {
  stage: string;
  confirmationStatus?: string;
  refOrId?: string;
  movementStatus?: string;
}) {
  const config = getLifecycleStageConfig(stage, confirmationStatus, refOrId, movementStatus);
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold shadow-xs",
        config.badgeClass,
      )}
    >
      <span className="mr-1.5 inline-block size-1.5 self-center rounded-full bg-current" />
      {config.shortLabel || config.label}
    </span>
  );
}

interface RecentMovementRowProps {
  m: Movement & { id?: string; movementStatus?: string; confirmationStatus?: string };
  onOpenMovement: (id?: string, ref?: string) => void;
  onEditMovement: (m: Movement & { id?: string }) => void;
  onDeleteMovement: (m: Movement & { id?: string }) => void;
}

const RecentMovementTableRow = memo(function RecentMovementTableRow({
  m,
  onOpenMovement,
  onEditMovement,
  onDeleteMovement,
}: RecentMovementRowProps) {
  return (
    <tr
      onClick={() => onOpenMovement(m.id, m.ref)}
      className="group cursor-pointer border-b border-[#F0F2F5] dark:border-white/5 transition-colors duration-150 last:border-b-0 hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]"
    >
      <td className="whitespace-nowrap pl-6 pr-4 py-4.5 text-[13.5px] font-semibold tracking-[-0.01em] text-slate-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
        {m.ref}
      </td>
      <td className="whitespace-nowrap px-4 py-4.5 text-[13.5px] text-slate-700 dark:text-zinc-200 font-medium">
        {m.buyer}
      </td>
      <td className="whitespace-nowrap px-4 py-4.5 text-[13.5px] text-slate-600 dark:text-zinc-300">
        <span
          className="truncate max-w-[140px] inline-block align-middle font-medium"
          title={m.supplier}
        >
          {m.supplier}
        </span>
      </td>
      <td className="whitespace-nowrap px-4 py-4.5 text-[13.5px]">
        <span
          className="truncate max-w-[140px] inline-block align-middle font-semibold text-slate-900 dark:text-zinc-100"
          title={m.forwarder}
        >
          {m.forwarder}
        </span>
      </td>
      <td className="px-3.5 py-4.5 text-[13px] font-semibold text-slate-700 dark:text-zinc-200">
        {m.pol === "Pending" ? (
          <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200/60 dark:border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            Pending
          </span>
        ) : (
          m.pol
        )}
      </td>
      <td className="px-3.5 py-4.5 text-[13px] font-semibold text-slate-700 dark:text-zinc-200">
        {m.pod === "Pending" ? (
          <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200/60 dark:border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            Pending
          </span>
        ) : (
          m.pod
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-4.5 text-[13px] text-slate-600 dark:text-zinc-300">
        {m.vessel === "Pending" ? (
          <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Pending
          </span>
        ) : (
          m.vessel
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-4.5 text-[13px] text-slate-600 dark:text-zinc-300">
        {m.etd === "Pending" ? (
          <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Pending
          </span>
        ) : (
          m.etd
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-4.5 text-[13px] text-slate-600 dark:text-zinc-300">
        {m.eta === "Pending" ? (
          <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Pending
          </span>
        ) : (
          m.eta
        )}
      </td>
      <td className="px-4 py-4.5">
        <StageBadge
          stage={m.stage}
          confirmationStatus={m.confirmationStatus}
          refOrId={m.id || m.ref}
          movementStatus={(m as { movementStatus?: string }).movementStatus}
        />
      </td>
      <td className="px-4 py-4.5 text-[13.5px] font-medium text-slate-900 dark:text-zinc-100">
        {m.rate}
      </td>
      <td className="px-4 py-4.5 text-[12.5px] text-slate-400 dark:text-zinc-500">{m.age}</td>
      <td className="pr-6 pl-2 py-4.5 text-right" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Movement options"
              className="size-8 rounded-full flex items-center justify-center text-slate-400 dark:text-zinc-500 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <MoreVertical className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-48 text-xs rounded-xl shadow-lg border border-slate-200 dark:border-white/12 dark:bg-[#161922] p-1"
          >
            <DropdownMenuItem
              onClick={() => onOpenMovement(m.id, m.ref)}
              className="gap-2 cursor-pointer font-medium"
            >
              <ExternalLink className="size-3.5 text-slate-500 dark:text-zinc-400" />
              Inspect Lifecycle
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onEditMovement(m)}
              className="gap-2 cursor-pointer font-medium text-slate-800 dark:text-zinc-200"
            >
              <Edit3 className="size-3.5 text-blue-500 dark:text-blue-400" />
              Update Movement
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                navigator.clipboard.writeText(m.ref);
                toast.success(`Movement reference ${m.ref} copied`);
              }}
              className="gap-2 cursor-pointer font-medium text-slate-600 dark:text-zinc-300"
            >
              <Copy className="size-3.5 text-slate-400 dark:text-zinc-500" />
              Copy Reference
            </DropdownMenuItem>
            <div className="h-px bg-slate-100 dark:bg-white/10 my-1" />
            <DropdownMenuItem
              onClick={() => void onDeleteMovement(m)}
              className="gap-2 cursor-pointer font-medium text-rose-600 dark:text-rose-400 focus:bg-rose-50 dark:focus:bg-rose-500/15 focus:text-rose-700 dark:focus:text-rose-300"
            >
              <Trash2 className="size-3.5 text-rose-500 dark:text-rose-400" />
              Delete Movement
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
});

const RecentMovementMobileCard = memo(function RecentMovementMobileCard({
  m,
  onOpenMovement,
  onEditMovement,
  onDeleteMovement,
}: RecentMovementRowProps) {
  return (
    <div
      onClick={() => onOpenMovement(m.id, m.ref)}
      className="w-full rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] p-4 text-left transition hover:bg-slate-50 dark:hover:bg-white/[0.04] active:bg-slate-100/70 dark:active:bg-white/[0.06] cursor-pointer shadow-2xs space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-sm font-bold text-slate-900 dark:text-zinc-100">
          {m.ref}
        </span>
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <StageBadge
            stage={m.stage}
            confirmationStatus={m.confirmationStatus}
            refOrId={m.id || m.ref}
            movementStatus={(m as { movementStatus?: string }).movementStatus}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Options"
                className="size-7 rounded-lg flex items-center justify-center text-slate-400 dark:text-zinc-500 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.08]"
              >
                <MoreVertical className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-44 text-xs rounded-xl shadow-lg border border-slate-200 dark:border-white/12 dark:bg-[#161922] p-1"
            >
              <DropdownMenuItem onClick={() => onEditMovement(m)} className="gap-2 font-medium">
                <Edit3 className="size-3.5 text-blue-500 dark:text-blue-400" />
                Update
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => void onDeleteMovement(m)}
                className="gap-2 font-medium text-rose-600 dark:text-rose-400"
              >
                <Trash2 className="size-3.5 text-rose-500 dark:text-rose-400" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="text-xs text-slate-700 dark:text-zinc-300">
        <p className="text-slate-900 dark:text-zinc-100 font-semibold">{m.buyer}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-500 dark:text-zinc-400">
          <span>
            <strong className="text-slate-400 dark:text-zinc-500 font-normal">Shipper: </strong>
            {m.supplier}
          </span>
          <span className="text-slate-900 dark:text-zinc-200 font-medium">
            <strong className="text-slate-400 dark:text-zinc-500 font-normal">Forwarder: </strong>
            {m.forwarder}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between rounded-xl bg-slate-50/80 dark:bg-white/[0.04] p-2.5 text-xs text-slate-600 dark:text-zinc-300 border border-slate-100 dark:border-white/10">
        <div className="font-semibold text-slate-800 dark:text-zinc-100">
          {m.pol} → {m.pod}
        </div>
        <div className="text-slate-500 dark:text-zinc-400 text-[11px]">
          ETD {m.etd} • ETA {m.eta}
        </div>
        <div className="font-bold text-slate-900 dark:text-white">{m.rate}</div>
      </div>
    </div>
  );
});

export const RecentMovements = memo(function RecentMovements() {
  const { bookings, isLoading, isError, error, isFetching, refetch } = useDashboardData();
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingMovement, setEditingMovement] = useState<(Movement & { id?: string }) | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const PAGE_SIZE = 6;
  const queryClient = useQueryClient();

  // Debounce search input by 200ms for smooth keystroke response
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(inputValue);
    }, 200);
    return () => clearTimeout(timer);
  }, [inputValue]);

  // Warm popup chunks during idle time so Edit / Excel Upload modals open instantaneously
  useEffect(() => {
    const c1 = scheduleIdlePreload(
      "excel-booking-upload-modal",
      preloadExcelBookingUploadModal,
      350,
    );
    const c2 = scheduleIdlePreload("edit-movement-modal", preloadEditMovementModal, 450);
    return () => {
      c1();
      c2();
    };
  }, []);

  const handleDeleteMovement = useCallback(
    async (m: Movement & { id?: string }) => {
      const targetKey = m.id || m.ref;
      if (!targetKey) return;

      const confirmDelete = window.confirm(
        `Are you sure you want to permanently delete movement ${m.ref} from the database?`,
      );
      if (!confirmDelete) return;

      try {
        const ok = await deleteBookingFromSupabase(targetKey);
        if (ok) {
          toast.success(`Movement ${m.ref} deleted from database`);
          queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
          queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
          queryClient.invalidateQueries({ queryKey: ["bookings"] });
          queryClient.invalidateQueries({ queryKey: ["movements"] });
          refetch();
        } else {
          toast.error(`Failed to delete movement ${m.ref}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to delete movement";
        toast.error(msg);
      }
    },
    [queryClient, refetch],
  );

  const handleOpenMovement = useCallback(
    (id?: string, ref?: string) => {
      const foundBooking =
        bookings.find((b) => {
          if (id && b.id === id) return true;
          const rawRef =
            b.movement_number ||
            b.booking_reference ||
            (b as { movementNumber?: string }).movementNumber ||
            (b as { reference?: string }).reference;
          return Boolean(ref && rawRef && rawRef.toLowerCase() === ref.toLowerCase());
        }) || null;

      window.dispatchEvent(
        new CustomEvent("nashmia_open_movement_drawer", {
          detail: {
            bookingId: id,
            reference: ref,
            booking: foundBooking,
          },
        }),
      );
    },
    [bookings],
  );

  // Reset pagination to first page when search query or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedStage]);

  // Check URL query parameters on mount to auto-open movement drawer
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const sel = params.get("selected") || params.get("movement") || params.get("ref");
      if (sel) {
        handleOpenMovement(sel, sel);
      }
    }
  }, [handleOpenMovement]);

  // Global ⌘K / Ctrl+K keyboard shortcut handler to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const activeTag = document.activeElement?.tagName.toLowerCase();
        if (activeTag !== "input" && activeTag !== "textarea") {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const movementsData: (Movement & { id?: string })[] = useMemo(() => {
    return bookings.map((b, idx) => {
      const rawRef =
        b.movement_number ||
        b.booking_reference ||
        (b as { movementNumber?: string }).movementNumber ||
        (b as { reference?: string }).reference;
      const fallbackRef = `MOV-2026-${String(idx + 1).padStart(5, "0")}`;

      let buyerName =
        (b.buyer as { name?: string; company_name?: string } | null)?.name ||
        (b.buyer as { company_name?: string } | null)?.company_name ||
        (b as { buyerName?: string }).buyerName ||
        (b as { buyer_name?: string }).buyer_name ||
        "";

      let supplierName =
        (b.supplier as { name?: string; company_name?: string } | null)?.name ||
        (b.supplier as { company_name?: string } | null)?.company_name ||
        (b as { supplierName?: string }).supplierName ||
        (b as { supplier_name?: string }).supplier_name ||
        (b as { supplier_company?: string }).supplier_company ||
        "";

      if (!buyerName && b.buyer_id) {
        try {
          const localBuyer = getLocalBuyers().find((byr) => byr.id === b.buyer_id);
          if (localBuyer) buyerName = localBuyer.name || localBuyer.company || "";
        } catch {
          // Ignore fallback
        }
      }
      if (!supplierName && b.supplier_id) {
        try {
          const localSupplier = getLocalSuppliers().find((sup) => sup.id === b.supplier_id);
          if (localSupplier) supplierName = localSupplier.name || localSupplier.companyName || "";
        } catch {
          // Ignore fallback
        }
      }

      const confDetails = (b.confirmation_details as Record<string, unknown>) || {};

      const isConfirmedMovement =
        b.status === "Booking Confirmed" ||
        b.status === "Confirmed" ||
        (b as { movement_status?: string }).movement_status === "Confirmed" ||
        (b as { movement_status?: string }).movement_status === "CONFIRMED" ||
        b.confirmation_status === "CONFIRMED" ||
        Boolean(confDetails.confirmed_at) ||
        Boolean(confDetails.is_confirmed) ||
        b.is_movement_confirmed === true ||
        Boolean(b.confirmed_at) ||
        Boolean((b as { awardedForwarderName?: string }).awardedForwarderName);

      const resolvedForwarder =
        (confDetails.confirmed_forwarder_name as string) ||
        (confDetails.forwarder_name as string) ||
        (confDetails.forwarderName as string) ||
        (confDetails.forwarder as string) ||
        (b as { forwarder_name?: string }).forwarder_name ||
        (b as { forwarderName?: string }).forwarderName ||
        (b.forwarder as { name?: string; company_name?: string } | null)?.name ||
        (b.forwarder as { company_name?: string } | null)?.company_name ||
        (b as { awardedForwarderName?: string }).awardedForwarderName ||
        (b.shipping_line as { name?: string } | null)?.name;

      const forwarderName = isConfirmedMovement
        ? resolvedForwarder || "Confirmed Forwarder"
        : "Pending Award";

      // Extract POL (Port of Loading)
      const rawPol =
        b.origin_port ||
        b.origin ||
        (b as { polName?: string }).polName ||
        (b as { pol_code?: string }).pol_code;
      const cleanPol =
        rawPol && typeof rawPol === "string" && rawPol.trim() && rawPol.trim() !== "POL"
          ? rawPol.trim().length <= 5
            ? rawPol.trim().toUpperCase()
            : rawPol.trim().match(/\(([A-Z]{3,5})\)/)?.[1] ||
              rawPol.trim().slice(0, 3).toUpperCase()
          : "Pending";

      // Extract POD (Port of Discharge)
      const rawPod =
        b.destination_port ||
        b.destination ||
        (b as { podName?: string }).podName ||
        (b as { pod_code?: string }).pod_code;
      const cleanPod =
        rawPod && typeof rawPod === "string" && rawPod.trim() && rawPod.trim() !== "POD"
          ? rawPod.trim().length <= 5
            ? rawPod.trim().toUpperCase()
            : rawPod.trim().match(/\(([A-Z]{3,5})\)/)?.[1] ||
              rawPod.trim().slice(0, 3).toUpperCase()
          : "Pending";

      // Extract Vessel
      const rawVessel =
        b.vessel_name ||
        (b as { vesselName?: string }).vesselName ||
        (b as { vessel?: string }).vessel;
      const cleanVessel =
        rawVessel &&
        typeof rawVessel === "string" &&
        rawVessel.trim() &&
        rawVessel.trim().toUpperCase() !== "TBD" &&
        rawVessel.trim().toUpperCase() !== "PENDING ALLOCATION"
          ? rawVessel.trim()
          : "Pending";

      // Extract ETD
      const cleanEtd =
        b.etd && !isNaN(new Date(b.etd).getTime())
          ? new Date(b.etd).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
          : "Pending";

      // Extract ETA
      const cleanEta =
        b.eta && !isNaN(new Date(b.eta).getTime())
          ? new Date(b.eta).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
          : "Pending";

      const conf = (b.confirmation_details as Record<string, unknown>) || {};
      const explicitMilestone =
        (conf.current_stage as string) ||
        (conf.lifecycle_stage as string) ||
        (b as { current_stage?: string }).current_stage ||
        (b as { lifecycle_stage?: string }).lifecycle_stage;

      const rawStage = explicitMilestone || b.movement_status || b.status;
      const canonicalStage = normalizeLifecycleStage(
        rawStage,
        b.confirmation_status,
        b.id || b.movement_number,
        b.movement_status,
      );

      return {
        id: b.id,
        ref: rawRef || fallbackRef,
        buyer: buyerName || "—",
        supplier: supplierName || "—",
        forwarder: forwarderName || "—",
        pol: cleanPol,
        pod: cleanPod,
        vessel: cleanVessel,
        etd: cleanEtd,
        eta: cleanEta,
        stage: canonicalStage,
        movementStatus: b.movement_status,
        confirmationStatus: b.confirmation_status,
        rate: b.total_freight ? `$${b.total_freight.toLocaleString()}` : "Pending Quote",
        age: "Just now",
      };
    });
  }, [bookings]);

  const filteredMovements = useMemo(() => {
    return movementsData.filter((m) => {
      // 1. Stage filter
      if (selectedStage !== "all") {
        const canonical = normalizeLifecycleStage(
          m.stage,
          m.confirmationStatus,
          m.ref || m.id,
          (m as { movementStatus?: string }).movementStatus,
        );
        if (selectedStage === "CONFIRMED") {
          const isConfirmedPipeline =
            canonical === "Booking Confirmed" ||
            canonical === "Cargo Received at Warehouse" ||
            canonical === "Stuffing & Sealing" ||
            canonical === "Customs Cleared" ||
            canonical === "Container Shipped from Warehouse";
          if (!isConfirmedPipeline) return false;
        } else if (selectedStage === "REQUESTED") {
          if (canonical !== "Booking Requested" && canonical !== "Draft") return false;
        } else if (selectedStage === "IN_TRANSIT") {
          if (canonical !== "In Transit" && canonical !== "Arrived") return false;
        } else if (selectedStage === "DELIVERED") {
          if (canonical !== "Delivered") return false;
        }
      }

      // 2. Search query matching
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        m.ref.toLowerCase().includes(q) ||
        m.buyer.toLowerCase().includes(q) ||
        m.supplier.toLowerCase().includes(q) ||
        (m.forwarder && m.forwarder.toLowerCase().includes(q)) ||
        m.pol.toLowerCase().includes(q) ||
        m.pod.toLowerCase().includes(q) ||
        m.vessel.toLowerCase().includes(q) ||
        (m.stage && m.stage.toLowerCase().includes(q)) ||
        (m.rate && m.rate.toLowerCase().includes(q)) ||
        (m.etd && m.etd.toLowerCase().includes(q)) ||
        (m.eta && m.eta.toLowerCase().includes(q))
      );
    });
  }, [movementsData, selectedStage, searchQuery]);

  const totalPages = useMemo(() => {
    return Math.ceil(filteredMovements.length / PAGE_SIZE) || 1;
  }, [filteredMovements.length, PAGE_SIZE]);

  const currentSafePage = useMemo(() => {
    return Math.min(Math.max(1, currentPage), totalPages);
  }, [currentPage, totalPages]);

  const paginatedMovements = useMemo(() => {
    return filteredMovements.slice((currentSafePage - 1) * PAGE_SIZE, currentSafePage * PAGE_SIZE);
  }, [filteredMovements, currentSafePage, PAGE_SIZE]);

  if (isError && bookings.length === 0) {
    return (
      <section className="overflow-hidden rounded-[26px] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.04)] dark:shadow-none">
        <DataLoadingErrorState
          title="Unable to load movements"
          message="Could not retrieve recent container movements from the database. Please check your network connection or click retry."
          error={error}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      </section>
    );
  }

  if (isLoading && bookings.length === 0) {
    return <RecentMovementsSkeleton />;
  }

  return (
    <>
      <section className="overflow-hidden rounded-[26px] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.04)] dark:shadow-none space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[18px] font-semibold text-slate-900 dark:text-zinc-100">
                Recent Movements
              </h3>
              <span className="rounded-full bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 px-2.5 py-0.5 text-[11px] font-bold text-slate-900 dark:text-zinc-200">
                Live Real-Time
              </span>
            </div>
            <p className="mt-1 text-[13.5px] text-slate-500 dark:text-zinc-400">
              Click any shipment to inspect and advance its full logistics lifecycle stage.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-900/15 dark:border-white/15 bg-slate-100 dark:bg-[#161922] px-3.5 py-2 text-[12.5px] font-semibold text-slate-900 dark:text-zinc-100 transition-all hover:bg-slate-900/12 dark:hover:bg-white/[0.08] active:scale-98 cursor-pointer shadow-2xs"
            >
              <Upload className="size-3.5 stroke-[2.2]" />
              Upload Bookings
            </button>
          </div>
        </div>

        {/* Search & Filters Toolbar */}
        {movementsData.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            {/* Left: Search Input with ⌘K Badge */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 dark:text-zinc-500 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search by reference, buyer, supplier, forwarder, port, or vessel..."
                className="h-[42px] w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#161922] pl-10 pr-20 text-[13.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-all duration-200 focus:border-slate-900 dark:focus:border-white/30 focus:bg-white dark:focus:bg-[#161922] focus:shadow-[0_0_0_3px_rgba(15,23,42,0.12)] dark:focus:shadow-none focus:outline-none"
              />
              <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                {inputValue ? (
                  <button
                    type="button"
                    onClick={() => {
                      setInputValue("");
                      setSearchQuery("");
                    }}
                    aria-label="Clear search"
                    className="rounded-full p-1 text-slate-400 dark:text-zinc-500 transition-colors hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : (
                  <kbd className="pointer-events-none hidden items-center gap-0.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-slate-400 dark:text-zinc-500 shadow-2xs sm:inline-flex">
                    ⌘ K
                  </kbd>
                )}
              </div>
            </div>

            {/* Right: Stage Filter Dropdown + Reset */}
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "inline-flex h-[42px] items-center gap-2 rounded-xl border px-3.5 text-[13px] font-semibold transition-all duration-200 cursor-pointer",
                      selectedStage !== "all"
                        ? "border-slate-900/35 dark:border-white/25 bg-slate-100 dark:bg-white/[0.1] text-slate-900 dark:text-white"
                        : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]",
                    )}
                  >
                    <Filter className="size-3.5 text-slate-400 dark:text-zinc-500" />
                    <span className="max-w-[130px] truncate">
                      {selectedStage === "all"
                        ? "All Stages"
                        : selectedStage === "CONFIRMED"
                          ? "Confirmed"
                          : selectedStage === "REQUESTED"
                            ? "Requested"
                            : selectedStage === "IN_TRANSIT"
                              ? "In Transit"
                              : selectedStage === "DELIVERED"
                                ? "Delivered"
                                : selectedStage}
                    </span>
                    <ChevronDown className="size-3.5 opacity-60" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-52 rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#161922] p-1.5 shadow-xl"
                >
                  <DropdownMenuItem
                    onClick={() => setSelectedStage("all")}
                    className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  >
                    <span>All Stages</span>
                    {selectedStage === "all" && (
                      <Check className="size-4 text-slate-900 dark:text-white" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSelectedStage("CONFIRMED")}
                    className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  >
                    <span>Booking Confirmed</span>
                    {selectedStage === "CONFIRMED" && (
                      <Check className="size-4 text-slate-900 dark:text-white" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSelectedStage("REQUESTED")}
                    className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  >
                    <span>Requested / Pending</span>
                    {selectedStage === "REQUESTED" && (
                      <Check className="size-4 text-slate-900 dark:text-white" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSelectedStage("IN_TRANSIT")}
                    className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  >
                    <span>In Transit / Loaded</span>
                    {selectedStage === "IN_TRANSIT" && (
                      <Check className="size-4 text-slate-900 dark:text-white" />
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setSelectedStage("DELIVERED")}
                    className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  >
                    <span>Delivered / Cleared</span>
                    {selectedStage === "DELIVERED" && (
                      <Check className="size-4 text-slate-900 dark:text-white" />
                    )}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {(searchQuery !== "" || selectedStage !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedStage("all");
                  }}
                  title="Reset filters"
                  className="inline-flex h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-[12.5px] font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <RotateCcw className="size-3.5 text-slate-400 dark:text-zinc-500" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
            </div>
          </div>
        )}

        {movementsData.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100">
              <Container className="size-7" />
            </div>
            <h4 className="mt-4 text-[16px] font-semibold text-slate-900 dark:text-zinc-100">
              No Movements Yet
            </h4>
            <p className="mt-1 max-w-sm text-[13px] text-slate-500 dark:text-zinc-400">
              You haven&apos;t created any container bookings in this profile yet. Create your first
              booking to start tracking real-time logistics.
            </p>
            <Link
              to="/new-booking"
              className="mt-5 flex items-center gap-2 rounded-xl bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-4 py-2 text-[13px] font-semibold text-white dark:text-slate-950 shadow transition-transform hover:-translate-y-0.5"
            >
              <Plus className="size-4" />
              Create First Booking
            </Link>
          </div>
        ) : filteredMovements.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center rounded-2xl border border-dashed border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922]">
            <div className="grid size-12 place-items-center rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100">
              <Search className="size-5" />
            </div>
            <h4 className="mt-3.5 text-[15px] font-semibold text-slate-900 dark:text-zinc-100">
              No matching movements found
            </h4>
            <p className="mt-1 max-w-sm text-[13px] text-slate-500 dark:text-zinc-400">
              No shipments match &quot;{searchQuery || selectedStage}&quot;. Check the reference,
              buyer, supplier, forwarder, or reset filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedStage("all");
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 dark:text-zinc-200 shadow-2xs hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <RotateCcw className="size-3.5 text-slate-400 dark:text-zinc-500" />
              Clear Search &amp; Filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop table matching reference */}
            <div className="hidden overflow-x-auto md:block -mx-6 sm:-mx-7 px-6 sm:px-7">
              <table className="w-full min-w-[1100px] border-separate border-spacing-0 text-left">
                <thead>
                  <tr className="bg-[#ECEEF1] dark:bg-white/[0.04] text-[#5E6778] dark:text-zinc-400">
                    <th className="rounded-l-2xl pl-6 pr-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Reference
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Buyer
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Supplier
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Forwarder
                    </th>
                    <th className="px-3.5 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      POL
                    </th>
                    <th className="px-3.5 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      POD
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Vessel
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      ETD
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      ETA
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Status
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Total Freight
                    </th>
                    <th className="px-4 py-3.5 text-[13px] font-medium tracking-normal text-[#5E6778] dark:text-zinc-400">
                      Age
                    </th>
                    <th className="rounded-r-2xl pr-6 pl-2 py-3.5 text-right text-[13px] font-medium text-[#5E6778] dark:text-zinc-400 w-12">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedMovements.map((m, idx) => (
                    <RecentMovementTableRow
                      key={m.id ? `mov-${m.id}` : `mov-${m.ref}-${idx}`}
                      m={m}
                      onOpenMovement={handleOpenMovement}
                      onEditMovement={setEditingMovement}
                      onDeleteMovement={handleDeleteMovement}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {paginatedMovements.map((m, idx) => (
                <RecentMovementMobileCard
                  key={m.id ? `mob-mov-${m.id}` : `mob-mov-${m.ref}-${idx}`}
                  m={m}
                  onOpenMovement={handleOpenMovement}
                  onEditMovement={setEditingMovement}
                  onDeleteMovement={handleDeleteMovement}
                />
              ))}
            </div>

            {/* Bottom pagination matching visual reference */}
            <PillPagination
              currentPage={currentSafePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={filteredMovements.length}
              pageSize={PAGE_SIZE}
              itemName="movements"
              className="mt-2 pt-2 border-t border-slate-100 dark:border-white/10"
            />
          </>
        )}
      </section>

      {isUploadModalOpen && (
        <Suspense fallback={null}>
          <ExcelBookingUploadModal
            isOpen={isUploadModalOpen}
            onClose={() => setIsUploadModalOpen(false)}
            existingBookings={bookings}
            onUploadSuccess={() => {
              refetch();
            }}
          />
        </Suspense>
      )}

      {editingMovement && (
        <Suspense fallback={null}>
          <EditMovementModal
            isOpen={Boolean(editingMovement)}
            onClose={() => setEditingMovement(null)}
            movement={editingMovement}
            onUpdated={() => {
              refetch();
            }}
          />
        </Suspense>
      )}
    </>
  );
});

export const UpcomingCutoffs = memo(function UpcomingCutoffs() {
  const { bookings, isLoading } = useDashboardData();
  const [cutOffList, setCutOffList] = useState<UpcomingCutoffItem[]>(() =>
    getAllUpcomingCutOffs(bookings),
  );

  const bookingsRef = useRef(bookings);
  bookingsRef.current = bookings;

  useEffect(() => {
    setCutOffList(getAllUpcomingCutOffs(bookings));
  }, [bookings]);

  useEffect(() => {
    const refreshCutOffs = () => {
      setCutOffList(getAllUpcomingCutOffs(bookingsRef.current));
    };
    window.addEventListener("nashmia_movement_cutoff_updated", refreshCutOffs);
    window.addEventListener("nashmia:cut-off-saved", refreshCutOffs);
    window.addEventListener("nashmia:document-saved", refreshCutOffs);
    window.addEventListener("nashmia:attachment-saved", refreshCutOffs);
    window.addEventListener("nashmia_bookings_updated", refreshCutOffs);
    window.addEventListener("supabase_realtime_bookings_change", refreshCutOffs);
    window.addEventListener("storage", refreshCutOffs);

    return () => {
      window.removeEventListener("nashmia_movement_cutoff_updated", refreshCutOffs);
      window.removeEventListener("nashmia:cut-off-saved", refreshCutOffs);
      window.removeEventListener("nashmia:document-saved", refreshCutOffs);
      window.removeEventListener("nashmia:attachment-saved", refreshCutOffs);
      window.removeEventListener("nashmia_bookings_updated", refreshCutOffs);
      window.removeEventListener("supabase_realtime_bookings_change", refreshCutOffs);
      window.removeEventListener("storage", refreshCutOffs);
    };
  }, []);

  if (isLoading && bookings.length === 0) {
    return <UpcomingCutoffsSkeleton />;
  }

  return (
    <>
      <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.03)] dark:shadow-none">
        <div className="flex items-center justify-between">
          <h3 className="text-[18px] font-semibold text-slate-900 dark:text-zinc-100">
            Upcoming Cut-offs
          </h3>
          <span className="text-[11.5px] font-medium text-slate-400 dark:text-zinc-500">
            By Movement
          </span>
        </div>
        <p className="mt-1 text-[13.5px] text-slate-500 dark:text-zinc-400">
          Deadlines in the next few days.
        </p>

        <div className="mt-5 space-y-2.5">
          {cutOffList.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-6">
              <span className="grid size-10 place-items-center rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-400 dark:text-zinc-500 mb-2">
                <Timer className="size-5" />
              </span>
              <p className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                No Upcoming Cut-Offs
              </p>
              <p className="text-[11.5px] text-slate-400 dark:text-zinc-500 max-w-xs mt-0.5">
                Cut-off deadlines extracted from carrier emails and notices will appear here
                automatically.
              </p>
            </div>
          ) : (
            <>
              {cutOffList.slice(0, 6).map((c, idx) => {
                const hasExplicitTime = Boolean(
                  c.time && c.time !== "—" && c.time.toLowerCase() !== "pending",
                );

                return (
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(
                        new CustomEvent("nashmia_open_movement_drawer", {
                          detail: { reference: c.ref },
                        }),
                      );
                    }}
                    key={`cutoff-${c.type}-${c.ref}-${idx}`}
                    className="w-full text-left flex items-start gap-3 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-3.5 transition-colors hover:border-amber-200 dark:hover:border-amber-500/30 hover:bg-amber-50/40 dark:hover:bg-amber-500/10 cursor-pointer group"
                  >
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-xl border transition-colors mt-0.5",
                        c.requiresManualReview
                          ? "border-amber-300 dark:border-amber-500/30 bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 group-hover:bg-amber-200/80 dark:group-hover:bg-amber-500/25"
                          : "border-amber-200/80 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 group-hover:bg-amber-100/80 dark:group-hover:bg-amber-500/25",
                      )}
                    >
                      {c.requiresManualReview ? (
                        <AlertTriangle className="size-[17px] text-amber-700 dark:text-amber-300" />
                      ) : (
                        <Timer className="size-[17px]" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="num text-[12.5px] font-bold text-slate-900 dark:text-zinc-100 group-hover:text-amber-800 dark:group-hover:text-amber-300">
                          {c.ref}
                        </p>
                        <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 bg-slate-200/70 dark:bg-white/[0.08] px-2 py-0.5 rounded">
                          {c.type}
                        </span>
                        {c.requiresManualReview ? (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/15 border border-amber-300/80 dark:border-amber-500/30 px-1.5 py-0.5 rounded shadow-2xs"
                            title={
                              c.reviewReason || "Date format is ambiguous or requires manual review"
                            }
                          >
                            <AlertTriangle className="size-2.5 text-amber-700 dark:text-amber-300" />
                            <span>Needs Review</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded">
                            <Check className="size-2.5" />
                            <span>Verified</span>
                          </span>
                        )}
                        {c.pdfUrl && (
                          <a
                            href={c.pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={`Open original Cut-Off PDF: ${c.sourceDocumentName || "Cut-Off Notice"}`}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-[10px] font-semibold text-slate-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-500/40 hover:bg-blue-50/60 dark:hover:bg-blue-500/15 transition-colors shadow-2xs"
                          >
                            <FileText className="size-2.5 text-rose-500 dark:text-rose-400" />
                            <span>View PDF</span>
                            <ExternalLink className="size-2 opacity-60" />
                          </a>
                        )}
                      </div>

                      {/* Associated Booking Details Where Available */}
                      {c.bookingDetails && (
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate mt-1">
                          {c.bookingDetails.lane && (
                            <span className="text-slate-700 dark:text-zinc-200 font-semibold">
                              {c.bookingDetails.lane}
                            </span>
                          )}
                          {c.bookingDetails.carrier && <span>· {c.bookingDetails.carrier}</span>}
                          {c.bookingDetails.vessel && <span>· {c.bookingDetails.vessel}</span>}
                          {c.bookingDetails.status && (
                            <span className="text-[9.5px] px-1 py-0.2 rounded bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 font-normal">
                              {c.bookingDetails.status}
                            </span>
                          )}
                        </div>
                      )}

                      {/* 48h Reminder Notification Pill if applicable */}
                      {c.reminderDateTime && (
                        <div className="mt-1">
                          <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-500/15 px-1.5 py-0.5 rounded">
                            48h: {c.reminderDateTime}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="num text-[13px] font-bold text-slate-900 dark:text-zinc-100">
                        {hasExplicitTime ? `${c.date} · ${c.time}` : c.date}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-900 dark:text-zinc-300 mt-0.5">
                        {c.in}
                      </p>
                    </div>
                  </button>
                );
              })}

              {cutOffList.length > 6 && (
                <div className="pt-2 text-center">
                  <Link
                    to="/requests"
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-900 dark:text-zinc-200 hover:underline"
                  >
                    <span>View all {cutOffList.length} upcoming deadlines</span>
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
});

export const QuickActions = memo(function QuickActions() {
  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.03)] dark:shadow-none">
      <h3 className="text-[18px] font-semibold text-slate-900 dark:text-zinc-100">Quick Actions</h3>
      <p className="mt-1 text-[13.5px] text-slate-500 dark:text-zinc-400">
        Start a common operation.
      </p>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {quickActions.map((a) => {
          const Icon = iconMap[a.icon] ?? Plus;
          if (a.label === "New Booking") {
            return (
              <Link
                key={a.label}
                to="/new-booking"
                className="group flex flex-col items-start gap-3 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-4 transition-colors hover:border-slate-200 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
              >
                <span className="grid size-9 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100 transition-transform duration-150 group-hover:scale-105">
                  <Icon className="size-[17px]" />
                </span>
                <span className="text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                  {a.label}
                </span>
              </Link>
            );
          }
          return (
            <button
              key={a.label}
              type="button"
              className="group flex flex-col items-start gap-3 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-4 transition-colors hover:border-slate-200 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
            >
              <span className="grid size-9 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100 transition-transform duration-150 group-hover:scale-105">
                <Icon className="size-[17px]" />
              </span>
              <span className="text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                {a.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
});
