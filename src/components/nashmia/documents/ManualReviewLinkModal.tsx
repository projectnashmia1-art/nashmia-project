import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  X,
  AlertTriangle,
  FileText,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Search,
  Info,
  ChevronDown,
} from "lucide-react";
import type { DriveFile, CutOffDeadlineItem } from "./documents-data";
import { linkAndReviewDriveDocument } from "./documents-data";
import { saveCutOffsForMovement } from "@/lib/movement-cutoff-service";
import { getLocalBookings } from "@/lib/supabase-services";
import { notifyMovementActivity } from "@/lib/notification-service";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import { useVerticalSwipeGesture } from "@/hooks/use-vertical-swipe-gesture";

interface ManualReviewLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: DriveFile | null;
  onDocumentLinked?: (updatedDoc: DriveFile) => void;
}

const DOCUMENT_TYPES = [
  { id: "CUT_OFF_NOTICE", label: "Cut-Off Notice", category: "Cut-Off Notice" },
  { id: "BILL_OF_LADING", label: "Bill of Lading (B/L)", category: "Bill of Lading" },
  { id: "COMMERCIAL_INVOICE", label: "Commercial Invoice", category: "General" },
  { id: "PACKING_LIST", label: "Packing List", category: "General" },
  { id: "CERTIFICATE_OF_ORIGIN", label: "Certificate of Origin", category: "General" },
  { id: "SHIPPING_INSTRUCTION", label: "Shipping Instructions (SI)", category: "General" },
  { id: "GENERAL", label: "General Logistics Document", category: "General" },
];

export const ManualReviewLinkModal: React.FC<ManualReviewLinkModalProps> = (props) => {
  if (!props.isOpen || !props.document) return null;
  return <ManualReviewLinkModalInner {...props} />;
};

