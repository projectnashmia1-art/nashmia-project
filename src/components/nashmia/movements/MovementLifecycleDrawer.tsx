import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  BadgeCheck,
  Box,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Container,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  MapPin,
  PackageCheck,
  Paperclip,
  Phone,
  Plus,
  RefreshCw,
  Send,
  Ship,
  Timer,
  Trash2,
  Truck,
  User,
  Users,
  Warehouse,
  Waves,
  X,
  CheckCheck,
  Radio,
  Eye,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSwipeToDismiss } from "@/hooks/use-swipe-to-dismiss";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useSupabaseRealtime } from "@/hooks/use-supabase-realtime";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import {
  getCutOffsForMovement,
  saveCutOffsForMovement,
  normalizeCutoffType,
  type MovementCutOffDates,
  type MovementCutOffDeadline,
} from "@/lib/movement-cutoff-service";
import {
  LIFECYCLE_STAGES,
  getLifecycleStageConfig,
  getStageStepIndex,
  getNextLifecycleStage,
  toDbMovementStatus,
  type LifecycleStageConfig,
} from "@/lib/movement-lifecycle";
import { useAuth } from "@/lib/auth-context";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { startContainerTracking, getTrackingProviderConfig } from "@/lib/tracking-adapter";
import {
  fetchBookingByIdFromSupabase,
  updateBookingStatusInSupabase,
  insertBookingContainerInSupabase,
  updateBookingContainerInSupabase,
  deleteBookingContainerFromSupabase,
  addBookingEventInSupabase,
  isBookingConfirmed,
  getLocalBookings,
  saveLocalBookings,
  updateLocalBooking,
  getLocalBuyers,
  getLocalSuppliers,
  type FullBookingRecord,
  type BookingContainerRow,
  type BookingEventRow,
} from "@/lib/supabase-services";
import {
  useMovementDocuments,
  viewDocumentInNewTab,
  downloadDocumentFile,
  type MovementLinkedDocument,
} from "@/lib/movement-document-service";
import { notifyMovementActivity } from "@/lib/notification-service";
import { toast } from "sonner";

export type DrawerTab =
  "overview" | "milestones" | "containers" | "cutoffs" | "documents" | "audit";

export interface MovementLifecycleDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId?: string | null;
  initialReference?: string | null;
  initialBooking?: FullBookingRecord | Record<string, unknown> | null;
  onMovementUpdated?: () => void;
  defaultTab?: DrawerTab;
}

const iconMap: Record<string, LucideIcon> = {
  ClipboardList,
  BadgeCheck,
  Warehouse,
  PackageCheck,
  FileCheck2,
  Truck,
  Ship,
  Anchor,
  CheckCircle2,
};

export function MovementLifecycleDrawer(props: MovementLifecycleDrawerProps) {
  if (!props.isOpen) return null;
  return <MovementLifecycleDrawerInner {...props} />;
}

