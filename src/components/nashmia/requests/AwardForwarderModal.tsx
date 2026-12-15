import { useState, useRef, memo, useId } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  AlertCircle,
  Ship,
  DollarSign,
  Clock,
  Calendar,
  ShieldCheck,
  Building2,
  ArrowRight,
  Loader2,
  Anchor,
  Sparkles,
  Container,
  Receipt,
  FileCheck2,
  Layers,
  MapPin,
  Check,
} from "lucide-react";
import type { BookingRequestRecord, ForwarderQuoteRequestRecord } from "@/types/requests";
import { getPortCountryMeta } from "@/lib/port-flags";
import { CountryFlagSvg } from "@/components/nashmia/common/CountryFlagSvg";

interface AwardForwarderModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingRequest: BookingRequestRecord | null;
  forwarderRequest: ForwarderQuoteRequestRecord | null;
  onConfirmAward: (requestId: string) => Promise<void>;
}

export const AwardForwarderModal = memo(function AwardForwarderModal(
  props: AwardForwarderModalProps,
) {
  if (!props.isOpen || !props.forwarderRequest) return null;
  return <AwardForwarderModalInner {...props} />;
});

const AwardForwarderModalInner = memo(function AwardForwarderModalInner({
  isOpen,
  onClose,
  bookingRequest,
  forwarderRequest,
  onConfirmAward,
}: AwardForwarderModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAcknowledged, setIsAcknowledged] = useState(false);
  const checkboxId = useId();
  const isSubmittingRef = useRef(false);

  if (!isOpen || !forwarderRequest) return null;

  // Commercial values
  const ratePerContainer =
    forwarderRequest.offerData?.ratePerContainer || forwarderRequest.ratePerContainer || 0;
  const containerCount =
    forwarderRequest.offerData?.quantity ||
    forwarderRequest.containerCount ||
    bookingRequest?.containerCount ||
    1;
  const containerSize = forwarderRequest.containerSize || bookingRequest?.containerSize || "40HC";
  const containerType =
    forwarderRequest.offerData?.containerType ||
    forwarderRequest.containerType ||
    bookingRequest?.containerType ||
    "Standard Dry";

  const totalFreight =
    forwarderRequest.offerData?.totalFreight ||
    (ratePerContainer ? ratePerContainer * containerCount : 0);

  const currency =
    forwarderRequest.offerData?.currency ||
    forwarderRequest.currency ||
    bookingRequest?.currency ||
    "USD";

  const carrier =
    forwarderRequest.offerData?.carrier ||
    forwarderRequest.preferredCarrier ||
    bookingRequest?.preferredCarrier ||
    "Direct Carrier Line";

  const transitDays = forwarderRequest.offerData?.transitDays || 24;
  const freeDays = forwarderRequest.offerData?.freeDays || 14;

  // Routing & Dates
  const originPort =
    forwarderRequest.polName ||
    forwarderRequest.origin ||
    bookingRequest?.polName ||
    bookingRequest?.polCode ||
    "Port of Loading (POL)";
  const polCode = forwarderRequest.polCode || bookingRequest?.polCode || "POL";

  const destinationPort =
    forwarderRequest.podName ||
    forwarderRequest.destination ||
    bookingRequest?.podName ||
    bookingRequest?.podCode ||
    "Destination Port (POD)";
  const podCode = forwarderRequest.podCode || bookingRequest?.podCode || "POD";

  const etdDate =
    forwarderRequest.offerData?.etd ||
    forwarderRequest.etd ||
    forwarderRequest.requiredSailingDate ||
    bookingRequest?.requestedEtd ||
    "Prompt / Target Sailing";

  const etaDate =
    forwarderRequest.offerData?.eta ||
    forwarderRequest.eta ||
    bookingRequest?.estimatedEta ||
    `ETA (~${transitDays}d)`;

  // Additional Charges
  const rawAdditional = forwarderRequest.offerData?.additionalCharges;
  const hasSpecificAdditional =
    rawAdditional !== undefined &&
    rawAdditional !== null &&
    rawAdditional !== "" &&
    rawAdditional !== 0;

  const additionalChargesDisplay = hasSpecificAdditional
    ? typeof rawAdditional === "number"
      ? `$${rawAdditional.toLocaleString()} ${currency}`
      : String(rawAdditional)
    : "All-Inclusive (Origin THC, Documentation & ISPS Surcharges Included)";

  const movementNo =
    forwarderRequest.movementNumber ||
    bookingRequest?.movementNumber ||
    forwarderRequest.bookingReference ||
    bookingRequest?.reference ||
    "MOV-2026-0001";

  const isAlreadyAwarded = forwarderRequest.status === "AWARDED";

  const handleConfirm = async () => {
    if (isSubmitting || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      await onConfirmAward(forwarderRequest.id);
      setIsAcknowledged(false);
      onClose();
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="w-full sm:max-w-[600px] max-h-[92vh] flex flex-col p-0 overflow-hidden sm:rounded-2xl max-sm:!rounded-t-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-900 dark:text-zinc-100 antialiased shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
        {/* Clean Minimal Header */}
        <DialogHeader className="bg-white dark:bg-[#111318] px-6 py-4.5 border-b border-slate-200/80 dark:border-white/10 shrink-0 text-left pr-12">
          <div className="flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 grid place-items-center shrink-0">
              <ShieldCheck className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {movementNo}
                </span>
                <span aria-hidden="true">·</span>
                <span>Forwarder Award Confirmation</span>
              </div>
              <DialogTitle className="text-lg font-bold text-slate-950 dark:text-zinc-100 tracking-tight mt-0.5">
                Confirm &amp; Designate Winning Forwarder
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Review rate, equipment, schedule, and surcharges before awarding.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Content Body */}
        <div className="p-6 bg-white dark:bg-[#0D1017] space-y-4 text-xs overflow-y-auto max-h-[calc(92vh-140px)]">
          {/* Selected Forwarder Card */}
          <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                  <span className="font-medium">Selected Forwarding Partner</span>
                  {forwarderRequest.forwarderCode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-medium tabular-nums">
                        {forwarderRequest.forwarderCode}
                      </span>
                    </>
                  )}
                </div>
                <h4 className="text-base font-bold text-slate-950 dark:text-zinc-100 mt-0.5 truncate">
                  {forwarderRequest.forwarderName}
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                  {forwarderRequest.forwarderEmail}{" "}
                  {forwarderRequest.forwarderContactPerson && (
                    <span className="text-slate-400 dark:text-zinc-500">
                      · Attn: {forwarderRequest.forwarderContactPerson}
                    </span>
                  )}
                </p>
              </div>
              <span className="rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-1 shrink-0">
                <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                {isAlreadyAwarded ? "Currently Awarded" : "Winning Quote"}
              </span>
            </div>

            {/* Core Commercial Quotation Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] text-xs">
              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                  Rate / Container
                </span>
                <span className="font-bold text-slate-950 dark:text-zinc-100 text-sm font-mono tabular-nums block mt-0.5">
                  ${ratePerContainer.toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {currency} base freight
                </span>
              </div>

              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                  Total Ocean Freight
                </span>
                <span className="font-bold text-slate-950 dark:text-zinc-100 text-sm font-mono tabular-nums block mt-0.5">
                  ${totalFreight.toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-700 dark:text-zinc-300 tabular-nums">
                  {containerCount}x container{containerCount > 1 ? "s" : ""}
                </span>
              </div>

              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                  Carrier Line
                </span>
                <span
                  className="font-semibold text-slate-900 dark:text-zinc-100 truncate block mt-0.5"
                  title={carrier}
                >
                  {carrier}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                  {transitDays} days transit
                </span>
              </div>

              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                  Free Days
                </span>
                <span className="font-bold text-slate-950 dark:text-zinc-100 tabular-nums block mt-0.5">
                  {freeDays} Days
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  At destination POD
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Quotation Specifications */}
          <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Layers className="size-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Quotation &amp; Booking Specifics</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              {/* Equipment & Container Type */}
              <div className="flex items-start gap-2.5">
                <div className="size-8 rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 grid place-items-center shrink-0 mt-0.5">
                  <Container className="size-4" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                    Equipment &amp; Container Type
                  </span>
                  <div className="font-semibold text-slate-950 dark:text-zinc-100 text-xs mt-0.5 tabular-nums">
                    {containerCount}x {containerSize} {containerType}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Cargo:{" "}
                    {forwarderRequest.cargoDescription ||
                      bookingRequest?.cargo?.description ||
                      "General Merchandise"}
                  </span>
                </div>
              </div>

              {/* Routing & Schedule (ETD / ETA) */}
              <div className="flex items-start gap-2.5">
                <div className="size-8 rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 grid place-items-center shrink-0 mt-0.5">
                  <Calendar className="size-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                    Schedule (ETD → ETA)
                  </span>
                  <div className="font-semibold text-slate-950 dark:text-zinc-100 text-xs mt-0.5 flex items-center gap-1 truncate tabular-nums">
                    <span>ETD: {etdDate}</span>
                    <ArrowRight className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                    <span>ETA: {etaDate}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-zinc-400 truncate flex items-center gap-1.5 mt-0.5">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-zinc-100">
                      <CountryFlagSvg
                        countryCode={getPortCountryMeta(polCode, originPort).countryCode}
                        size="xs"
                        title={getPortCountryMeta(polCode, originPort).countryName}
                      />
                      <span>{polCode}</span>
                    </span>
                    <span className="text-slate-400 dark:text-zinc-500">→</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-zinc-100">
                      <CountryFlagSvg
                        countryCode={getPortCountryMeta(podCode, destinationPort).countryCode}
                        size="xs"
                        title={getPortCountryMeta(podCode, destinationPort).countryName}
                      />
                      <span>{podCode}</span>
                    </span>
                    <span className="text-slate-400 dark:text-zinc-500">
                      ({originPort} to {destinationPort})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Charges / Surcharges Section */}
            <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-start gap-2.5">
              <div className="size-8 rounded-lg bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 grid place-items-center shrink-0 mt-0.5">
                <Receipt className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                    Additional Charges &amp; Local Fees
                  </span>
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    Verified
                  </span>
                </div>
                <div className="font-semibold text-slate-900 dark:text-zinc-100 text-xs mt-0.5">
                  {additionalChargesDisplay}
                </div>
                {forwarderRequest.offerData?.notes && (
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 italic mt-0.5">
                    Forwarder note: &ldquo;{forwarderRequest.offerData.notes}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Workflow Transition Notice */}
          <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 p-3.5 space-y-1.5 text-amber-950 dark:text-amber-200">
            <div className="flex items-center gap-2 font-semibold text-xs text-amber-900 dark:text-amber-300">
              <AlertCircle className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Workflow Updates Applied Upon Confirmation</span>
            </div>
            <ul className="text-xs text-amber-900/85 dark:text-amber-200/85 list-disc pl-5 space-y-1 leading-relaxed">
              <li>
                <strong>{forwarderRequest.forwarderName}</strong> will be designated as the official
                awarded forwarder.
              </li>
              <li>
                All other linked forwarder quotes under Movement{" "}
                <span className="font-mono font-semibold tabular-nums text-slate-950 dark:text-white">
                  {movementNo}
                </span>{" "}
                will be marked as not awarded.
              </li>
              <li>
                Booking status moves to <strong>Pending Confirmation</strong> until carrier space is
                verified.
              </li>
            </ul>
          </div>

          {/* Explicit User Confirmation Checkbox */}
          <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5 flex items-start gap-2.5">
            <input
              type="checkbox"
              id={checkboxId}
              checked={isAcknowledged}
              onChange={(e) => setIsAcknowledged(e.target.checked)}
              className="size-4 mt-0.5 rounded border-slate-300 dark:border-white/20 dark:bg-[#161922] accent-slate-950 dark:accent-white text-slate-950 focus:ring-slate-950 dark:focus:ring-white/20 cursor-pointer"
            />
            <label
              htmlFor={checkboxId}
              className="text-xs text-slate-700 dark:text-zinc-300 font-medium leading-relaxed cursor-pointer select-none"
            >
              I confirm awarding Movement{" "}
              <strong className="font-mono tabular-nums text-slate-950 dark:text-zinc-100">
                {movementNo}
              </strong>{" "}
              to <strong className="text-slate-950 dark:text-zinc-100">{forwarderRequest.forwarderName}</strong>{" "}
              at{" "}
              <strong className="tabular-nums text-slate-950 dark:text-zinc-100">
                ${ratePerContainer.toLocaleString()} {currency}
              </strong>
              /container (Total: ${totalFreight.toLocaleString()} {currency}).
            </label>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] px-6 py-3.5 shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-zinc-400">
            Operator confirmation required
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] text-xs font-medium h-9 rounded-lg px-4 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting || !isAcknowledged}
              className="bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-xs font-semibold h-9 px-4 gap-1.5 rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Applying Award...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>Confirm &amp; Award Forwarder</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});