const ManualReviewLinkModalInner: React.FC<ManualReviewLinkModalProps> = ({
  isOpen,
  onClose,
  document: docFile,
  onDocumentLinked,
}) => {
  const metadata = docFile?.metadata || {};
  const unconfidentFields = metadata.unconfidentFields || [];
  const reviewReason =
    metadata.reviewReason ||
    "Document stored safely. Identification confidence was below the required threshold.";

  // Form states
  const [movementSearch, setMovementSearch] = useState(metadata.movementNumber || "");
  const [selectedMovement, setSelectedMovement] = useState(metadata.movementNumber || "");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    metadata.bookingId || null,
  );
  const [documentType, setDocumentType] = useState<string>(
    metadata.documentType && metadata.documentType !== "NEEDS_REVIEW"
      ? metadata.documentType
      : metadata.category === "Cut-Off Notice"
        ? "CUT_OFF_NOTICE"
        : metadata.category === "Bill of Lading"
          ? "BILL_OF_LADING"
          : "CUT_OFF_NOTICE",
  );

  // Cut-Off dates state
  const existingCutoff = metadata.cutOffDates || {};
  const [siCutoff, setSiCutoff] = useState(existingCutoff.siCutoff || "");
  const [vgmCutoff, setVgmCutoff] = useState(existingCutoff.vgmCutoff || "");
  const [portCutoff, setPortCutoff] = useState(existingCutoff.portCutoff || "");
  const [gateCutoff, setGateCutoff] = useState(existingCutoff.gateCutoff || "");
  const [closingDate, setClosingDate] = useState(existingCutoff.closingDate || "");

  const [reviewerName, setReviewerName] = useState("Alex Rivera (Operations Lead)");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Movement suggestions from local/remote bookings
  const [availableMovements, setAvailableMovements] = useState<
    Array<{ movementNumber: string; bookingId?: string; vessel?: string; port?: string }>
  >([]);

  useEffect(() => {
    if (docFile) {
      const meta = docFile.metadata || {};
      const cutoffs = meta.cutOffDates || {};
      setMovementSearch(meta.movementNumber || "");
      setSelectedMovement(meta.movementNumber || "");
      setSelectedBookingId(meta.bookingId || null);
      setDocumentType(
        meta.documentType && meta.documentType !== "NEEDS_REVIEW"
          ? meta.documentType
          : meta.category === "Cut-Off Notice"
            ? "CUT_OFF_NOTICE"
            : meta.category === "Bill of Lading"
              ? "BILL_OF_LADING"
              : "CUT_OFF_NOTICE",
      );
      setSiCutoff(cutoffs.siCutoff || "");
      setVgmCutoff(cutoffs.vgmCutoff || "");
      setPortCutoff(cutoffs.portCutoff || "");
      setGateCutoff(cutoffs.gateCutoff || "");
      setClosingDate(cutoffs.closingDate || "");
      setFormError(null);
    }
  }, [docFile]);

  useEffect(() => {
    const mapBookings = (
      bookings: Array<{
        id?: string;
        movement_number?: string;
        booking_reference?: string;
        vessel_name?: string;
        pol_name?: string;
        origin?: string;
        pod_name?: string;
        destination?: string;
      }>,
    ) =>
      bookings
        .filter((b) => Boolean(b.movement_number || b.booking_reference))
        .map((b) => ({
          movementNumber: (b.movement_number || b.booking_reference) as string,
          bookingId: b.id,
          vessel: b.vessel_name,
          port: `${b.pol_name || b.origin || ""} → ${b.pod_name || b.destination || ""}`,
        }));

    try {
      const bookings = getLocalBookings();
      const list = mapBookings(bookings);
      if (list.length > 0) {
        setAvailableMovements(list);
        return;
      }
    } catch {
      // Ignore cache read error
    }

    fetch("/api/bookings?limit=50")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.bookings)) {
          setAvailableMovements(mapBookings(json.bookings));
        }
      })
      .catch(() => {
        setAvailableMovements([]);
      });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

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

  const { setElementRef, setHandleRef } = useVerticalSwipeGesture<HTMLDivElement>({
    onDismiss: onClose,
    enabled: isMobileViewport && isOpen && Boolean(docFile),
    onDragProgress: handleDragProgress,
  });

  if (!isOpen || !docFile) return null;

  const filteredMovements = availableMovements.filter((m) =>
    m.movementNumber.toLowerCase().includes(movementSearch.toLowerCase()),
  );

  const handleSelectMovement = (m: { movementNumber: string; bookingId?: string }) => {
    setSelectedMovement(m.movementNumber);
    setMovementSearch(m.movementNumber);
    if (m.bookingId) setSelectedBookingId(m.bookingId);
    setShowDropdown(false);
    setFormError(null);
  };

  const handleConfirmAndLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedMovement && !movementSearch.trim()) {
      setFormError("Please specify or select a Movement Number to link this document.");
      return;
    }

    const finalMovementNumber = selectedMovement || movementSearch.trim();
    setIsSubmitting(true);

    try {
      const selectedTypeObj = DOCUMENT_TYPES.find((t) => t.id === documentType);
      const isCutoff = documentType === "CUT_OFF_NOTICE";

      // Build deadlines list
      const cutOffDeadlines: CutOffDeadlineItem[] = [];
      if (siCutoff) cutOffDeadlines.push({ type: "SI Cut-Off", dateTime: siCutoff });
      if (vgmCutoff) cutOffDeadlines.push({ type: "VGM Cut-Off", dateTime: vgmCutoff });
      if (portCutoff) cutOffDeadlines.push({ type: "Port Cut-Off", dateTime: portCutoff });
      if (gateCutoff) cutOffDeadlines.push({ type: "Gate Cut-Off", dateTime: gateCutoff });
      if (closingDate) cutOffDeadlines.push({ type: "Vessel Closing", dateTime: closingDate });

      const cutOffDates = isCutoff
        ? {
            siCutoff: siCutoff || null,
            vgmCutoff: vgmCutoff || null,
            portCutoff: portCutoff || null,
            gateCutoff: gateCutoff || null,
            closingDate: closingDate || null,
            deadlines: cutOffDeadlines,
          }
        : undefined;

      // Update in database and storage mapping
      try {
        await fetch("/api/documents/link-movement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentId: docFile.id,
            bookingDocumentId: (docFile.metadata?.bookingDocumentId as string) || docFile.id,
            movementNumber: finalMovementNumber,
            bookingId: selectedBookingId || undefined,
            documentType,
          }),
        });

        // Broadcast global event
        window.dispatchEvent(
          new CustomEvent("nashmia_document_linked", {
            detail: {
              documentId: docFile.id,
              movementNumber: finalMovementNumber,
            },
          }),
        );
      } catch (linkNetErr) {
        console.warn("[ManualReviewLinkModal] link-movement API notice:", linkNetErr);
      }

      // Update document locally
      const updatedDoc = linkAndReviewDriveDocument(docFile.id, {
        movementNumber: finalMovementNumber,
        bookingId: selectedBookingId,
        documentType: documentType,
        category: selectedTypeObj?.category || "General",
        cutOffDates,
        cutOffDeadlines: isCutoff ? cutOffDeadlines : undefined,
        reviewerName,
        folderId: `folder-movement-${finalMovementNumber.toLowerCase()}`,
      });

      // If cut-off notice, sync movement cut-off schedule and triggers
      if (isCutoff && cutOffDates) {
        try {
          await saveCutOffsForMovement(
            finalMovementNumber,
            {
              ...cutOffDates,
              siCutoff: cutOffDates.siCutoff,
              vgmCutoff: cutOffDates.vgmCutoff,
              portCutoff: cutOffDates.portCutoff,
              gateCutoff: cutOffDates.gateCutoff,
              closingDate: cutOffDates.closingDate,
              deadlines: cutOffDeadlines,
              sourceDocumentId: docFile.id,
              sourceDocumentName: docFile.name,
              sourceEmailId:
                ((docFile.metadata as Record<string, unknown>)?.sourceEmailId as string) ||
                ((docFile.metadata as Record<string, unknown>)?.emailMessageId as string) ||
                null,
              extractionStatus: "COMPLETED",
              reviewStatus: "MANUALLY_VERIFIED",
              requiresManualReview: false,
              hasAmbiguousDates: false,
            },
            selectedBookingId || undefined,
          );
        } catch (syncErr) {
          console.warn("[ManualReviewLinkModal] saveCutOffsForMovement notice:", syncErr);
        }
      }

      // Movement notification
      try {
        void notifyMovementActivity({
          bookingId: selectedBookingId || undefined,
          movementNumber: finalMovementNumber,
          activity: "Document Linked",
          details: `Document "${docFile.name}" was manually verified and linked to movement`,
          documentName: docFile.name,
          updatedBy: reviewerName,
          referenceNumber: finalMovementNumber,
        });
      } catch {
        // notification fallback
      }

      if (updatedDoc && onDocumentLinked) {
        onDocumentLinked(updatedDoc);
      }

      onClose();
    } catch (err) {
      console.error("[ManualReviewLinkModal] Error linking document:", err);
      setFormError("An error occurred while linking the document. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      id="manual-review-modal-backdrop"
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-black/50 dark:bg-black/75 animate-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        id="manual-review-modal-card"
        ref={setElementRef}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 bg-white dark:bg-[#111318] rounded-t-[28px] rounded-b-none sm:rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] border-t sm:border border-slate-200/90 dark:border-white/10 w-full max-w-2xl max-h-[92dvh] sm:max-h-[92vh] overflow-y-auto overscroll-y-contain pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-0 my-0 sm:my-8 outline-none animate-sheet-mobile sm:animate-modal-card flex flex-col"
      >
        {/* Mobile Tactile Drag Handle */}
        <div
          ref={setHandleRef}
          data-swipe-handle="true"
          className="group mx-auto pt-2 pb-1 flex h-8 w-full cursor-grab touch-none items-center justify-center sm:hidden active:cursor-grabbing select-none shrink-0 bg-white dark:bg-[#111318]"
          aria-label="Drag down to dismiss"
        >
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-white/25 transition-[width,background-color] duration-150 group-hover:bg-slate-400 group-active:w-14" />
        </div>

        {/* Modal Header */}
        <div
          data-sheet-header="true"
          className="bg-white dark:bg-[#111318] border-b border-slate-200/80 dark:border-white/10 px-6 py-4.5 pt-2 sm:pt-4.5 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-950 dark:text-zinc-100 leading-tight">
                Review &amp; Link Document
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Operator verification required &bull; Safely stored without guessing
              </p>
            </div>
          </div>
          <button
            id="btn-close-review-modal"
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="size-8 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmAndLink} className="p-6 space-y-5 bg-white dark:bg-[#111318]">
          {/* Document Summary Card */}
          <div className="bg-white dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 rounded-xl p-4 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] flex items-center justify-center shrink-0 text-slate-700 dark:text-zinc-300">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-950 dark:text-zinc-100 truncate">
                  {docFile.name}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30 shrink-0">
                  <AlertTriangle className="w-3 h-3" />
                  Needs Review
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                Size: {docFile.fileSize} &bull; Received: {docFile.lastModified} &bull; Sender:{" "}
                {metadata.forwarderName || metadata.senderEmail || "External Carrier / Forwarder"}
              </p>

              {/* Review Reasons */}
              <div className="mt-2.5 p-2.5 bg-amber-50/50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/30 rounded-lg text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <div className="font-medium flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
                  <Info className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>Why manual review is required:</span>
                </div>
                <p className="pl-5 text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                  {reviewReason}
                </p>
                {unconfidentFields.length > 0 && (
                  <div className="pl-5 flex flex-wrap gap-1.5 pt-1">
                    {unconfidentFields.map((f) => (
                      <span
                        key={f}
                        className="inline-block px-1.5 py-0.5 text-[10px] font-medium bg-white dark:bg-[#111318] border border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 rounded"
                      >
                        {f === "movement"
                          ? "Unidentified Movement"
                          : f === "document_type"
                            ? "Ambiguous Document Type"
                            : "Unclear Cut-Off Date"}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Form Inputs Grid */}
          <div className="space-y-4">
            {/* 1. Movement Selection */}
            <div>
              <label
                htmlFor="movement-search-input"
                className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5"
              >
                1. Link to Movement Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="movement-search-input"
                    type="text"
                    required
                    placeholder="e.g. NASH-2026-0042 or search existing..."
                    value={movementSearch}
                    onChange={(e) => {
                      setMovementSearch(e.target.value);
                      setSelectedMovement(e.target.value);
                      setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                    className="w-full h-9.5 pl-9 pr-8 text-sm bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:border-slate-950 dark:focus:border-white/30 font-medium text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                {/* Dropdown Suggestions */}
                {showDropdown && filteredMovements.length > 0 && (
                  <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white dark:bg-[#14171F] border border-slate-200 dark:border-white/12 rounded-xl shadow-lg dark:shadow-[0_18px_40px_rgba(0,0,0,0.6)] max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {filteredMovements.map((m) => (
                      <button
                        key={m.movementNumber}
                        type="button"
                        onClick={() => handleSelectMovement(m)}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-950 dark:text-zinc-100 font-mono tabular-nums">
                            {m.movementNumber}
                          </p>
                          {m.port && (
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                              {m.port}
                            </p>
                          )}
                        </div>
                        {m.vessel && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 font-medium shrink-0">
                            {m.vessel}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                Select an existing active shipment or enter a custom Movement identifier.
              </p>
            </div>

            {/* 2. Document Type */}
            <div>
              <LifecycleDropdownSelect
                label="2. Confirm Document Type *"
                value={documentType}
                onChange={(val) => setDocumentType(val)}
                options={DOCUMENT_TYPES.map((type) => ({
                  value: type.id,
                  label: type.label,
                }))}
                placeholder="Select Document Type"
                activeColor="slate"
                triggerClassName="w-full text-sm h-9.5 font-medium"
              />
            </div>

            {/* 3. Cut-Off Date Deadlines */}
            {documentType === "CUT_OFF_NOTICE" && (
              <div className="p-4 bg-white dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-950 dark:text-zinc-100">
                  <Calendar className="w-4 h-4 text-slate-700 dark:text-zinc-300" />
                  <span>3. Verify Cut-Off Deadlines for this Movement</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Enter or verify the cut-off dates parsed from the forwarder document. Do not leave
                  ambiguous dates.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="si-cutoff-input"
                      className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300 mb-1"
                    >
                      SI (Shipping Instructions) Cut-Off
                    </label>
                    <input
                      id="si-cutoff-input"
                      type="text"
                      placeholder="e.g. 2026-11-20 16:00"
                      value={siCutoff}
                      onChange={(e) => setSiCutoff(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:border-slate-950 dark:focus:border-white/30 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="vgm-cutoff-input"
                      className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300 mb-1"
                    >
                      VGM (Verified Gross Mass) Cut-Off
                    </label>
                    <input
                      id="vgm-cutoff-input"
                      type="text"
                      placeholder="e.g. 20 Sep 2026 12:00 PM"
                      value={vgmCutoff}
                      onChange={(e) => setVgmCutoff(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:border-slate-950 dark:focus:border-white/30 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="port-cutoff-input"
                      className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300 mb-1"
                    >
                      Port / Terminal Cut-Off
                    </label>
                    <input
                      id="port-cutoff-input"
                      type="text"
                      placeholder="e.g. 21 Sep 2026 6:00 PM"
                      value={portCutoff}
                      onChange={(e) => setPortCutoff(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:border-slate-950 dark:focus:border-white/30 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gate-cutoff-input"
                      className="block text-[11px] font-medium text-slate-700 dark:text-zinc-300 mb-1"
                    >
                      Gate / Cargo Closing
                    </label>
                    <input
                      id="gate-cutoff-input"
                      type="text"
                      placeholder="e.g. 21 Sep 2026 12:00 PM"
                      value={gateCutoff}
                      onChange={(e) => setGateCutoff(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:border-slate-950 dark:focus:border-white/30 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. Reviewer Signature */}
            <div>
              <label
                htmlFor="reviewer-name-input"
                className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5"
              >
                4. Authorized Operator
              </label>
              <input
                id="reviewer-name-input"
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className="w-full h-9.5 px-3 text-xs bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:border-slate-950 dark:focus:border-white/30 text-slate-900 dark:text-zinc-100 font-medium"
              />
            </div>
          </div>

          {formError && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Modal Actions */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-end gap-2.5">
            <button
              id="btn-cancel-review"
              type="button"
              onClick={onClose}
              className="h-9.5 px-4 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:text-slate-950 dark:hover:text-white bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-confirm-link-document"
              type="submit"
              disabled={isSubmitting || (!selectedMovement && !movementSearch)}
              className="h-9.5 px-5 text-xs font-semibold text-white dark:text-slate-950 bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Linking Document..." : "Confirm & Link to Movement"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};