function MovementLifecycleDrawerInner({
  isOpen,
  onClose,
  bookingId,
  initialReference,
  initialBooking,
  onMovementUpdated,
  defaultTab,
}: MovementLifecycleDrawerProps) {
  const { userId, isConfigured, organizationId } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<FullBookingRecord | null>(() => initialBooking || null);
  const [containers, setContainers] = useState<BookingContainerRow[]>(
    () => initialBooking?.containers || [],
  );
  const [events, setEvents] = useState<BookingEventRow[]>(() => initialBooking?.events || []);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>(() => defaultTab || "overview");
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab]);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const backdropRef = useRef<HTMLDivElement>(null);
  const handleDragProgress = useCallback((progress: number) => {
    const el = backdropRef.current;
    if (!el) return;
    if (progress <= 0) {
      el.style.transition = "opacity 220ms ease-out";
      el.style.opacity = "";
    } else if (progress >= 1) {
      el.style.transition = "opacity 180ms ease-out";
      el.style.opacity = "0";
    } else {
      el.style.transition = "none";
      el.style.opacity = String(Math.max(0.08, 1 - progress * 0.92));
    }
  }, []);

  const { setElementRef: setSheetElementRef, setHandleRef: setSheetHandleRef } =
    useSwipeToDismiss<HTMLDivElement>({
      direction: "down",
      onDismiss: onClose,
      enabled: isMobileViewport && isOpen,
      onDragProgress: handleDragProgress,
    });

  // Transition state
  const [advanceNotes, setAdvanceNotes] = useState("");
  const [advanceLocation, setAdvanceLocation] = useState("");

  // Container editing state
  const [editingContainerId, setEditingContainerId] = useState<string | null>(null);
  const [editContainerNum, setEditContainerNum] = useState("");
  const [editSealNum, setEditSealNum] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [editStatus, setEditStatus] = useState("Allocated");

  // New container input
  const [showAddContainer, setShowAddContainer] = useState(false);
  const [newContainerNum, setNewContainerNum] = useState("");
  const [newSealNum, setNewSealNum] = useState("");
  const [newWeight, setNewWeight] = useState("24500");
  const [newSize, setNewSize] = useState("40HC");
  const [newType, setNewType] = useState("High Cube");
  const [isAddingContainer, setIsAddingContainer] = useState(false);
  const [trackingLoadingId, setTrackingLoadingId] = useState<string | null>(null);

  // Synchronous submission locks to prevent duplicate submissions on rapid clicks
  const isUpdatingRef = useRef(false);
  const isAddingContainerRef = useRef(false);
  const isDeletingContainerRef = useRef(false);
  const isAddingEventRef = useRef(false);

  // Custom Event input
  const [customEventText, setCustomEventText] = useState("");
  const [customEventLocation, setCustomEventLocation] = useState("");

  // Cut-off deadlines state
  const [movementCutOffs, setMovementCutOffs] = useState<MovementCutOffDates | null>(() =>
    initialReference ? getCutOffsForMovement(initialReference, initialBooking || null) : null,
  );
  const [showAddCutOff, setShowAddCutOff] = useState(false);
  const [newCutOffType, setNewCutOffType] = useState("SI Cut-Off");
  const [newCutOffDateTime, setNewCutOffDateTime] = useState("");
  const [editingCutOffPrevValue, setEditingCutOffPrevValue] = useState<string | null>(null);
  const [isSavingCutOff, setIsSavingCutOff] = useState(false);

  // Create robust fallback booking record if missing (WITHOUT mock containers or fake ports/vessels)
  const buildFallbackBooking = useCallback(
    (lookupId: string): FullBookingRecord =>
      ({
        id: bookingId || `mov-${Date.now()}`,
        booking_reference: initialReference || lookupId || "",
        movement_number: initialReference || lookupId || "",
        status: "Booking Requested",
        confirmation_status: "PENDING",
        origin: undefined,
        destination: undefined,
        origin_port: undefined,
        destination_port: undefined,
        vessel_name: undefined,
        voyage_number: undefined,
        etd: undefined,
        eta: undefined,
        total_freight: undefined,
        containers: [],
        events: [],
        created_at: new Date().toISOString(),
      }) as unknown as FullBookingRecord,
    [bookingId, initialReference],
  );

  // Keep track of loaded target key so opening modal loads once and doesn't re-trigger on local stage changes
  const loadedKeyRef = useRef<string | null>(null);

  // Load complete record
  const loadData = useCallback(async () => {
    const targetLookup = bookingId || initialReference;
    if (!targetLookup) return;

    // Use initialBooking immediately if available
    if (initialBooking) {
      setBooking(initialBooking);
      setContainers(initialBooking.containers || []);
      setEvents(initialBooking.events || []);
      const refId =
        initialBooking.movement_number ||
        initialBooking.booking_reference ||
        initialBooking.reference ||
        targetLookup;
      setMovementCutOffs(getCutOffsForMovement(refId, initialBooking));
    }

    setIsLoading(true);
    try {
      const record = await fetchBookingByIdFromSupabase(targetLookup);
      if (record) {
        setBooking(record);

        // Fetch fresh containers directly from Supabase for this movement
        if (isSupabaseConfigured && record.id) {
          try {
            const { data: dbContainers } = await supabase
              .from("booking_containers")
              .select("*")
              .eq("booking_id", record.id)
              .order("created_at", { ascending: true });

            if (dbContainers) {
              setContainers(dbContainers);
            } else {
              setContainers(record.containers || []);
            }

            const { data: dbEvents } = await supabase
              .from("booking_events")
              .select("*")
              .eq("booking_id", record.id)
              .order("created_at", { ascending: false });

            if (dbEvents) {
              setEvents(dbEvents as unknown as BookingEventRow[]);
            } else {
              setEvents(record.events || []);
            }
          } catch (fetchErr) {
            console.warn("[MovementLifecycleDrawer] Notice fetching live containers:", fetchErr);
            setContainers(record.containers || []);
            setEvents(record.events || []);
          }
        } else {
          setContainers(record.containers || []);
          setEvents(record.events || []);
        }

        const nextSt = getNextLifecycleStage(
          record.status,
          record.confirmation_status,
          record.id,
          record.movement_status,
        );
        if (nextSt) {
          setAdvanceLocation(nextSt.locationDefault);
        }
        const refId =
          record.movement_number ||
          record.booking_reference ||
          (record as { reference?: string }).reference ||
          targetLookup;
        const cutOffs = getCutOffsForMovement(refId, record);
        if (cutOffs && cutOffs.deadlines && cutOffs.deadlines.length > 0) {
          setMovementCutOffs(cutOffs);
        } else if (refId) {
          // Fallback query to backend /api/cut-offs if booking row had empty cut-offs
          fetch(`/api/cut-offs?movementNumber=${encodeURIComponent(refId)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((res) => {
              if (res?.success && res.data?.cutOffDates) {
                setMovementCutOffs(res.data.cutOffDates as MovementCutOffDates);
              } else {
                setMovementCutOffs(cutOffs);
              }
            })
            .catch(() => setMovementCutOffs(cutOffs));
        } else {
          setMovementCutOffs(cutOffs);
        }
        return;
      }

      // Local fallback lookup
      const localList = getLocalBookings();
      const cleanLookup = targetLookup.trim().toLowerCase();
      const localRec = localList.find(
        (b) =>
          b.id.toLowerCase() === cleanLookup ||
          (b.movement_number && b.movement_number.toLowerCase() === cleanLookup) ||
          (b.booking_reference && b.booking_reference.toLowerCase() === cleanLookup) ||
          (b.reference && b.reference.toLowerCase() === cleanLookup) ||
          (initialReference &&
            ((b.movement_number &&
              b.movement_number.toLowerCase() === initialReference.toLowerCase()) ||
              (b.booking_reference &&
                b.booking_reference.toLowerCase() === initialReference.toLowerCase()))),
      );

      if (localRec) {
        setBooking(localRec);
        setContainers(localRec.containers || []);
        setEvents(localRec.events || []);
        const nextSt = getNextLifecycleStage(
          localRec.status,
          localRec.confirmation_status,
          localRec.id,
          localRec.movement_status,
        );
        if (nextSt) {
          setAdvanceLocation(nextSt.locationDefault);
        }
        const refId =
          localRec.movement_number ||
          localRec.booking_reference ||
          (localRec as { reference?: string }).reference ||
          targetLookup;
        const cutOffs = getCutOffsForMovement(refId, localRec);
        setMovementCutOffs(cutOffs);
        return;
      }

      // If neither Supabase nor local list had it, create a solid fallback record
      if (!initialBooking) {
        const fallback = buildFallbackBooking(targetLookup);
        setBooking(fallback);
        setContainers(fallback.containers || []);
        setEvents(fallback.events || []);
        setMovementCutOffs(getCutOffsForMovement(targetLookup, fallback));
      }
    } catch (err) {
      console.warn("[MovementLifecycleDrawer] Error loading booking:", err);
      setBooking((prev) => {
        if (!prev && !initialBooking) {
          const fallback = buildFallbackBooking(targetLookup);
          setContainers(fallback.containers || []);
          setEvents(fallback.events || []);
          return fallback;
        }
        return prev;
      });
    } finally {
      setIsLoading(false);
    }
  }, [bookingId, initialReference, initialBooking, buildFallbackBooking]);

  useEffect(() => {
    if (isOpen) {
      const targetKey = `${bookingId || ""}_${initialReference || ""}`;
      if (loadedKeyRef.current !== targetKey) {
        loadedKeyRef.current = targetKey;
        void loadData();
      }
    } else {
      loadedKeyRef.current = null;
    }
  }, [isOpen, bookingId, initialReference, loadData]);

  // Keyboard shortcut: Escape to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll while modal is visible
  useEffect(() => {
    if (!isOpen) return;
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, [isOpen]);

  // Supabase realtime listeners
  useSupabaseRealtime<BookingEventRow>({
    table: "booking_events",
    filter: booking?.id ? `booking_id=eq.${booking.id}` : undefined,
    enabled: isOpen && Boolean(booking?.id),
    onInsert: (payload) => {
      setEvents((prev) => [payload.new, ...prev.filter((e) => e.id !== payload.new.id)]);
    },
  });

  useSupabaseRealtime<BookingContainerRow>({
    table: "booking_containers",
    filter: booking?.id ? `booking_id=eq.${booking.id}` : undefined,
    enabled: isOpen && Boolean(booking?.id),
    onInsert: (payload) => {
      setContainers((prev) => [...prev.filter((c) => c.id !== payload.new.id), payload.new]);
    },
    onUpdate: (payload) => {
      setContainers((prev) => prev.map((c) => (c.id === payload.new.id ? payload.new : c)));
    },
    onDelete: (payload) => {
      setContainers((prev) => prev.filter((c) => c.id !== (payload.old as { id: string }).id));
    },
  });

  useSupabaseRealtime<Record<string, unknown>>({
    table: "bookings",
    filter: booking?.id ? `id=eq.${booking.id}` : undefined,
    enabled: isOpen && Boolean(booking?.id),
    onUpdate: (payload) => {
      const updated = payload.new as FullBookingRecord;
      if (updated && updated.id === booking?.id) {
        setBooking((prev) => (prev ? { ...prev, ...updated } : updated));
        const refId =
          updated.movement_number ||
          updated.booking_reference ||
          (updated as { reference?: string }).reference ||
          initialReference;
        if (refId) {
          const cutOffs = getCutOffsForMovement(refId, updated);
          setMovementCutOffs(cutOffs);
        }
      }
    },
  });

  // Stage resolutions
  const isConfirmed = isBookingConfirmed(booking, bookingId || initialReference || undefined);
  const effectiveConfStatus = isConfirmed ? "CONFIRMED" : booking?.confirmation_status || undefined;
  const rawStatus = booking?.status || "Booking Confirmed";
  const stageConfig = getLifecycleStageConfig(
    rawStatus,
    effectiveConfStatus,
    booking?.id,
    booking?.movement_status,
  );
  const currentStepIdx = getStageStepIndex(
    stageConfig.id,
    effectiveConfStatus,
    booking?.id,
    booking?.movement_status,
  );
  const nextStage = getNextLifecycleStage(
    stageConfig.id,
    effectiveConfStatus,
    booking?.id,
    booking?.movement_status,
  );

  // Notes state
  const [noteText, setNoteText] = useState(booking?.notes || "");
  const [isEditingNote, setIsEditingNote] = useState(false);

  useEffect(() => {
    setNoteText(booking?.notes || "");
  }, [booking?.notes]);

  // Important Dates editing state
  const [isEditingDates, setIsEditingDates] = useState(false);
  const [editEtd, setEditEtd] = useState("");
  const [editEta, setEditEta] = useState("");
  const [isSavingDates, setIsSavingDates] = useState(false);

  const handleOpenDateEditor = () => {
    const rawEtd = booking?.etd;
    const rawEta = booking?.eta;
    const cleanEtd = rawEtd ? new Date(rawEtd).toISOString().slice(0, 10) : "";
    const cleanEta = rawEta ? new Date(rawEta).toISOString().slice(0, 10) : "";
    setEditEtd(cleanEtd);
    setEditEta(cleanEta);
    setIsEditingDates(true);
  };

  const handleSaveDates = async () => {
    if (!booking?.id && !effectiveMovementRef) return;
    setIsSavingDates(true);
    try {
      const updates: Record<string, unknown> = {
        etd: editEtd || null,
        eta: editEta || null,
        updated_at: new Date().toISOString(),
      };

      // Call Server API
      await fetch("/api/bookings/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking?.id || effectiveMovementRef,
          updates,
        }),
      });

      // Update Supabase if configured
      if (isSupabaseConfigured && booking?.id) {
        await supabase.from("bookings").update(updates).eq("id", booking.id);
      }

      // Update local state
      setBooking((prev) => (prev ? { ...prev, ...updates } : prev));
      if (booking?.id) {
        updateLocalBooking(booking.id, updates);
      }

      // Invalidate React Query cache
      void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["movements"] });

      // Dispatch global events and notification
      window.dispatchEvent(
        new CustomEvent("nashmia_movement_updated", {
          detail: {
            movementNumber: effectiveMovementRef,
            bookingId: booking?.id,
            updates,
          },
        }),
      );

      void notifyMovementActivity({
        bookingId: booking?.id,
        movementNumber: effectiveMovementRef,
        activity: "ETA/ETD Updated",
        details: `Updated schedule: ETD ${editEtd || "—"} / ETA ${editEta || "—"}`,
        referenceNumber: effectiveMovementRef,
        newValue: `ETD: ${editEtd || "—"}, ETA: ${editEta || "—"}`,
      });

      setIsEditingDates(false);
      toast.success("Schedule dates updated successfully", {
        description: `ETD: ${editEtd || "—"} • ETA: ${editEta || "—"}`,
      });
    } catch (err) {
      console.error("[MovementLifecycleDrawer] Error saving dates:", err);
      toast.error("Failed to update dates");
    } finally {
      setIsSavingDates(false);
    }
  };

  const handleSaveNote = async () => {
    if (!booking?.id && !effectiveMovementRef) {
      setIsEditingNote(false);
      return;
    }
    try {
      const updates = {
        notes: noteText,
        updated_at: new Date().toISOString(),
      };
      await fetch("/api/bookings/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking?.id || effectiveMovementRef,
          updates,
        }),
      });
      if (isSupabaseConfigured && booking?.id) {
        await supabase.from("bookings").update(updates).eq("id", booking.id);
      }
      if (booking?.id) {
        updateLocalBooking(booking.id, updates);
      }
      void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setIsEditingNote(false);
      toast.success("Note saved successfully");
    } catch (err) {
      console.error("[MovementLifecycleDrawer] Error saving note:", err);
      setIsEditingNote(false);
      toast.success("Note updated locally");
    }
  };

  const effectiveMovementRef =
    booking?.movement_number ||
    booking?.booking_reference ||
    (booking as { reference?: string })?.reference ||
    initialReference ||
    "—";

  const {
    documents: movementDocs,
    isLoading: isLoadingDocs,
    refreshDocuments,
    totalCount: docCount,
  } = useMovementDocuments(
    effectiveMovementRef !== "—" ? effectiveMovementRef : null,
    booking?.id || bookingId || null,
  );

  // Live synchronization across concurrent sessions and background events
  useEffect(() => {
    if (!isOpen) return;

    const handleCutOffUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<{
        movementIdentifier?: string;
        movementKey?: string;
        movementRef?: string;
        cutOffs?: MovementCutOffDates;
        cutOffDates?: MovementCutOffDates;
        bookingId?: string;
      }>;
      const d = customEvent.detail;
      const eventMovement =
        d?.movementIdentifier || d?.movementKey || d?.movementRef || d?.cutOffs?.movementNumber;
      const eventBookingId = d?.bookingId || d?.cutOffs?.bookingId;
      const matchesMovement =
        Boolean(
          eventMovement &&
          effectiveMovementRef &&
          effectiveMovementRef !== "—" &&
          eventMovement.toLowerCase() === effectiveMovementRef.toLowerCase(),
        ) || Boolean(eventBookingId && booking?.id && eventBookingId === booking.id);

      if (matchesMovement) {
        if (d?.cutOffs) {
          setMovementCutOffs(d.cutOffs);
        } else {
          const fresh = getCutOffsForMovement(effectiveMovementRef, booking);
          setMovementCutOffs(fresh);
        }
      }
    };

    const handleBookingChanged = () => {
      if (effectiveMovementRef && effectiveMovementRef !== "—") {
        void loadData();
      }
    };

    const handleDocSaved = () => {
      void refreshDocuments();
      if (effectiveMovementRef && effectiveMovementRef !== "—") {
        const fresh = getCutOffsForMovement(effectiveMovementRef, booking);
        if (fresh) setMovementCutOffs(fresh);
      }
    };

    window.addEventListener(
      "nashmia_movement_cutoff_updated",
      handleCutOffUpdated as EventListener,
    );
    window.addEventListener("nashmia:cut-off-saved", handleCutOffUpdated as EventListener);
    window.addEventListener("nashmia_bookings_updated", handleBookingChanged);
    window.addEventListener("supabase_realtime_bookings_change", handleBookingChanged);
    window.addEventListener("nashmia:document-saved", handleDocSaved);

    return () => {
      window.removeEventListener(
        "nashmia_movement_cutoff_updated",
        handleCutOffUpdated as EventListener,
      );
      window.removeEventListener("nashmia:cut-off-saved", handleCutOffUpdated as EventListener);
      window.removeEventListener("nashmia_bookings_updated", handleBookingChanged);
      window.removeEventListener("supabase_realtime_bookings_change", handleBookingChanged);
      window.removeEventListener("nashmia:document-saved", handleDocSaved);
    };
  }, [isOpen, effectiveMovementRef, booking, loadData, refreshDocuments]);

  const originPort =
    booking?.origin_port?.trim() ||
    booking?.origin?.trim() ||
    (booking as { polName?: string })?.polName?.trim() ||
    "Pending";
  const destinationPort =
    booking?.destination_port?.trim() ||
    booking?.destination?.trim() ||
    (booking as { podName?: string })?.podName?.trim() ||
    "Pending";
  const rawVessel =
    booking?.vessel_name?.trim() ||
    (booking as { vessel?: string })?.vessel?.trim() ||
    (booking as { vesselName?: string })?.vesselName?.trim();
  const vesselName =
    rawVessel &&
    rawVessel.toUpperCase() !== "TBD" &&
    rawVessel.toUpperCase() !== "PENDING ALLOCATION"
      ? rawVessel
      : "Pending";
  const modeName = "Ocean Freight";

  let buyerName =
    (booking?.buyer as { company_name?: string } | null)?.company_name ||
    (booking?.buyer as { name?: string } | null)?.name ||
    (booking as { buyerName?: string })?.buyerName ||
    (booking as { buyer_name?: string })?.buyer_name ||
    (booking as { buyer?: string })?.buyer ||
    (booking as { customer_name?: string })?.customer_name ||
    "";

  if (!buyerName && booking?.buyer_id) {
    const found = getLocalBuyers().find((b) => b.id === booking.buyer_id);
    if (found) buyerName = found.name || found.company || "";
  }
  if (!buyerName) buyerName = "—";

  let supplierName =
    (booking?.supplier as { company_name?: string } | null)?.company_name ||
    (booking?.supplier as { name?: string } | null)?.name ||
    (booking as { supplierName?: string })?.supplierName ||
    (booking as { supplier_name?: string })?.supplier_name ||
    (booking as { supplier_company?: string })?.supplier_company ||
    (booking as { supplier?: string })?.supplier ||
    "";

  if (!supplierName && booking?.supplier_id) {
    const found = getLocalSuppliers().find((s) => s.id === booking.supplier_id);
    if (found) supplierName = found.name || found.companyName || "";
  }
  if (!supplierName) supplierName = "—";

  const forwarderName =
    (booking?.forwarder as { company_name?: string } | null)?.company_name ||
    (booking?.forwarder as { name?: string } | null)?.name ||
    (booking as { forwarderName?: string })?.forwarderName ||
    (booking as { forwarder_name?: string })?.forwarder_name ||
    ((booking?.confirmation_details as Record<string, unknown>)
      ?.confirmed_forwarder_name as string) ||
    (booking as { forwarder_company?: string })?.forwarder_company ||
    (booking?.shipping_line as { name?: string } | null)?.name ||
    (booking as { forwarder?: string })?.forwarder ||
    "Pending";

  const pickupAddress =
    ((booking?.confirmation_details as Record<string, unknown>)?.pickup_address as string) ||
    (booking as { pickupAddress?: string })?.pickupAddress ||
    null;
  const pickupDate =
    ((booking?.confirmation_details as Record<string, unknown>)?.pickup_date as string) ||
    booking?.loading_date ||
    null;
  const agreedRate =
    booking?.rate_amount ||
    ((booking?.confirmation_details as Record<string, unknown>)?.agreed_rate as number) ||
    null;
  const agreedCurrency =
    booking?.currency ||
    ((booking?.confirmation_details as Record<string, unknown>)?.currency as string) ||
    "USD";

  const etdFormatted =
    booking?.etd && !isNaN(new Date(booking.etd).getTime())
      ? new Date(booking.etd).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "Pending";

  const etaFormatted =
    booking?.eta && !isNaN(new Date(booking.eta).getTime())
      ? `~ ${new Date(booking.eta).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}`
      : "Pending";

  // Handle stage advancement
  const handleAdvanceStage = async (targetStage?: LifecycleStageConfig) => {
    const nextToApply = targetStage || nextStage;
    if (!nextToApply) {
      toast.info("Movement has reached final delivery milestone");
      return;
    }

    if (isUpdating || isUpdatingRef.current) return;
    isUpdatingRef.current = true;
    setIsUpdating(true);

    const currentBooking = booking || buildFallbackBooking(effectiveMovementRef);
    const loc = advanceLocation.trim() || nextToApply.locationDefault;
    const desc = advanceNotes.trim() || nextToApply.description;

    const newConfStatus =
      nextToApply.id === "Booking Confirmed"
        ? "CONFIRMED"
        : nextToApply.id === "Booking Requested"
          ? "PENDING"
          : currentBooking.confirmation_status || "CONFIRMED";

    const newMovementStatus = toDbMovementStatus(nextToApply.id);

    const existingConf = (currentBooking.confirmation_details as Record<string, unknown>) || {};
    const updatedConfirmationDetails = {
      ...existingConf,
      current_stage: nextToApply.id,
      lifecycle_stage: nextToApply.id,
      movement_status: newMovementStatus,
    };

    const optimisticBooking: FullBookingRecord = {
      ...currentBooking,
      status: nextToApply.id,
      movement_status: newMovementStatus,
      confirmation_status: newConfStatus,
      is_movement_confirmed: newConfStatus === "CONFIRMED",
      confirmed_at:
        nextToApply.id === "Booking Confirmed"
          ? currentBooking.confirmed_at || new Date().toISOString()
          : currentBooking.confirmed_at,
      confirmation_details: updatedConfirmationDetails,
    };
    setBooking(optimisticBooking);

    // Optimistically update timeline events
    const newEvent: BookingEventRow = {
      id: `evt-stage-${Date.now()}`,
      booking_id: currentBooking.id,
      event_type: nextToApply.label,
      event_date: new Date().toISOString(),
      location: loc,
      description: desc || `Status updated to ${nextToApply.label}`,
      created_at: new Date().toISOString(),
    };
    setEvents((prev) => [newEvent, ...prev.filter((e) => e.event_type !== nextToApply.label)]);

    // Persist locally for instant dashboard feedback
    saveLocalBookings([optimisticBooking]);
    updateLocalBooking(currentBooking.id, {
      status: nextToApply.id,
      movement_status: newMovementStatus,
      confirmation_status: newConfStatus,
      is_movement_confirmed: newConfStatus === "CONFIRMED",
      confirmation_details: updatedConfirmationDetails,
    });
    window.dispatchEvent(
      new CustomEvent("nashmia_bookings_updated", {
        detail: { updated: true, id: currentBooking.id, booking: optimisticBooking },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("nashmia_booking_status_updated", {
        detail: {
          bookingId: currentBooking.id,
          status: nextToApply.id,
          movement_status: newMovementStatus,
          movementStatus: newMovementStatus,
          booking: optimisticBooking,
        },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("nashmia_movement_status_updated", {
        detail: {
          bookingId: currentBooking.id,
          movementNumber: currentBooking.movement_number,
          status: nextToApply.id,
          movement_status: newMovementStatus,
          movementStatus: newMovementStatus,
          booking: optimisticBooking,
        },
      }),
    );

    queryClient.setQueriesData<FullBookingRecord[]>({ queryKey: ["dashboard-bookings"] }, (old) => {
      if (!old) return [optimisticBooking];
      return old.map((b) =>
        b.id === optimisticBooking.id ||
        (b.movement_number && b.movement_number === optimisticBooking.movement_number) ||
        (b.booking_reference && b.booking_reference === optimisticBooking.booking_reference)
          ? optimisticBooking
          : b,
      );
    });

    setIsUpdating(true);
    try {
      if (isConfigured) {
        await updateBookingStatusInSupabase(currentBooking.id, userId, nextToApply.id, loc, desc, {
          movement_status: newMovementStatus,
          confirmation_status: newConfStatus,
          confirmation_details: updatedConfirmationDetails,
        });
      }

      toast.success(`Milestone updated: ${nextToApply.label}`, {
        description: `Location: ${loc}`,
      });

      void notifyMovementActivity({
        bookingId: currentBooking.id,
        movementNumber: effectiveMovementRef,
        activity: "Movement Stage Updated",
        details: `Stage updated to ${nextToApply.label}${loc ? ` (${loc})` : ""}`,
        previousValue: stageConfig.label,
        newValue: nextToApply.label,
        updatedBy: userId || "Operations",
        referenceNumber: effectiveMovementRef,
      });

      setAdvanceNotes("");
      onMovementUpdated?.();
      void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["booking-requests"] });
      void queryClient.invalidateQueries({ queryKey: ["movements"] });
    } catch (err) {
      console.warn("[MovementLifecycleDrawer] Advance server notice, kept in local state:", err);
      toast.success(`Milestone updated: ${nextToApply.label}`);
    } finally {
      isUpdatingRef.current = false;
      setIsUpdating(false);
    }
  };

  // Add container
  const handleAddContainer = async () => {
    if (isAddingContainer || isAddingContainerRef.current) return;

    const cleanNum = newContainerNum.trim().toUpperCase();
    if (!cleanNum) {
      toast.error("Container number is required");
      return;
    }

    // Check duplicate locally
    if (containers.some((c) => c.container_number?.trim().toUpperCase() === cleanNum)) {
      toast.error(`Container ${cleanNum} is already assigned to this movement`);
      return;
    }

    const currentBookingId = booking?.id || bookingId || initialReference;
    if (!currentBookingId) {
      toast.error("No active movement selected");
      return;
    }

    isAddingContainerRef.current = true;
    setIsAddingContainer(true);
    try {
      const saved = await insertBookingContainerInSupabase(currentBookingId, {
        containerNumber: cleanNum,
        sealNumber: newSealNum.trim().toUpperCase() || undefined,
        weight: Number(newWeight) || 24500,
        containerSize: newSize,
        containerType: newType,
        status: "Allocated",
        organizationId: organizationId || null,
      });

      // Update state with returned confirmed database record
      setContainers((prev) => [...prev, saved]);

      // Add corresponding local event
      const nowIso = new Date().toISOString();
      const localEvent: BookingEventRow = {
        id: `evt-${Date.now()}`,
        booking_id: saved.booking_id,
        container_id: saved.id,
        event_type: "Container Added",
        title: `Container Registered: ${saved.container_number}`,
        description: `Container ${saved.container_number} (${saved.container_size} ${saved.container_type}) registered to movement ledger.`,
        location: booking?.origin_port || booking?.origin || "Origin Port",
        event_date: nowIso,
        occurred_at: nowIso,
        payload: {
          container_id: saved.id,
          container_number: saved.container_number,
          seal_number: saved.seal_number,
          weight: saved.weight,
        },
        created_at: nowIso,
        created_by: userId || null,
      };
      setEvents((prev) => [localEvent, ...prev]);

      // Close and clear form
      setShowAddContainer(false);
      setNewContainerNum("");
      setNewSealNum("");
      setNewWeight("24500");
      toast.success(`Container ${saved.container_number} saved to database`);

      void notifyMovementActivity({
        bookingId: saved.booking_id,
        movementNumber: effectiveMovementRef,
        activity: "Movement Details Updated",
        details: `Container registered: ${saved.container_number} (${saved.container_size} ${saved.container_type}, ${saved.weight} kg, Seal: ${saved.seal_number || "None"})`,
        newValue: saved.container_number,
        updatedBy: userId || "Operations",
        referenceNumber: effectiveMovementRef,
      });

      // Invalidate queries for instant app-wide synchronization
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking-detail"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
      onMovementUpdated?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg || "Failed to save container");
    } finally {
      isAddingContainerRef.current = false;
      setIsAddingContainer(false);
    }
  };

  // Start tracking handler
  const handleStartTracking = async (container: BookingContainerRow) => {
    if (!container.id && !container.container_number) return;
    const targetKey = container.id || container.container_number || "";
    setTrackingLoadingId(targetKey);

    try {
      const res = await startContainerTracking({
        containerId: container.id,
        containerNumber: container.container_number || undefined,
        bookingId: booking?.id || bookingId || undefined,
        movementReference: effectiveMovementRef,
      });

      if (res.success) {
        if (res.event) {
          setEvents((prev) => [
            res.event as BookingEventRow,
            ...prev.filter((e) => e.id !== res.event!.id),
          ]);
        }
        if (res.isProviderConnected) {
          toast.success(`Live tracking active for ${container.container_number || "container"}`);
        } else {
          toast.info(
            `Tracking registered in database for ${container.container_number}. External tracking provider integration is not yet connected (awaiting provider credentials).`,
            { duration: 6000 },
          );
        }
        queryClient.invalidateQueries({ queryKey: ["bookings"] });
        queryClient.invalidateQueries({ queryKey: ["booking-detail"] });
      } else {
        toast.error(res.message || "Failed to initialize tracking");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg || "Tracking initialization failed");
    } finally {
      setTrackingLoadingId(null);
    }
  };

  // Save container edit
  const handleSaveContainerEdit = async (containerId: string) => {
    setContainers((prev) =>
      prev.map((c) =>
        c.id === containerId
          ? {
              ...c,
              container_number: editContainerNum.trim().toUpperCase() || c.container_number,
              seal_number: editSealNum.trim().toUpperCase() || c.seal_number,
              weight: Number(editWeight) || c.weight,
              status: editStatus,
            }
          : c,
      ),
    );
    setEditingContainerId(null);
    toast.success("Container specifications updated");

    void notifyMovementActivity({
      bookingId: booking?.id || bookingId || undefined,
      movementNumber: effectiveMovementRef,
      activity: "Movement Details Updated",
      details: `Container ${editContainerNum || containerId} updated: Status=${editStatus}, Seal=${editSealNum || "N/A"}, Weight=${editWeight}kg`,
      updatedBy: userId || "Operations",
      referenceNumber: effectiveMovementRef,
    });

    if (isConfigured) {
      try {
        await updateBookingContainerInSupabase(containerId, {
          container_number: editContainerNum.trim().toUpperCase(),
          seal_number: editSealNum.trim().toUpperCase(),
          weight: Number(editWeight) || 24500,
          status: editStatus,
        });
        queryClient.invalidateQueries({ queryKey: ["bookings"] });
      } catch (err) {
        console.warn("Supabase container update deferred to local state:", err);
      }
    }
    onMovementUpdated?.();
  };

  // Delete container
  const handleDeleteContainer = async (containerId: string) => {
    if (isDeletingContainerRef.current) return;
    isDeletingContainerRef.current = true;
    try {
      await deleteBookingContainerFromSupabase(containerId);
      setContainers((prev) => prev.filter((c) => c.id !== containerId));
      toast.success("Container removed from booking");
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking-detail"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
      onMovementUpdated?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg || "Failed to remove container");
    } finally {
      isDeletingContainerRef.current = false;
    }
  };

  // Add custom event
  const handleAddCustomEvent = async () => {
    if (!customEventText.trim() || isAddingEventRef.current) return;
    isAddingEventRef.current = true;
    const currentBookingId = booking?.id || `mov-${Date.now()}`;
    const loc = customEventLocation.trim() || "Terminal Hub";

    const fakeEvt: BookingEventRow = {
      id: `evt-${Date.now()}`,
      booking_id: currentBookingId,
      event_type: stageConfig.label,
      event_date: new Date().toISOString(),
      location: loc,
      description: customEventText.trim(),
      created_at: new Date().toISOString(),
    };
    setEvents((prev) => [fakeEvt, ...prev]);
    setCustomEventText("");
    setCustomEventLocation("");
    toast.success("Timeline event logged");

    if (isConfigured) {
      try {
        await addBookingEventInSupabase(
          currentBookingId,
          stageConfig.label,
          loc,
          customEventText.trim(),
        );
      } catch (err) {
        console.warn("Supabase event log deferred to local state:", err);
      } finally {
        isAddingEventRef.current = false;
      }
    } else {
      isAddingEventRef.current = false;
    }
  };

  const mapCutoffTypeToField = (cutoffTypeLabel: string): keyof MovementCutOffDates => {
    const norm = normalizeCutoffType(cutoffTypeLabel);
    if (norm === "SI_CUTOFF") return "siCutoff";
    if (norm === "VGM_CUTOFF") return "vgmCutoff";
    if (norm === "PORT_CUTOFF") return "portCutoff";
    if (norm === "GATE_CUTOFF") return "gateCutoff";
    if (norm === "CARGO_CUTOFF") return "cargoCutoff";
    if (norm === "DOC_CUTOFF") return "docCutoff";
    if (norm === "CY_CUTOFF") return "cyCutoff";
    if (norm === "TERMINAL_CUTOFF") return "terminalCutoff";
    if (norm === "CLOSING_DATE") return "closingDate";
    return "cutoffDate";
  };

  const handleSaveCutOffDeadline = async () => {
    const cleanDateTime = newCutOffDateTime.trim();
    if (!cleanDateTime) {
      toast.error("Please provide a date and time for the cut-off deadline.");
      return;
    }
    if (!effectiveMovementRef || effectiveMovementRef === "—") {
      toast.error("Movement reference not loaded yet.");
      return;
    }

    setIsSavingCutOff(true);
    try {
      const existingDeadlines = movementCutOffs?.deadlines || [];
      const existingMatch = existingDeadlines.find(
        (d) => normalizeCutoffType(d.type || d.cutoffType) === normalizeCutoffType(newCutOffType),
      );
      const previousDeadlineValue =
        editingCutOffPrevValue || existingMatch?.dateTime || existingMatch?.cutoffDate || undefined;

      const updatedDeadlines: MovementCutOffDeadline[] = [
        ...existingDeadlines.filter(
          (d) => normalizeCutoffType(d.type || d.cutoffType) !== normalizeCutoffType(newCutOffType),
        ),
        {
          type: newCutOffType,
          cutoffType: newCutOffType,
          dateTime: cleanDateTime,
          cutoffDate: cleanDateTime,
          date: cleanDateTime.split(" ")[0] || "",
          time: cleanDateTime.split(" ").slice(1).join(" ") || "",
          in: "Active",
          requiresManualReview: false,
          requires_manual_review: false,
          reviewStatus: "MANUALLY_VERIFIED",
          review_status: "MANUALLY_VERIFIED",
          reviewReason: null,
          review_reason: null,
        },
      ];

      const canonicalField = mapCutoffTypeToField(newCutOffType);
      const updatedDates: MovementCutOffDates = {
        ...(movementCutOffs || {}),
        [canonicalField]: cleanDateTime,
        cutoffType: newCutOffType,
        cutoffDate: cleanDateTime,
        detectedCutOffDate: cleanDateTime,
        hasCutOffDate: true,
        deadlines: updatedDeadlines,
        isManuallyVerified: true,
        manuallyVerifiedBy: userId || "Operations",
        reviewStatus: "MANUALLY_VERIFIED",
        requiresManualReview: false,
        hasAmbiguousDates: false,
        extractionStatus: "COMPLETED",
      };

      const saved = await saveCutOffsForMovement(effectiveMovementRef, updatedDates, booking?.id);

      // Persist authoritative amendment + server notification + cache invalidation
      try {
        await fetch("/api/cut-offs/manual-update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            movementNumber: effectiveMovementRef,
            bookingId: booking?.id || undefined,
            cutoffType: newCutOffType,
            newDeadline: cleanDateTime,
            previousDeadline: previousDeadlineValue,
            updatedBy: userId || "Operations",
          }),
        });
      } catch (apiErr) {
        console.warn("[MovementLifecycleDrawer] /api/cut-offs/manual-update notice:", apiErr);
      }

      setMovementCutOffs(saved);
      setBooking((prev) =>
        prev
          ? {
              ...prev,
              cut_off_dates: saved as unknown as FullBookingRecord["cut_off_dates"],
              cut_off_deadlines:
                saved.deadlines as unknown as FullBookingRecord["cut_off_deadlines"],
            }
          : prev,
      );

      void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["movements"] });

      toast.success(
        `${newCutOffType} saved and manually verified for movement ${effectiveMovementRef}`,
      );

      void notifyMovementActivity({
        bookingId: booking?.id || undefined,
        movementNumber: effectiveMovementRef,
        activity: "Cut-off Updates",
        details: previousDeadlineValue
          ? `${newCutOffType} updated from ${previousDeadlineValue} to ${cleanDateTime}`
          : `${newCutOffType} scheduled: ${cleanDateTime}`,
        previousValue: previousDeadlineValue,
        newValue: cleanDateTime,
        updatedBy: userId || "Operations",
        referenceNumber: effectiveMovementRef,
      });

      setNewCutOffDateTime("");
      setEditingCutOffPrevValue(null);
      setShowAddCutOff(false);
    } catch (err) {
      console.error("[MovementLifecycleDrawer] Failed to save cut-off deadline:", err);
      toast.error("Failed to save cut-off deadline");
    } finally {
      setIsSavingCutOff(false);
    }
  };

  const handleVerifyCutOff = async (dl: MovementCutOffDeadline) => {
    if (!effectiveMovementRef || effectiveMovementRef === "—") return;

    const existingDeadlines = movementCutOffs?.deadlines || [];
    const updatedDeadlines = existingDeadlines.map((d) =>
      normalizeCutoffType(d.type || d.cutoffType) === normalizeCutoffType(dl.type || dl.cutoffType)
        ? {
            ...d,
            requiresManualReview: false,
            requires_manual_review: false,
            isAmbiguous: false,
            is_ambiguous: false,
            reviewStatus: "MANUALLY_VERIFIED",
            review_status: "MANUALLY_VERIFIED",
            reviewReason: null,
            review_reason: null,
          }
        : d,
    );

    const anyStillNeedsReview = updatedDeadlines.some((d) => Boolean(d.requiresManualReview));
    const dlDate = dl.dateTime || dl.cutoffDate || `${dl.date || ""} ${dl.time || ""}`.trim();

    const updatedDates: MovementCutOffDates = {
      ...(movementCutOffs || {}),
      deadlines: updatedDeadlines,
      isManuallyVerified: true,
      manuallyVerifiedBy: userId || "Operations",
      reviewStatus: anyStillNeedsReview ? "NEEDS_REVIEW" : "MANUALLY_VERIFIED",
      requiresManualReview: anyStillNeedsReview,
      hasAmbiguousDates: anyStillNeedsReview,
      extractionStatus: "COMPLETED",
    };

    const saved = await saveCutOffsForMovement(effectiveMovementRef, updatedDates, booking?.id);
    setMovementCutOffs(saved);
    setBooking((prev) =>
      prev
        ? {
            ...prev,
            cut_off_dates: saved as unknown as FullBookingRecord["cut_off_dates"],
            cut_off_deadlines: saved.deadlines as unknown as FullBookingRecord["cut_off_deadlines"],
          }
        : prev,
    );

    try {
      await fetch("/api/cut-offs/manual-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movementNumber: effectiveMovementRef,
          bookingId: booking?.id || undefined,
          cutoffType: dl.type,
          newDeadline: dlDate,
          previousDeadline: dlDate,
          updatedBy: userId || "Operations",
        }),
      });
    } catch {
      // ignore fallback network issue
    }

    void queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
    void queryClient.invalidateQueries({ queryKey: ["bookings"] });
    void queryClient.invalidateQueries({ queryKey: ["movements"] });

    toast.success(`${dl.type} manually verified and confirmed.`);

    void notifyMovementActivity({
      bookingId: booking?.id || undefined,
      movementNumber: effectiveMovementRef,
      activity: "Cut-off Updates",
      details: `${dl.type} manually verified for movement`,
      newValue: "Verified",
      updatedBy: userId || "Operations",
      referenceNumber: effectiveMovementRef,
    });
  };

  const handleCopyReference = () => {
    navigator.clipboard.writeText(effectiveMovementRef);
    setCopiedRef(true);
    toast.success(`Copied ${effectiveMovementRef} to clipboard`);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const totalVGM = containers.reduce((acc, c) => acc + (Number(c.weight) || 24500), 0);

  if (!isOpen) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="region"
      aria-label="Movement Details Modal Backdrop"
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 overflow-y-auto"
    >
      {/* Clean Minimal Backdrop */}
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-black/50 dark:bg-black/75 animate-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Main Dialog Window — Minimal UI */}
      <div
        ref={setSheetElementRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="movement-modal-title"
        className={cn(
          "relative z-10 w-full max-w-6xl bg-white dark:bg-[#111318] border border-slate-200/90 dark:border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden transition-shadow overscroll-y-contain outline-none",
          // Mobile bottom sheet:
          "max-h-[92dvh] rounded-t-[28px] rounded-b-none my-0 overflow-y-auto overflow-x-hidden animate-sheet-mobile",
          // Desktop / Tablet dialog:
          "sm:animate-modal-card sm:rounded-2xl sm:max-h-[92vh] sm:my-auto",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= TOP HEADER ================= */}
        <div
          data-sheet-header="true"
          className="border-b border-slate-200/80 dark:border-white/10 px-5 sm:px-7 pt-2 sm:pt-5 pb-3.5 bg-white dark:bg-[#111318] shrink-0"
        >
          {/* Mobile Drag Handle with wide touch target and active feedback */}
          <div
            ref={setSheetHandleRef}
            data-swipe-handle="true"
            className="group mx-auto mb-1.5 flex h-8 w-full cursor-grab touch-none items-center justify-center sm:hidden active:cursor-grabbing select-none"
            aria-label="Drag down to dismiss"
          >
            <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-zinc-600 transition-[width,background-color] duration-150 group-hover:bg-slate-400 dark:group-hover:bg-zinc-500 group-active:w-14 group-active:bg-slate-500 dark:group-active:bg-zinc-400" />
          </div>
          <div className="flex items-center justify-between gap-4">
            {/* Left Identifier with Minimal Monochrome Icon */}
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                <Ship className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2
                    id="movement-modal-title"
                    className="text-[17px] font-bold tracking-tight text-slate-950 dark:text-white font-mono tabular-nums truncate"
                  >
                    {effectiveMovementRef}
                  </h2>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    title="Copy Reference"
                    className="inline-flex size-6 items-center justify-center rounded-md bg-slate-100 dark:bg-[#161922] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {copiedRef ? (
                      <CheckCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </button>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11.5px] font-medium",
                      isConfirmed
                        ? "bg-emerald-50/80 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                        : "bg-slate-100 dark:bg-[#161922] border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-zinc-300",
                    )}
                  >
                    {isConfirmed && (
                      <Check className="size-3 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
                    )}
                    {isConfirmed ? "Confirmed" : stageConfig.label}
                  </span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-slate-500 dark:text-zinc-400 truncate font-normal">
                  {originPort} → {destinationPort} · Vessel {vesselName}
                </p>
              </div>
            </div>

            {/* Right Action Close Button */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid size-8.5 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* ================= MINIMAL WHITE NAVIGATION BAR ================= */}
          <div className="mt-4 flex items-center gap-1 p-1 bg-white dark:bg-[#161922] rounded-xl overflow-x-auto no-scrollbar border border-slate-200/80 dark:border-white/10">
            {[
              { id: "overview", label: "Overview", count: null },
              { id: "milestones", label: "Milestones", count: 5 },
              { id: "containers", label: "Containers", count: containers.length },
              {
                id: "cutoffs",
                label: "Cut-Offs",
                count: movementCutOffs?.deadlines?.length || 0,
              },
              { id: "documents", label: "Documents", count: docCount },
              { id: "audit", label: "Audit Log", count: events.length },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as DrawerTab)}
                  className={cn(
                    "px-4 py-1.5 text-[12.5px] rounded-lg transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 font-medium shrink-0",
                    isActive
                      ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-semibold"
                      : "bg-white dark:bg-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white",
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count !== null && (
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.2 text-[11px] font-semibold tabular-nums transition-colors",
                        isActive
                          ? "bg-white/15 dark:bg-slate-950/15 text-white dark:text-slate-950"
                          : "bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-300",
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ================= MAIN CONTENT AREA ================= */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5 bg-white dark:bg-[#0D1017]">
          {isLoading && !booking ? (
            <div className="space-y-5 animate-pulse">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-8 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 h-[230px] space-y-4">
                      <div className="h-4 w-36 bg-slate-200 dark:bg-white/10 rounded-md" />
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div className="h-10 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
                        <div className="h-10 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
                        <div className="h-10 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
                        <div className="h-10 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 h-[230px] space-y-4">
                      <div className="h-4 w-32 bg-slate-200 dark:bg-white/10 rounded-md" />
                      <div className="h-14 bg-slate-100 dark:bg-white/[0.06] rounded-xl" />
                      <div className="h-10 bg-slate-100 dark:bg-white/[0.06] rounded-lg mt-6" />
                    </div>
                  </div>
                  <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 h-[160px] space-y-3">
                    <div className="h-4 w-44 bg-slate-200 dark:bg-white/10 rounded-md" />
                    <div className="h-12 bg-slate-100 dark:bg-white/[0.06] rounded-xl" />
                  </div>
                </div>
                <div className="lg:col-span-4 space-y-5">
                  <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 h-[240px] space-y-3">
                    <div className="h-4 w-36 bg-slate-200 dark:bg-white/10 rounded-md" />
                    <div className="h-24 bg-slate-100 dark:bg-white/[0.06] rounded-xl" />
                    <div className="h-9 bg-slate-100 dark:bg-white/[0.06] rounded-xl" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* ================= TAB 1: OVERVIEW ================= */}
              {activeTab === "overview" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-in fade-in-50 duration-150">
                  {/* Left / Center Section (8 cols) */}
                  <div className="lg:col-span-8 space-y-5">
                    {/* Row 1: Shipment Details + Booking Status */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Card 1: Shipment Details */}
                      <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Ship className="size-4 text-slate-700 dark:text-zinc-300" />
                              <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                                Shipment Details
                              </h3>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#161922] border border-slate-200/70 dark:border-white/10 text-slate-700 dark:text-zinc-300 text-[11px] font-medium whitespace-nowrap shrink-0">
                              <Ship className="size-3 text-slate-500 dark:text-zinc-400" />
                              {modeName}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-y-4 gap-x-3 pt-5">
                            {/* Booking No. */}
                            <div className="flex items-start gap-2.5">
                              <div className="grid size-7 place-items-center rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-100 dark:border-white/10 text-slate-400 dark:text-zinc-400 mt-0.5 shrink-0">
                                <FileText className="size-3.5" />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  Booking No.
                                </span>
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white font-mono tabular-nums tracking-tight block truncate">
                                  {effectiveMovementRef}
                                </span>
                              </div>
                            </div>

                            {/* Vessel */}
                            <div className="flex items-start gap-2.5">
                              <div className="grid size-7 place-items-center rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-100 dark:border-white/10 text-slate-400 dark:text-zinc-400 mt-0.5 shrink-0">
                                <Ship className="size-3.5" />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  Vessel
                                </span>
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white block truncate">
                                  {vesselName}
                                </span>
                              </div>
                            </div>

                            {/* Origin */}
                            <div className="flex items-start gap-2.5">
                              <div className="grid size-7 place-items-center rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-100 dark:border-white/10 text-slate-400 dark:text-zinc-400 mt-0.5 shrink-0">
                                <MapPin className="size-3.5" />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  Origin (POL)
                                </span>
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white block">
                                  {originPort === "Pending" ? (
                                    <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200/60 dark:border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                      Pending
                                    </span>
                                  ) : (
                                    originPort
                                  )}
                                </span>
                              </div>
                            </div>

                            {/* Destination */}
                            <div className="flex items-start gap-2.5">
                              <div className="grid size-7 place-items-center rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-100 dark:border-white/10 text-slate-400 dark:text-zinc-400 mt-0.5 shrink-0">
                                <MapPin className="size-3.5" />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  Destination (POD)
                                </span>
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white block">
                                  {destinationPort === "Pending" ? (
                                    <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200/60 dark:border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                      Pending
                                    </span>
                                  ) : (
                                    destinationPort
                                  )}
                                </span>
                              </div>
                            </div>

                            {/* ETD */}
                            <div className="flex items-start gap-2.5">
                              <div className="grid size-7 place-items-center rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-100 dark:border-white/10 text-slate-400 dark:text-zinc-400 mt-0.5 shrink-0">
                                <Calendar className="size-3.5" />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  ETD
                                </span>
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white tabular-nums block">
                                  {etdFormatted}
                                </span>
                              </div>
                            </div>

                            {/* Mode */}
                            <div className="flex items-start gap-2.5">
                              <div className="grid size-7 place-items-center rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-100 dark:border-white/10 text-slate-400 dark:text-zinc-400 mt-0.5 shrink-0">
                                <Waves className="size-3.5" />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  Mode
                                </span>
                                <span className="text-[13px] font-bold text-slate-900 dark:text-white block">
                                  {modeName}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card 2: Booking Status */}
                      <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <div className="grid size-5.5 place-items-center rounded-md bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                              <Check className="size-3 stroke-[3]" />
                            </div>
                            <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                              Booking Status
                            </h3>
                          </div>

                          {/* Status Highlight Box */}
                          <div className="mt-4 rounded-xl bg-slate-50 dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 p-3.5 flex items-start gap-3">
                            <div className="grid size-5 place-items-center rounded-md bg-emerald-600 text-white shrink-0 mt-0.5">
                              <Check className="size-3 stroke-[3]" />
                            </div>
                            <div>
                              <p className="text-[12.5px] font-bold text-slate-950 dark:text-white">
                                {stageConfig.label} Active
                              </p>
                              <p className="text-[11.5px] text-slate-600 dark:text-zinc-400 leading-relaxed mt-0.5 tabular-nums">
                                {stageConfig.description} (Stage {stageConfig.stepNumber} of{" "}
                                {LIFECYCLE_STAGES.length})
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Minimal Stepper Progress */}
                        <div className="pt-5 pb-1">
                          <div className="flex items-center justify-between relative px-2">
                            {/* Step 1: Booking */}
                            <div className="flex flex-col items-center relative z-10">
                              {currentStepIdx >= 1 ? (
                                <div className="grid size-6 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                                  <Check className="size-3 stroke-[3]" />
                                </div>
                              ) : (
                                <div className="grid size-6 place-items-center rounded-full border-2 border-slate-950 dark:border-white bg-white dark:bg-[#111318]">
                                  <div className="size-2 rounded-full bg-slate-950 dark:bg-white" />
                                </div>
                              )}
                              <span
                                className={cn(
                                  "text-[11px] font-semibold mt-2 whitespace-nowrap",
                                  currentStepIdx >= 1
                                    ? "text-slate-900 dark:text-zinc-100"
                                    : "text-slate-950 dark:text-white",
                                )}
                              >
                                Booking
                              </span>
                            </div>

                            <div
                              className={cn(
                                "flex-1 h-px -mt-5 transition-colors",
                                currentStepIdx >= 1
                                  ? "bg-slate-900 dark:bg-white/60"
                                  : "bg-slate-200 dark:bg-white/10",
                              )}
                            />

                            {/* Step 2: Documentation */}
                            <div className="flex flex-col items-center relative z-10">
                              {currentStepIdx >= 4 ? (
                                <div className="grid size-6 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                                  <Check className="size-3 stroke-[3]" />
                                </div>
                              ) : currentStepIdx >= 1 ? (
                                <div className="grid size-6 place-items-center rounded-full border-2 border-slate-950 dark:border-white bg-white dark:bg-[#111318]">
                                  <div className="size-2 rounded-full bg-slate-950 dark:bg-white" />
                                </div>
                              ) : (
                                <div className="size-6 rounded-full border border-slate-300 dark:border-white/20 bg-white dark:bg-[#111318]" />
                              )}
                              <span
                                className={cn(
                                  "text-[11px] font-semibold mt-2 whitespace-nowrap",
                                  currentStepIdx >= 4
                                    ? "text-slate-900 dark:text-zinc-100"
                                    : currentStepIdx >= 1
                                      ? "text-slate-950 dark:text-white"
                                      : "text-slate-400 dark:text-zinc-500",
                                )}
                              >
                                Documentation
                              </span>
                            </div>

                            <div
                              className={cn(
                                "flex-1 h-px -mt-5 transition-colors",
                                currentStepIdx >= 4
                                  ? "bg-slate-900 dark:bg-white/60"
                                  : "bg-slate-200 dark:bg-white/10",
                              )}
                            />

                            {/* Step 3: In Transit */}
                            <div className="flex flex-col items-center relative z-10">
                              {currentStepIdx >= 7 ? (
                                <div className="grid size-6 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                                  <Check className="size-3 stroke-[3]" />
                                </div>
                              ) : currentStepIdx >= 5 ? (
                                <div className="grid size-6 place-items-center rounded-full border-2 border-slate-950 dark:border-white bg-white dark:bg-[#111318]">
                                  <div className="size-2 rounded-full bg-slate-950 dark:bg-white" />
                                </div>
                              ) : (
                                <div className="size-6 rounded-full border border-slate-300 dark:border-white/20 bg-white dark:bg-[#111318]" />
                              )}
                              <span
                                className={cn(
                                  "text-[11px] font-semibold mt-2 whitespace-nowrap",
                                  currentStepIdx >= 7
                                    ? "text-slate-900 dark:text-zinc-100"
                                    : currentStepIdx >= 5
                                      ? "text-slate-950 dark:text-white"
                                      : "text-slate-400 dark:text-zinc-500",
                                )}
                              >
                                In Transit
                              </span>
                            </div>

                            <div
                              className={cn(
                                "flex-1 h-px -mt-5 transition-colors",
                                currentStepIdx >= 7
                                  ? "bg-slate-900 dark:bg-white/60"
                                  : "bg-slate-200 dark:bg-white/10",
                              )}
                            />

                            {/* Step 4: Arrived */}
                            <div className="flex flex-col items-center relative z-10">
                              {currentStepIdx >= 8 ? (
                                <div className="grid size-6 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                                  <Check className="size-3 stroke-[3]" />
                                </div>
                              ) : currentStepIdx >= 7 ? (
                                <div className="grid size-6 place-items-center rounded-full border-2 border-slate-950 dark:border-white bg-white dark:bg-[#111318]">
                                  <div className="size-2 rounded-full bg-slate-950 dark:bg-white" />
                                </div>
                              ) : (
                                <div className="size-6 rounded-full border border-slate-300 dark:border-white/20 bg-white dark:bg-[#111318]" />
                              )}
                              <span
                                className={cn(
                                  "text-[11px] font-medium mt-2 whitespace-nowrap",
                                  currentStepIdx >= 8
                                    ? "text-slate-900 dark:text-zinc-100 font-semibold"
                                    : currentStepIdx >= 7
                                      ? "text-slate-950 dark:text-white font-semibold"
                                      : "text-slate-400 dark:text-zinc-500",
                                )}
                              >
                                Arrived
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Key Operational Parties */}
                    <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Users className="size-4 text-slate-700 dark:text-zinc-300" />
                          <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                            Key Operational Parties
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            toast.success("Manifest exported", {
                              description: `Manifest for ${effectiveMovementRef} downloaded`,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 text-[11.5px] font-medium hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Export Manifest{" "}
                          <ExternalLink className="size-3 text-slate-500 dark:text-zinc-400" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-4">
                        {/* Buyer / Consignee */}
                        <div className="bg-slate-50/80 dark:bg-[#161922] border border-slate-200/70 dark:border-white/10 rounded-xl p-3.5 flex items-start gap-3">
                          <div className="grid size-8 place-items-center rounded-lg bg-white dark:bg-[#111318] border border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-zinc-300 shrink-0">
                            <User className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                              Buyer / Consignee
                            </span>
                            <p className="text-[13px] font-bold text-slate-950 dark:text-white truncate mt-0.5">
                              {buyerName}
                            </p>
                            <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 truncate">
                              {destinationPort}
                            </p>
                          </div>
                        </div>

                        {/* Supplier / Load Point */}
                        <div className="bg-slate-50/80 dark:bg-[#161922] border border-slate-200/70 dark:border-white/10 rounded-xl p-3.5 flex items-start gap-3">
                          <div className="grid size-8 place-items-center rounded-lg bg-white dark:bg-[#111318] border border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-zinc-300 shrink-0">
                            <Building2 className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                              Supplier / Load Point
                            </span>
                            <p className="text-[13px] font-bold text-slate-950 dark:text-white truncate mt-0.5">
                              {supplierName}
                            </p>
                            <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 truncate">
                              {originPort}
                            </p>
                          </div>
                        </div>

                        {/* Forwarder & Desk */}
                        <div className="bg-slate-50/80 dark:bg-[#161922] border border-slate-200/70 dark:border-white/10 rounded-xl p-3.5 flex items-start gap-3">
                          <div className="grid size-8 place-items-center rounded-lg bg-white dark:bg-[#111318] border border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-zinc-300 shrink-0">
                            <Send className="size-4 -rotate-45" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                              Forwarder & Desk
                            </span>
                            <p className="text-[13px] font-bold text-slate-950 dark:text-white truncate mt-0.5">
                              {forwarderName}
                            </p>
                            <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 truncate">
                              Booking Desk
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Shipment Timeline + Containers */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Shipment Timeline */}
                      <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Clock className="size-4 text-slate-700 dark:text-zinc-300" />
                            <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                              Shipment Timeline
                            </h3>
                          </div>
                          <span className="text-[11.5px] font-medium text-slate-500 dark:text-zinc-400 tabular-nums">
                            5 Milestones
                          </span>
                        </div>

                        <div className="mt-4 space-y-4 relative">
                          {/* Vertical hairline */}
                          <div className="absolute left-[11px] top-3 bottom-3 w-px bg-slate-200 dark:bg-white/10" />

                          {[
                            {
                              title: "Booking Confirmed",
                              desc: "Forwarder correspondence confirmed",
                              date: etdFormatted,
                              stepIdx: 1,
                            },
                            {
                              title: "Documentation & Staged",
                              desc: originPort,
                              date: etdFormatted,
                              stepIdx: 3,
                            },
                            {
                              title: "Customs Cleared",
                              desc: "Clearance approved for export",
                              date: etdFormatted,
                              stepIdx: 4,
                            },
                            {
                              title: "In Transit",
                              desc: `${modeName} · ${vesselName}`,
                              date: etdFormatted,
                              stepIdx: 6,
                            },
                            {
                              title: "Arrived at Destination",
                              desc: destinationPort,
                              date: etaFormatted,
                              stepIdx: 7,
                            },
                          ].map((item, idx) => {
                            const isCompleted = currentStepIdx > item.stepIdx;
                            const isCurrent =
                              currentStepIdx === item.stepIdx ||
                              (idx === 0 && currentStepIdx <= 1 && currentStepIdx > 0) ||
                              (idx === 1 && currentStepIdx >= 2 && currentStepIdx <= 3) ||
                              (idx === 2 && currentStepIdx >= 4 && currentStepIdx <= 5) ||
                              (idx === 3 && currentStepIdx === 6) ||
                              (idx === 4 && currentStepIdx >= 7);

                            return (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-3 relative z-10"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {isCompleted ? (
                                    <div className="grid size-6 shrink-0 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                                      <Check className="size-3 stroke-[3]" />
                                    </div>
                                  ) : isCurrent ? (
                                    <div className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-slate-950 dark:border-white bg-white dark:bg-[#111318] text-slate-950 dark:text-white">
                                      <ChevronRight className="size-3.5 stroke-[2.5]" />
                                    </div>
                                  ) : (
                                    <div className="size-6 shrink-0 rounded-full border border-slate-300 dark:border-white/20 bg-white dark:bg-[#111318]" />
                                  )}
                                  <div className="min-w-0">
                                    <p className="text-[13px] font-bold text-slate-950 dark:text-white leading-none truncate">
                                      {item.title}
                                    </p>
                                    <p className="text-[11px] text-slate-400 dark:text-zinc-400 mt-1 truncate">
                                      {item.desc}
                                    </p>
                                  </div>
                                </div>
                                <span className="text-[11.5px] font-medium text-slate-500 dark:text-zinc-400 tabular-nums shrink-0">
                                  {item.date}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Containers */}
                      <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Box className="size-4 text-slate-700 dark:text-zinc-300" />
                              <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                                Containers
                              </h3>
                            </div>
                            <span className="text-[11.5px] font-semibold text-slate-500 dark:text-zinc-400 tabular-nums">
                              {containers.length}
                            </span>
                          </div>

                          {/* Empty state or container list */}
                          {containers.length === 0 ? (
                            <div className="py-8 flex flex-col items-center justify-center text-center">
                              <div className="grid size-12 place-items-center rounded-xl bg-slate-100 dark:bg-[#161922] text-slate-400 dark:text-zinc-500 mb-3">
                                <Box className="size-6 stroke-[1.5]" />
                              </div>
                              <p className="text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                                No containers assigned
                              </p>
                              <p className="text-[11.5px] text-slate-400 dark:text-zinc-500 mt-1">
                                Containers will be added once available.
                              </p>
                              <button
                                type="button"
                                onClick={() => setActiveTab("containers")}
                                className="mt-3 text-[12px] font-semibold text-slate-900 dark:text-white hover:underline cursor-pointer"
                              >
                                Manage Containers →
                              </button>
                            </div>
                          ) : (
                            <div className="mt-4 space-y-2.5">
                              {containers.slice(0, 3).map((c) => (
                                <div
                                  key={c.id}
                                  className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#161922] border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <span className="font-mono text-[13px] font-bold text-slate-950 dark:text-white block truncate tabular-nums">
                                      {c.container_number}
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                                      {c.container_size} · {c.weight} kg
                                    </span>
                                  </div>
                                  <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 shrink-0">
                                    {c.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="pt-3 text-right">
                          <button
                            type="button"
                            onClick={() => setActiveTab("containers")}
                            className="text-[12px] font-semibold text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            View container ledger
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Sidebar Section (4 cols) */}
                  <div className="lg:col-span-4 space-y-5">
                    {/* Card 1: Quick Actions */}
                    <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <Send className="size-4 text-slate-700 dark:text-zinc-300" />
                        <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                          Quick Actions
                        </h3>
                      </div>

                      <div className="space-y-2 pt-1">
                        {/* View Full Details - Solid Minimal Black Button */}
                        <button
                          type="button"
                          onClick={() => setActiveTab("milestones")}
                          className="w-full bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-[13px] font-semibold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <ExternalLink className="size-4" />
                          View Full Details
                        </button>

                        {/* Download Documents - Clean Outline Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (movementDocs.length > 0) {
                              toast.success("Opening movement document", {
                                description: `${movementDocs.length} linked document(s) for ${effectiveMovementRef}`,
                              });
                              viewDocumentInNewTab(movementDocs[0]);
                            } else {
                              toast.info(`No documents linked for ${effectiveMovementRef} yet`);
                            }
                          }}
                          className="w-full bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-200 text-[13px] font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Download className="size-4 text-slate-500 dark:text-zinc-400" />
                          Download Documents {docCount > 0 ? `(${docCount})` : ""}
                        </button>

                        {/* Track Shipment - Clean Outline Button */}
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            void navigate({
                              to: "/tracking",
                              search: {
                                id: booking?.id || bookingId || undefined,
                                ref: effectiveMovementRef || undefined,
                              },
                            });
                          }}
                          className="w-full bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-200 text-[13px] font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <MapPin className="size-4 text-slate-500 dark:text-zinc-400" />
                          Track Shipment
                        </button>

                        {/* Contact Forwarder - Clean Outline Button */}
                        <button
                          type="button"
                          onClick={() => {
                            toast.info(`Contacting ${forwarderName}`, {
                              description: "Opening forwarder operations desk channel",
                            });
                          }}
                          className="w-full bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-200 text-[13px] font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Phone className="size-4 text-slate-500 dark:text-zinc-400" />
                          Contact Forwarder
                        </button>
                      </div>
                    </div>

                    {/* Card 2: Important Dates */}
                    <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Calendar className="size-4 text-slate-700 dark:text-zinc-300" />
                          <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                            Important Dates
                          </h3>
                        </div>
                        {!isEditingDates && (
                          <button
                            type="button"
                            onClick={handleOpenDateEditor}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Edit2 className="size-3" />
                            Edit Schedule
                          </button>
                        )}
                      </div>

                      {isEditingDates ? (
                        <div className="space-y-3 pt-1">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1 block">
                                Estimated Departure (ETD)
                              </label>
                              <input
                                type="date"
                                value={editEtd}
                                onChange={(e) => setEditEtd(e.target.value)}
                                className="w-full text-xs font-medium text-slate-800 dark:text-zinc-100 bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 outline-none focus:border-slate-900 dark:focus:border-white/30 transition-colors dark:[color-scheme:dark]"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1 block">
                                Estimated Arrival (ETA)
                              </label>
                              <input
                                type="date"
                                value={editEta}
                                onChange={(e) => setEditEta(e.target.value)}
                                className="w-full text-xs font-medium text-slate-800 dark:text-zinc-100 bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 outline-none focus:border-slate-900 dark:focus:border-white/30 transition-colors dark:[color-scheme:dark]"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              disabled={isSavingDates}
                              onClick={() => setIsEditingDates(false)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isSavingDates}
                              onClick={handleSaveDates}
                              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-slate-950 transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              {isSavingDates ? (
                                <>
                                  <Loader2 className="size-3.5 animate-spin" />
                                  Saving...
                                </>
                              ) : (
                                "Save Schedule"
                              )}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5 pt-1">
                          {/* ETD */}
                          <div
                            onClick={handleOpenDateEditor}
                            className="flex items-center justify-between p-2 hover:bg-slate-50 dark:hover:bg-white/[0.04] rounded-xl transition-colors cursor-pointer group"
                            title="Click to edit ETD"
                          >
                            <div className="flex items-center gap-3">
                              <div className="grid size-8 place-items-center rounded-lg bg-slate-100 dark:bg-[#161922] text-slate-600 dark:text-zinc-300 group-hover:bg-slate-950 dark:group-hover:bg-white group-hover:text-white dark:group-hover:text-slate-950 transition-colors">
                                <Truck className="size-4" />
                              </div>
                              <div>
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  ETD (Estimated Time of Departure)
                                </span>
                                <span className="text-[13px] font-bold text-slate-950 dark:text-white tabular-nums block">
                                  {etdFormatted}
                                </span>
                              </div>
                            </div>
                            <Edit2 className="size-3.5 text-slate-400 dark:text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>

                          {/* ETA */}
                          <div
                            onClick={handleOpenDateEditor}
                            className="flex items-center justify-between p-2 hover:bg-slate-50 dark:hover:bg-white/[0.04] rounded-xl transition-colors cursor-pointer group"
                            title="Click to edit ETA"
                          >
                            <div className="flex items-center gap-3">
                              <div className="grid size-8 place-items-center rounded-lg bg-slate-100 dark:bg-[#161922] text-slate-600 dark:text-zinc-300 group-hover:bg-slate-950 dark:group-hover:bg-white group-hover:text-white dark:group-hover:text-slate-950 transition-colors">
                                <Anchor className="size-4" />
                              </div>
                              <div>
                                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-400 block">
                                  ETA (Estimated Time of Arrival)
                                </span>
                                <span className="text-[13px] font-bold text-slate-950 dark:text-white tabular-nums block">
                                  {etaFormatted}
                                </span>
                              </div>
                            </div>
                            <Edit2 className="size-3.5 text-slate-400 dark:text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Card 3: Notes */}
                    <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="size-4 text-slate-700 dark:text-zinc-300" />
                          <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                            Notes
                          </h3>
                        </div>
                      </div>

                      <div className="bg-slate-50/80 dark:bg-[#161922] border border-slate-200/70 dark:border-white/10 rounded-xl p-3.5 relative">
                        {isEditingNote ? (
                          <div>
                            <textarea
                              value={noteText}
                              onChange={(e) => setNoteText(e.target.value)}
                              className="w-full text-[12.5px] text-slate-800 dark:text-zinc-100 bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 focus:border-slate-900 dark:focus:border-white/30 rounded-lg p-2 outline-none"
                              rows={3}
                            />
                            <div className="flex items-center gap-2 mt-2">
                              <button
                                type="button"
                                onClick={handleSaveNote}
                                className="px-3.5 py-1 bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-slate-950 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsEditingNote(false)}
                                className="px-3 py-1 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white text-xs font-medium cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-[12px] text-slate-600 dark:text-zinc-300 leading-relaxed pr-6 min-h-[18px]">
                              {noteText || "No operational notes yet."}
                            </p>
                            <button
                              type="button"
                              onClick={() => setIsEditingNote(true)}
                              className="absolute top-3 right-3 text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              <Edit2 className="size-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Card 4: Attachments / Documents */}
                    <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Paperclip className="size-4 text-slate-700 dark:text-zinc-300" />
                          <h3 className="text-[14.5px] font-bold text-slate-950 dark:text-white">
                            Documents {docCount > 0 ? `(${docCount})` : ""}
                          </h3>
                        </div>
                        {isLoadingDocs ? (
                          <span className="text-[11px] text-slate-400 dark:text-zinc-400 flex items-center gap-1">
                            <RefreshCw className="size-3 animate-spin text-slate-900 dark:text-white" />
                            Syncing...
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              refreshDocuments();
                              toast.info(`Documents refreshed for ${effectiveMovementRef}`);
                            }}
                            className="text-[11.5px] font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCw className="size-3" />
                            Refresh
                          </button>
                        )}
                      </div>

                      {isLoadingDocs ? (
                        <div className="py-6 flex flex-col items-center justify-center text-center space-y-2">
                          <RefreshCw className="size-5 text-slate-900 dark:text-white animate-spin" />
                          <p className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                            Loading linked documents...
                          </p>
                        </div>
                      ) : movementDocs.length === 0 ? (
                        <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#161922] border border-slate-200/70 dark:border-white/10 text-center space-y-1">
                          <p className="text-[12px] font-semibold text-slate-800 dark:text-zinc-200">
                            No documents linked yet
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                            Carrier documents, bills of lading, and cut-off notices matched to #
                            {effectiveMovementRef} will appear here automatically.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {movementDocs.map((doc) => {
                            const ext = doc.extension.toUpperCase();
                            const isPdf = ext === "PDF";
                            const isSpreadsheet = ext === "XLS" || ext === "XLSX" || ext === "CSV";

                            return (
                              <div
                                key={doc.id}
                                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/70 dark:border-white/10 bg-slate-50/60 dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors gap-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div
                                    className={cn(
                                      "grid size-7 place-items-center rounded-lg border font-bold text-[9px] uppercase shrink-0",
                                      isPdf
                                        ? "bg-rose-50 dark:bg-rose-500/15 border-rose-200/60 dark:border-rose-500/30 text-rose-600 dark:text-rose-400"
                                        : isSpreadsheet
                                          ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/60 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                                          : "bg-slate-100 dark:bg-[#111318] border-slate-200 dark:border-white/10 text-slate-800 dark:text-zinc-200",
                                    )}
                                  >
                                    {ext.slice(0, 3)}
                                  </div>
                                  <div className="min-w-0">
                                    <p
                                      className="text-[12px] font-semibold text-slate-900 dark:text-zinc-100 truncate max-w-[170px]"
                                      title={doc.documentName}
                                    >
                                      {doc.documentName}
                                    </p>
                                    <p className="text-[10px] text-slate-400 dark:text-zinc-500 truncate">
                                      {doc.fileSizeFormatted} · {doc.displayType}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      viewDocumentInNewTab(doc);
                                      toast.success(`Opening ${doc.documentName}`);
                                    }}
                                    title="Open in new browser tab"
                                    className="grid size-7 place-items-center rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                                  >
                                    <Eye className="size-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      downloadDocumentFile(doc);
                                      toast.success(`Downloading ${doc.documentName}`);
                                    }}
                                    title="Download file"
                                    className="grid size-7 place-items-center rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                                  >
                                    <Download className="size-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= TAB 2: MILESTONES & LIFECYCLE ================= */}
              {activeTab === "milestones" && (
                <div className="space-y-4 animate-in fade-in-50 duration-150">
                  {/* Current Active Milestone Hero */}
                  <div className="rounded-2xl bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 tabular-nums">
                          Current Stage {stageConfig.stepNumber} of {LIFECYCLE_STAGES.length}
                        </span>
                        <h3 className="text-[16px] font-bold text-slate-950 dark:text-white mt-0.5">
                          {stageConfig.label}
                        </h3>
                        <p className="text-[12.5px] text-slate-500 dark:text-zinc-400 mt-0.5">
                          {stageConfig.description}
                        </p>
                      </div>
                      {nextStage && (
                        <button
                          type="button"
                          onClick={() => void handleAdvanceStage()}
                          disabled={isUpdating}
                          className="inline-flex items-center gap-2 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-slate-950 px-4 py-2 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>{stageConfig.nextActionLabel}</span>
                          <ArrowRight className="size-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Checklist */}
                    <div className="border-t border-slate-100 dark:border-white/10 pt-3">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-400 block mb-2">
                        Required Verifications
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {stageConfig.checklist.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 rounded-lg bg-slate-50 dark:bg-[#161922] px-3 py-2 text-[12px] text-slate-700 dark:text-zinc-300 border border-slate-200/70 dark:border-white/10"
                          >
                            <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pipeline Progression Steps */}
                  <div className="space-y-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-400 block px-1">
                      End-to-End Logistics Pipeline
                    </span>
                    <div className="space-y-2">
                      {LIFECYCLE_STAGES.map((st, i) => {
                        const Icon = iconMap[st.iconName] || ClipboardList;
                        const isCurrent = st.id === stageConfig.id;
                        const isCompleted = i < currentStepIdx;

                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => void handleAdvanceStage(st)}
                            disabled={isUpdating}
                            className={cn(
                              "flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                              isCurrent
                                ? "border-slate-950 dark:border-white bg-white dark:bg-[#111318] text-slate-950 dark:text-white ring-1 ring-slate-950/10 dark:ring-white/15"
                                : isCompleted
                                  ? "border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                                  : "border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-500 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/60 dark:hover:bg-white/[0.04]",
                              isUpdating && "opacity-60 cursor-not-allowed",
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={cn(
                                  "grid size-8 shrink-0 place-items-center rounded-lg text-[12px] font-bold",
                                  isCurrent
                                    ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                                    : isCompleted
                                      ? "bg-emerald-600 text-white"
                                      : "bg-slate-100 dark:bg-[#161922] text-slate-500 dark:text-zinc-400",
                                )}
                              >
                                {isCompleted ? (
                                  <Check className="size-3.5" />
                                ) : (
                                  <Icon className="size-3.5" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p className="text-[13px] font-bold truncate tabular-nums">
                                  Stage 0{st.stepNumber}: {st.label}
                                </p>
                                <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 truncate">
                                  {st.description}
                                </p>
                              </div>
                            </div>
                            {isCurrent && (
                              <span className="rounded-md bg-slate-950 dark:bg-white text-white dark:text-slate-950 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                                CURRENT
                              </span>
                            )}
                            {isCompleted && !isCurrent && (
                              <span className="rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                                COMPLETED
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= TAB 3: CONTAINERS & CARGO ================= */}
              {activeTab === "containers" && (
                <div className="space-y-4 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-[15px] font-bold text-slate-950 dark:text-white tabular-nums">
                        Container Ledger ({containers.length})
                      </h4>
                      <p className="text-[12px] text-slate-500 dark:text-zinc-400">
                        Track containers, verified gross mass (VGM), and high-security seals.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddContainer((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-[12px] font-semibold text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="size-3.5 text-slate-900 dark:text-zinc-100" />
                      {showAddContainer ? "Close Form" : "Add Container"}
                    </button>
                  </div>

                  {/* Add Container Form */}
                  {showAddContainer && (
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-5 space-y-4">
                      <p className="text-[13.5px] font-bold text-slate-950 dark:text-white">
                        Register Container to Movement
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                        <div>
                          <label className="text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400 uppercase block mb-1">
                            Container # *
                          </label>
                          <input
                            type="text"
                            placeholder="MSCU9842104"
                            value={newContainerNum}
                            onChange={(e) => setNewContainerNum(e.target.value.toUpperCase())}
                            disabled={isAddingContainer}
                            className="w-full rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-3 py-2 text-[12.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 font-mono outline-none focus:border-slate-900 dark:focus:border-white/30 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label className="text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400 uppercase block mb-1">
                            Seal #
                          </label>
                          <input
                            type="text"
                            placeholder="SL-984210"
                            value={newSealNum}
                            onChange={(e) => setNewSealNum(e.target.value.toUpperCase())}
                            disabled={isAddingContainer}
                            className="w-full rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-3 py-2 text-[12.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 font-mono outline-none focus:border-slate-900 dark:focus:border-white/30 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label className="text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400 uppercase block mb-1">
                            Weight (KG)
                          </label>
                          <input
                            type="number"
                            placeholder="24500"
                            value={newWeight}
                            onChange={(e) => setNewWeight(e.target.value)}
                            disabled={isAddingContainer}
                            className="w-full rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-3 py-2 text-[12.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 font-mono tabular-nums outline-none focus:border-slate-900 dark:focus:border-white/30 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <LifecycleDropdownSelect
                            label="SIZE"
                            value={newSize}
                            onChange={(val) => setNewSize(val)}
                            options={[
                              { value: "40HC", label: "40ft High Cube" },
                              { value: "40FT", label: "40ft Standard" },
                              { value: "20FT", label: "20ft Standard" },
                            ]}
                            placeholder="Select Size"
                            size="sm"
                            activeColor="slate"
                            triggerClassName="w-full h-[38px] text-[12.5px] rounded-lg"
                          />
                        </div>
                        <div>
                          <LifecycleDropdownSelect
                            label="CONTAINER TYPE"
                            value={newType}
                            onChange={(val) => setNewType(val)}
                            options={[
                              { value: "High Cube", label: "High Cube" },
                              { value: "Dry Standard", label: "Dry Standard" },
                              { value: "Reefer", label: "Refrigerated" },
                              { value: "Open Top", label: "Open Top" },
                              { value: "Flat Rack", label: "Flat Rack" },
                              { value: "Tank", label: "Tank Container" },
                            ]}
                            placeholder="Select Type"
                            size="sm"
                            activeColor="slate"
                            triggerClassName="w-full h-[38px] text-[12.5px] rounded-lg"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isAddingContainer}
                          onClick={() => setShowAddContainer(false)}
                          className="px-4 py-2 text-[12px] font-medium text-slate-600 dark:text-zinc-400 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] disabled:opacity-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isAddingContainer}
                          onClick={() => void handleAddContainer()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-4 py-2 text-[12px] font-semibold text-white dark:text-slate-950 disabled:opacity-60 cursor-pointer"
                        >
                          {isAddingContainer ? (
                            <>
                              <RefreshCw className="size-3.5 animate-spin" />
                              <span>Saving...</span>
                            </>
                          ) : (
                            <span>Save Container</span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Container List */}
                  <div className="space-y-2.5">
                    {containers.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-white dark:bg-[#111318] p-6 text-center">
                        <Container className="size-6 text-slate-400 dark:text-zinc-500 mx-auto" />
                        <p className="mt-2 text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                          No containers attached yet
                        </p>
                        <p className="text-[11.5px] text-slate-400 dark:text-zinc-500">
                          Click &ldquo;Add Container&rdquo; above to register units.
                        </p>
                      </div>
                    ) : (
                      containers.map((c) => {
                        const containerEvents = events.filter(
                          (e) =>
                            e.container_id === c.id ||
                            (e.payload as Record<string, unknown> | null)?.container_id === c.id ||
                            (e.payload as Record<string, unknown> | null)?.container_number ===
                              c.container_number,
                        );
                        const trackingEvent = containerEvents.find(
                          (e) =>
                            e.event_type === "Tracking Initialized" ||
                            e.event_type === "Tracking Registered",
                        );
                        const isTrackingActive = Boolean(trackingEvent);
                        const trackingPayload = (trackingEvent?.payload || {}) as Record<
                          string,
                          unknown
                        >;
                        const isProviderConnected = Boolean(trackingPayload.is_provider_connected);
                        const lastTrackUpdate = trackingEvent?.created_at
                          ? new Date(trackingEvent.created_at).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : null;

                        return (
                          <div
                            key={c.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-4 hover:border-slate-300 dark:hover:border-white/20 transition-colors"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 dark:bg-[#161922] text-slate-900 dark:text-zinc-100 font-bold text-xs">
                                <Container className="size-4.5" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-[14px] font-bold text-slate-950 dark:text-white tabular-nums">
                                    {c.container_number || "UNASSIGNED"}
                                  </span>
                                  <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                                    {c.container_size || "40HC"} · {c.container_type || "High Cube"}
                                  </span>
                                  <span className="rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                                    {c.status || "Allocated"}
                                  </span>
                                  {isTrackingActive && (
                                    <span
                                      className={cn(
                                        "rounded-md px-2 py-0.5 text-[10px] font-semibold inline-flex items-center gap-1 border",
                                        isProviderConnected
                                          ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-slate-950 dark:border-white"
                                          : "bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30",
                                      )}
                                      title={
                                        isProviderConnected
                                          ? "Live tracking provider connected"
                                          : "Tracking registered in database; provider credentials pending"
                                      }
                                    >
                                      <Radio className="size-3" />
                                      {isProviderConnected
                                        ? "Tracking Active"
                                        : "Tracking Registered (API Pending)"}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[12px] text-slate-500 dark:text-zinc-400 font-mono tabular-nums mt-1">
                                  Seal: {c.seal_number || "PENDING"} · VGM:{" "}
                                  {(c.weight || 24500).toLocaleString()} kg
                                  {lastTrackUpdate && ` · Tracked: ${lastTrackUpdate}`}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                              {isTrackingActive ? (
                                <Link
                                  to="/tracking"
                                  search={{
                                    id: booking?.id || "",
                                    ref: effectiveMovementRef,
                                    container: c.container_number || "",
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-[#161922] hover:bg-slate-200 dark:hover:bg-white/[0.1] px-3 py-1.5 text-[11.5px] font-semibold text-slate-900 dark:text-zinc-100 transition-colors cursor-pointer"
                                  title="Open visual tracking for this container"
                                >
                                  <Eye className="size-3.5 text-slate-700 dark:text-zinc-300" />
                                  <span>View Tracking</span>
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void handleStartTracking(c)}
                                  disabled={trackingLoadingId === (c.id || c.container_number)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-3 py-1.5 text-[11.5px] font-semibold text-white dark:text-slate-950 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                                  title="Start container tracking session"
                                >
                                  {trackingLoadingId === (c.id || c.container_number) ? (
                                    <RefreshCw className="size-3.5 animate-spin" />
                                  ) : (
                                    <Ship className="size-3.5" />
                                  )}
                                  <span>
                                    {trackingLoadingId === (c.id || c.container_number)
                                      ? "Connecting..."
                                      : "Start Tracking"}
                                  </span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => void handleDeleteContainer(c.id)}
                                className="grid size-8 place-items-center rounded-lg text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                                title="Remove container"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* ================= TAB 4: CUT-OFF DEADLINES ================= */}
              {activeTab === "cutoffs" && (
                <div className="space-y-4 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-[15px] font-bold text-slate-950 dark:text-white">
                        Carrier Cut-Off Deadlines
                      </h4>
                      <p className="text-[12px] text-slate-500 dark:text-zinc-400">
                        Deadlines maintained for Movement {effectiveMovementRef}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCutOffPrevValue(null);
                        setShowAddCutOff((v) => !v);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-[12px] font-semibold text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="size-3.5 text-slate-900 dark:text-zinc-100" />
                      {showAddCutOff ? "Close Form" : "Add Deadline"}
                    </button>
                  </div>

                  {/* Add / Edit Cut-off Form */}
                  {showAddCutOff && (
                    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-5 space-y-4">
                      <p className="text-[13.5px] font-bold text-slate-950 dark:text-white">
                        {editingCutOffPrevValue
                          ? `Edit ${newCutOffType} Deadline`
                          : "Record Specific Cut-Off Deadline"}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <LifecycleDropdownSelect
                            label="CUT-OFF TYPE"
                            value={newCutOffType}
                            onChange={(val) => setNewCutOffType(val)}
                            options={[
                              { value: "SI Cut-Off", label: "SI Cut-Off (Shipping Instructions)" },
                              { value: "VGM Cut-Off", label: "VGM Cut-Off (Verified Gross Mass)" },
                              { value: "Documentation Cut-Off", label: "Documentation Cut-Off" },
                              { value: "Cargo Cut-Off", label: "Cargo Cut-Off" },
                              { value: "CY Cut-Off", label: "CY Cut-Off (Container Yard)" },
                              { value: "Port Cut-Off", label: "Port Cut-Off" },
                              { value: "Gate Cut-Off", label: "Gate Cut-Off" },
                            ]}
                            placeholder="Select Cut-Off"
                            size="sm"
                            activeColor="slate"
                            triggerClassName="w-full h-[38px] text-[12.5px] rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400 uppercase block mb-1">
                            Date &amp; Time
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 24 Sep 2026 4:00 PM"
                            value={newCutOffDateTime}
                            onChange={(e) => setNewCutOffDateTime(e.target.value)}
                            className="w-full rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none focus:border-slate-900 dark:focus:border-white/30"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddCutOff(false);
                            setEditingCutOffPrevValue(null);
                            setNewCutOffDateTime("");
                          }}
                          className="px-4 py-2 text-[12px] font-medium text-slate-600 dark:text-zinc-400 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isSavingCutOff}
                          onClick={() => void handleSaveCutOffDeadline()}
                          className="rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 disabled:opacity-60 px-4 py-2 text-[12px] font-semibold text-white dark:text-slate-950 cursor-pointer inline-flex items-center gap-1.5"
                        >
                          {isSavingCutOff && <Loader2 className="size-3.5 animate-spin" />}
                          <span>{isSavingCutOff ? "Saving..." : "Save Deadline"}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Deadlines Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {!movementCutOffs ||
                    !movementCutOffs.deadlines ||
                    movementCutOffs.deadlines.length === 0 ? (
                      <div className="col-span-full rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-white dark:bg-[#111318] p-6 text-center">
                        <Timer className="size-6 text-slate-400 dark:text-zinc-500 mx-auto" />
                        <p className="mt-2 text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                          No cut-off notices recorded yet
                        </p>
                        <p className="text-[11.5px] text-slate-400 dark:text-zinc-500">
                          Add deadlines above or forward booking confirmations to auto-parse.
                        </p>
                      </div>
                    ) : (
                      movementCutOffs.deadlines.map((dl, idx) => {
                        const isNeedsReview = Boolean(
                          dl.requiresManualReview ||
                          dl.requires_manual_review ||
                          dl.reviewStatus === "NEEDS_REVIEW" ||
                          dl.review_status === "NEEDS_REVIEW",
                        );
                        const isVerified = Boolean(
                          dl.reviewStatus === "MANUALLY_VERIFIED" ||
                          dl.review_status === "MANUALLY_VERIFIED" ||
                          (!isNeedsReview && dl.dateTime),
                        );
                        const dlDisplayValue =
                          dl.dateTime || `${dl.date || ""} ${dl.time || ""}`.trim();

                        return (
                          <div
                            key={`dl-${dl.type}-${idx}`}
                            className={cn(
                              "rounded-xl border p-4 space-y-2",
                              isNeedsReview
                                ? "border-amber-300 dark:border-amber-500/40 bg-amber-50/40 dark:bg-amber-500/10"
                                : "border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318]",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 truncate">
                                {dl.type}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isNeedsReview ? (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/30 px-2 py-0.5 rounded-md"
                                    title={
                                      dl.reviewReason ||
                                      dl.review_reason ||
                                      "Requires operational review"
                                    }
                                  >
                                    <AlertTriangle className="size-2.5 text-amber-700 dark:text-amber-400" />
                                    <span>Needs Review</span>
                                  </span>
                                ) : isVerified ? (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 px-2 py-0.5 rounded-md">
                                    <Check className="size-2.5" />
                                    <span>Verified</span>
                                  </span>
                                ) : null}
                                <span className="rounded-md bg-slate-100 dark:bg-[#161922] border border-slate-200/60 dark:border-white/10 px-2 py-0.5 text-[10.5px] font-medium text-slate-600 dark:text-zinc-300">
                                  {dl.in || "Active"}
                                </span>
                                <button
                                  type="button"
                                  title={`Edit ${dl.type}`}
                                  onClick={() => {
                                    setNewCutOffType(dl.type);
                                    setNewCutOffDateTime(dlDisplayValue);
                                    setEditingCutOffPrevValue(dlDisplayValue);
                                    setShowAddCutOff(true);
                                  }}
                                  className="grid size-6 place-items-center rounded-md text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                                >
                                  <Edit2 className="size-3" />
                                </button>
                              </div>
                            </div>

                            <p className="font-mono text-[14px] font-bold text-slate-950 dark:text-white tabular-nums">
                              {dlDisplayValue}
                            </p>

                            {isNeedsReview && (
                              <div className="pt-1.5 flex items-center justify-between gap-2 border-t border-amber-200/60 dark:border-amber-500/25">
                                <p className="text-[11px] text-amber-800 dark:text-amber-300 truncate">
                                  {dl.reviewReason ||
                                    dl.review_reason ||
                                    "Date format requires manual verification"}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => void handleVerifyCutOff(dl)}
                                  className="shrink-0 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold px-2.5 py-1 cursor-pointer transition-colors"
                                >
                                  Verify Date
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* ================= TAB 5: DOCUMENTS & ATTACHMENTS ================= */}
              {activeTab === "documents" && (
                <div className="space-y-4 animate-in fade-in-50 duration-150">
                  <div className="rounded-2xl bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Paperclip className="size-4 text-slate-900 dark:text-zinc-100" />
                        <h3 className="text-[15.5px] font-bold text-slate-950 dark:text-white tabular-nums">
                          Movement Documents ({docCount})
                        </h3>
                      </div>
                      <p className="text-[12px] text-slate-500 dark:text-zinc-400 mt-0.5">
                        Carrier documents, bills of lading, and cut-off notices linked to #
                        {effectiveMovementRef}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        refreshDocuments();
                        toast.info(`Documents refreshed for ${effectiveMovementRef}`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-800 dark:text-zinc-200 text-[12px] font-medium transition-colors cursor-pointer self-start sm:self-center whitespace-nowrap shrink-0"
                    >
                      <RefreshCw
                        className={cn(
                          "size-3.5 text-slate-500 dark:text-zinc-400",
                          isLoadingDocs && "animate-spin text-slate-900 dark:text-white",
                        )}
                      />
                      <span>Refresh Documents</span>
                    </button>
                  </div>

                  {isLoadingDocs ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center space-y-3 bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10">
                      <RefreshCw className="size-6 text-slate-900 dark:text-white animate-spin" />
                      <p className="text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                        Loading linked documents...
                      </p>
                    </div>
                  ) : movementDocs.length === 0 ? (
                    <div className="py-12 px-6 flex flex-col items-center justify-center text-center space-y-2 bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10">
                      <div className="grid size-12 place-items-center rounded-xl bg-slate-100 dark:bg-[#161922] text-slate-400 dark:text-zinc-500 mb-1">
                        <FileText className="size-6 stroke-[1.5]" />
                      </div>
                      <p className="text-[14px] font-bold text-slate-800 dark:text-zinc-200">
                        No documents linked yet
                      </p>
                      <p className="text-[12px] text-slate-400 dark:text-zinc-500 max-w-md">
                        Documents uploaded or synced matching reference #{effectiveMovementRef} will
                        appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {movementDocs.map((doc) => {
                        const ext = doc.extension.toUpperCase();
                        const isPdf = ext === "PDF";
                        const isSpreadsheet = ext === "XLS" || ext === "XLSX" || ext === "CSV";

                        return (
                          <div
                            key={doc.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] hover:border-slate-300 dark:hover:border-white/20 transition-colors gap-3"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={cn(
                                  "grid size-10 place-items-center rounded-xl border font-bold text-[11px] uppercase shrink-0",
                                  isPdf
                                    ? "bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400"
                                    : isSpreadsheet
                                      ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                                      : "bg-slate-100 dark:bg-[#161922] border-slate-200 dark:border-white/10 text-slate-900 dark:text-zinc-200",
                                )}
                              >
                                {ext.slice(0, 3)}
                              </div>
                              <div className="min-w-0">
                                <p
                                  className="text-[13.5px] font-bold text-slate-950 dark:text-white truncate"
                                  title={doc.documentName}
                                >
                                  {doc.documentName}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5 text-[11.5px] text-slate-500 dark:text-zinc-400">
                                  <span className="font-semibold text-slate-700 dark:text-zinc-300">
                                    {doc.displayType}
                                  </span>
                                  <span>·</span>
                                  <span className="tabular-nums">{doc.fileSizeFormatted}</span>
                                  {doc.uploadedAt && (
                                    <>
                                      <span>·</span>
                                      <span className="tabular-nums">
                                        {new Date(doc.uploadedAt).toLocaleDateString("en-GB", {
                                          day: "numeric",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={() => {
                                  viewDocumentInNewTab(doc);
                                  toast.success(`Opening ${doc.documentName}`);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-800 dark:text-zinc-200 text-[12px] font-medium transition-colors cursor-pointer"
                              >
                                <Eye className="size-3.5 text-slate-700 dark:text-zinc-300" />
                                <span>View</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  downloadDocumentFile(doc);
                                  toast.success(`Downloading ${doc.documentName}`);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-[12px] font-semibold transition-colors cursor-pointer"
                              >
                                <Download className="size-3.5" />
                                <span>Download</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ================= TAB 6: AUDIT LOG & TIMELINE ================= */}
              {activeTab === "audit" && (
                <div className="space-y-4 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-[15px] font-bold text-slate-950 dark:text-white tabular-nums">
                        Live Movement Events ({events.length})
                      </h4>
                      <p className="text-[12px] text-slate-500 dark:text-zinc-400">
                        Immutable real-time audit stream synchronized across operations.
                      </p>
                    </div>
                  </div>

                  {/* Log manual event input */}
                  <div className="flex flex-col sm:flex-row gap-2 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                    <input
                      type="text"
                      placeholder="Log operational update note..."
                      value={customEventText}
                      onChange={(e) => setCustomEventText(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none focus:border-slate-900 dark:focus:border-white/30"
                    />
                    <input
                      type="text"
                      placeholder="Location"
                      value={customEventLocation}
                      onChange={(e) => setCustomEventLocation(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3.5 py-2 text-[12.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none sm:w-44 focus:border-slate-900 dark:focus:border-white/30"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddCustomEvent()}
                      className="rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-4 py-2 text-[12px] font-semibold text-white dark:text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Log Note
                    </button>
                  </div>

                  {/* Event Stream */}
                  <div className="space-y-3 border-l border-slate-200 dark:border-white/10 pl-4 ml-3 pt-1">
                    {events.length === 0 ? (
                      <p className="text-[12px] text-slate-400 dark:text-zinc-500 py-2">
                        No event records logged yet.
                      </p>
                    ) : (
                      events.map((evt) => (
                        <div key={evt.id} className="relative group space-y-0.5">
                          <span className="absolute -left-[22px] top-1.5 size-2.5 rounded-full border-2 border-white dark:border-[#0D1017] bg-slate-950 dark:bg-white" />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-bold text-slate-950 dark:text-white">
                              {evt.event_type}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-mono tabular-nums shrink-0">
                              {new Date(evt.event_date || evt.created_at).toLocaleString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <p className="text-[12px] text-slate-600 dark:text-zinc-300">
                            {evt.description}
                          </p>
                          {evt.location && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-zinc-400">
                              <MapPin className="size-3 text-slate-600 dark:text-zinc-400" />
                              {evt.location}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ================= BOTTOM ACTION BAR ================= */}
        <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] px-5 sm:px-7 py-3.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              toast.success("Terminal pass generated", {
                description: `Pass for ${effectiveMovementRef} downloaded`,
              });
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-4 py-2 text-[12.5px] font-medium text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="size-3.5 text-slate-500 dark:text-zinc-400" />
            Export Pass
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-4 py-2 text-[12.5px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              Close
            </button>
            {nextStage && (
              <button
                type="button"
                onClick={() => void handleAdvanceStage()}
                disabled={isUpdating}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-5 py-2 text-[12.5px] font-semibold text-white dark:text-slate-950 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isUpdating ? "Updating..." : `Advance to ${nextStage.shortLabel}`}
                <ArrowRight className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export { MovementLifecycleDrawer as MovementLifecycleModal };
