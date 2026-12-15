import { useState, useCallback, memo, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import {
  Container,
  Upload,
  Search,
  X,
  Filter,
  ChevronDown,
  Check,
  RotateCcw,
  Plus,
  MoreVertical,
  ExternalLink,
  Edit3,
  Copy,
  Trash2,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import type { Movement } from "@/lib/nashmia-data";
import { useDashboardData } from "@/components/nashmia/DashboardSections";
import {
  deleteBookingFromSupabase,
  getLocalBuyers,
  getLocalSuppliers,
} from "@/lib/supabase-services";
import { useAuth } from "@/lib/auth-context";
import { useCachedBuyers, useCachedSuppliers } from "@/lib/cache/entity-cache";
import { getLifecycleStageConfig, normalizeLifecycleStage } from "@/lib/movement-lifecycle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PillPagination } from "@/components/nashmia/common/PillPagination";
import { DataLoadingErrorState } from "@/components/nashmia/common/DataLoadingErrorState";
import { RecentMovementsSkeleton } from "@/components/nashmia/skeletons/DashboardSkeletons";

import { scheduleIdlePreload } from "@/lib/preload-popups";

const loadExcelBookingUploadModal = () =>
  import("@/components/nashmia/movements/ExcelBookingUploadModal").then((m) => ({
    default: m.ExcelBookingUploadModal,
  }));

const loadEditMovementModal = () =>
  import("@/components/nashmia/movements/EditMovementModal").then((m) => ({
    default: m.EditMovementModal,
  }));

// Lazy-load heavy modals so Excel parser & Edit forms are never in initial bundle
const ExcelBookingUploadModal = lazy(loadExcelBookingUploadModal);
const EditMovementModal = lazy(loadEditMovementModal);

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

export const RecentMovementsSection = memo(function RecentMovementsSection() {
  const { bookings, isLoading, isError, error, isFetching, refetch } = useDashboardData();
  const { userId } = useAuth();
  const { data: cachedBuyers = [] } = useCachedBuyers(userId);
  const { data: cachedSuppliers = [] } = useCachedSuppliers(userId);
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

  useEffect(() => {
    const c1 = scheduleIdlePreload("EditMovementModal", loadEditMovementModal, 350);
    const c2 = scheduleIdlePreload("ExcelBookingUploadModal", loadExcelBookingUploadModal, 600);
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
    const localBuyers = getLocalBuyers();
    const localSuppliers = getLocalSuppliers();

    const buyerLookup = new Map<string, string>();
    for (const b of cachedBuyers) {
      if (b.id) buyerLookup.set(b.id, b.name || b.company);
    }
    for (const b of localBuyers) {
      if (b.id && !buyerLookup.has(b.id)) buyerLookup.set(b.id, b.name || b.company);
    }

    const supplierLookup = new Map<string, string>();
    for (const s of cachedSuppliers) {
      if (s.id) supplierLookup.set(s.id, s.name || s.companyName);
    }
    for (const s of localSuppliers) {
      if (s.id && !supplierLookup.has(s.id)) supplierLookup.set(s.id, s.name || s.companyName);
    }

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
        buyerName = buyerLookup.get(b.buyer_id) || "";
      }
      if (!supplierName && b.supplier_id) {
        supplierName = supplierLookup.get(b.supplier_id) || "";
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
  }, [bookings, cachedBuyers, cachedSuppliers]);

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

export default RecentMovementsSection;
