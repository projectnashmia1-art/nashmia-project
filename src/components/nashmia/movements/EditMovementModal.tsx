import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Ship,
  MapPin,
  Calendar,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Anchor,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { updateBookingDetailsInSupabase } from "@/lib/supabase-services";
import { toDbBookingStatus, toDbMovementStatus } from "@/lib/movement-lifecycle";
import { notifyMovementActivity } from "@/lib/notification-service";
import { useSwipeToDismiss } from "@/hooks/use-swipe-to-dismiss";
import { cn } from "@/lib/utils";
import type { Movement } from "@/lib/nashmia-data";

interface EditMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  movement: (Movement & { id?: string }) | null;
  onUpdated?: () => void;
}

const LIFECYCLE_STATUS_OPTIONS = [
  { value: "Booking Requested", label: "Booking Requested (Pending Quote)" },
  { value: "Confirmed", label: "Booking Confirmed" },
  { value: "In Transit", label: "In Transit / Sailing" },
  { value: "Delivered", label: "Delivered" },
  { value: "Draft", label: "Draft" },
  { value: "Cancelled", label: "Cancelled" },
];

export function EditMovementModal({
  isOpen,
  onClose,
  movement,
  onUpdated,
}: EditMovementModalProps) {
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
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

  const { setElementRef, setHandleRef } = useSwipeToDismiss<HTMLDivElement>({
    direction: "down",
    onDismiss: onClose,
    enabled: isMobile && isOpen,
    onDragProgress: handleDragProgress,
  });

  // Form states
  const [pol, setPol] = useState("");
  const [pod, setPod] = useState("");
  const [vessel, setVessel] = useState("");
  const [voyageNumber, setVoyageNumber] = useState("");
  const [etd, setEtd] = useState("");
  const [eta, setEta] = useState("");
  const [status, setStatus] = useState("Booking Requested");
  const [totalFreight, setTotalFreight] = useState<string>("");

  useEffect(() => {
    if (movement) {
      setPol(movement.pol !== "Pending" ? movement.pol : "");
      setPod(movement.pod !== "Pending" ? movement.pod : "");
      setVessel(movement.vessel !== "Pending" ? movement.vessel : "");
      setVoyageNumber("");

      // Parse dates if present
      if (movement.etd && movement.etd !== "Pending" && movement.etd !== "—") {
        const parsedEtd = new Date(movement.etd);
        if (!isNaN(parsedEtd.getTime())) {
          setEtd(parsedEtd.toISOString().slice(0, 10));
        } else {
          setEtd("");
        }
      } else {
        setEtd("");
      }

      if (movement.eta && movement.eta !== "Pending" && movement.eta !== "—") {
        const parsedEta = new Date(movement.eta);
        if (!isNaN(parsedEta.getTime())) {
          setEta(parsedEta.toISOString().slice(0, 10));
        } else {
          setEta("");
        }
      } else {
        setEta("");
      }

      setStatus(movement.stage || "Booking Requested");

      // Extract numeric freight rate
      if (movement.rate) {
        const num = movement.rate.replace(/[^0-9.]/g, "");
        setTotalFreight(num || "");
      } else {
        setTotalFreight("");
      }
    }
  }, [movement, isOpen]);

  if (!isOpen || !movement) return null;

  const targetId = movement.id || movement.ref;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetId) {
      toast.error("Movement ID or Reference is missing");
      return;
    }

    setIsSaving(true);
    try {
      const dbStatus = toDbBookingStatus(status);
      const updates: Record<string, unknown> = {
        origin: pol.trim() || null,
        destination: pod.trim() || null,
        pol_name: pol.trim() || null,
        pod_name: pod.trim() || null,
        pol_code: pol.trim().slice(0, 5).toUpperCase() || null,
        pod_code: pod.trim().slice(0, 5).toUpperCase() || null,
        vessel_name: vessel.trim() || null,
        voyage_number: voyageNumber.trim() || null,
        etd: etd || null,
        eta: eta || null,
        status: dbStatus,
        movement_status: toDbMovementStatus(status),
        is_movement_confirmed: dbStatus === "Confirmed",
        total_freight: totalFreight ? Number(totalFreight) : null,
      };

      await updateBookingDetailsInSupabase(targetId, updates);

      // Generate consolidated notification for all changed fields
      const diffs: string[] = [];
      const oldPol = movement.pol && movement.pol !== "Pending" ? movement.pol : "";
      if (pol.trim() && pol.trim() !== oldPol) {
        diffs.push(`POL: ${oldPol || "Pending"} → ${pol.trim()}`);
      }
      const oldPod = movement.pod && movement.pod !== "Pending" ? movement.pod : "";
      if (pod.trim() && pod.trim() !== oldPod) {
        diffs.push(`POD: ${oldPod || "Pending"} → ${pod.trim()}`);
      }
      const oldVessel = movement.vessel && movement.vessel !== "Pending" ? movement.vessel : "";
      if (vessel.trim() && vessel.trim() !== oldVessel) {
        diffs.push(`Vessel: ${oldVessel || "Pending"} → ${vessel.trim()}`);
      }
      const oldEtd =
        movement.etd && movement.etd !== "Pending" && movement.etd !== "—"
          ? new Date(movement.etd).toISOString().slice(0, 10)
          : "";
      if (etd && etd !== oldEtd) {
        diffs.push(`ETD: ${oldEtd || "Pending"} → ${etd}`);
      }
      const oldEta =
        movement.eta && movement.eta !== "Pending" && movement.eta !== "—"
          ? new Date(movement.eta).toISOString().slice(0, 10)
          : "";
      if (eta && eta !== oldEta) {
        diffs.push(`ETA: ${oldEta || "Pending"} → ${eta}`);
      }
      if (status && status !== movement.stage) {
        diffs.push(`Stage: ${movement.stage || "Initial"} → ${status}`);
      }
      const oldRate = movement.rate ? movement.rate.replace(/[^0-9.]/g, "") : "";
      if (totalFreight && totalFreight !== oldRate) {
        diffs.push(`Freight Rate: $${oldRate || "0"} → $${totalFreight}`);
      }

      if (diffs.length > 0) {
        void notifyMovementActivity({
          bookingId: movement.id || targetId,
          movementNumber: movement.ref,
          activity: "Movement Details Updated",
          details: diffs.join(" · "),
          referenceNumber: movement.ref,
        });
      }

      queryClient.invalidateQueries({ queryKey: ["dashboard-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["movements"] });

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("nashmia_bookings_updated", {
            detail: { updated: true, id: targetId },
          }),
        );
      }

      toast.success("Movement Updated Successfully!", {
        description: `Changes to ${movement.ref} have been persisted in the database.`,
      });

      onUpdated?.();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update movement";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-slate-900/55 dark:bg-black/75 animate-modal-backdrop"
        aria-hidden="true"
      />
      <div
        ref={setElementRef}
        className={cn(
          "relative z-10 w-full max-w-lg bg-white dark:bg-[#111318] shadow-2xl border-t sm:border border-slate-200 dark:border-white/10 text-slate-900 dark:text-zinc-100 overflow-y-auto overscroll-y-contain outline-none transition-shadow",
          // Mobile: Bottom sheet sliding from bottom
          "max-h-[92dvh] rounded-t-[28px] rounded-b-none px-5 pt-2 pb-[max(1.75rem,env(safe-area-inset-bottom))] animate-sheet-mobile",
          // Desktop: Centered modal
          "sm:rounded-3xl sm:p-6 sm:pb-6 sm:animate-modal-card sm:max-h-[92vh]",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Tactile Drag Handle */}
        <div
          ref={setHandleRef}
          data-swipe-handle="true"
          className="group mx-auto mb-1 flex h-8 w-full cursor-grab touch-none items-center justify-center pt-1.5 pb-1 sm:hidden active:cursor-grabbing select-none"
          aria-label="Drag down to dismiss"
        >
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-zinc-600 transition-[width,background-color] duration-150 group-hover:bg-slate-400 group-active:w-14 group-active:bg-slate-500" />
        </div>

        {/* Header */}
        <div
          data-sheet-header="true"
          className="flex items-start justify-between border-b border-slate-100 dark:border-white/10 pb-4"
        >
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-2xl bg-[#E8F1F3] dark:bg-white/10 text-slate-900 dark:text-zinc-100">
              <Ship className="size-5.5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <span>Update Movement</span>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#161922] text-slate-700 dark:text-zinc-200 dark:border dark:border-white/10">
                  {movement.ref}
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Edit real database fields for this logistics lifecycle record.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          {/* POL & POD */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <MapPin className="size-3 text-slate-900 dark:text-zinc-300" />
                Port of Loading (POL)
              </label>
              <input
                type="text"
                value={pol}
                onChange={(e) => setPol(e.target.value)}
                placeholder="e.g. FXT (Felixstowe)"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <MapPin className="size-3 text-slate-900 dark:text-zinc-300" />
                Port of Discharge (POD)
              </label>
              <input
                type="text"
                value={pod}
                onChange={(e) => setPod(e.target.value)}
                placeholder="e.g. KHI (Karachi)"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition"
              />
            </div>
          </div>

          {/* Vessel & Voyage */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Anchor className="size-3 text-slate-900 dark:text-zinc-300" />
                Vessel Name
              </label>
              <input
                type="text"
                value={vessel}
                onChange={(e) => setVessel(e.target.value)}
                placeholder="e.g. MSC ISABELLA"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Layers className="size-3 text-slate-900 dark:text-zinc-300" />
                Voyage Number
              </label>
              <input
                type="text"
                value={voyageNumber}
                onChange={(e) => setVoyageNumber(e.target.value)}
                placeholder="e.g. V.2410"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition"
              />
            </div>
          </div>

          {/* ETD & ETA */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Calendar className="size-3 text-slate-900 dark:text-zinc-300" />
                ETD (Departure)
              </label>
              <input
                type="date"
                value={etd}
                onChange={(e) => setEtd(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 dark:[color-scheme:dark] focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Calendar className="size-3 text-slate-900 dark:text-zinc-300" />
                ETA (Arrival)
              </label>
              <input
                type="date"
                value={eta}
                onChange={(e) => setEta(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 dark:[color-scheme:dark] focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition"
              />
            </div>
          </div>

          {/* Status & Total Freight */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <CheckCircle2 className="size-3 text-slate-900 dark:text-zinc-300" />
                Lifecycle Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition cursor-pointer font-medium"
              >
                {LIFECYCLE_STATUS_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="dark:bg-[#161922] dark:text-zinc-100"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1 flex items-center gap-1">
                <DollarSign className="size-3 text-slate-900 dark:text-zinc-300" />
                Total Freight ($ USD)
              </label>
              <input
                type="number"
                value={totalFreight}
                onChange={(e) => setTotalFreight(e.target.value)}
                placeholder="e.g. 2450"
                min="0"
                step="50"
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] dark:text-zinc-100 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#161922] focus:border-slate-900 dark:focus:border-white/35 focus:outline-none transition"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-200 dark:border-white/15 dark:bg-[#161922] text-xs font-semibold text-slate-600 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.08] cursor-pointer transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="h-10 px-5 rounded-xl bg-black hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving to DB...</span>
                </>
              ) : (
                <span>Save Database Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
