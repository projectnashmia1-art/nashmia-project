import { memo, useMemo } from "react";
import { Ship, CheckCircle2, ChevronRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortFlagDisplay } from "@/components/nashmia/common/PortFlagDisplay";
import { BookingConfirmationReceiptCard } from "@/components/nashmia/requests/BookingConfirmationReceiptCard";
import {
  getLocalForwarderRequests,
  getBookingForwarderSummary,
  type BookingForwarderSummary,
} from "@/lib/multi-forwarder-service";
import type {
  BookingRequestRecord,
  RequestPriority,
  ForwarderQuoteRequestRecord,
} from "@/types/requests";

interface RequestsCardGridProps {
  requests: BookingRequestRecord[];
  forwarderRequests?: ForwarderQuoteRequestRecord[];
  onSelectRequest: (request: BookingRequestRecord) => void;
  onApproveRequest: (request: BookingRequestRecord) => void;
  onRequestRevision: (request: BookingRequestRecord) => void;
  onComposeEmail?: (request: BookingRequestRecord) => void;
  onRequestQuotes?: (request: BookingRequestRecord) => void;
  onViewQuotations?: (request: BookingRequestRecord) => void;
  onOpenAwardDrawer?: (request: BookingRequestRecord) => void;
  onConfirmBooking?: (request: BookingRequestRecord) => void;
}

function getPriorityTone(priority: RequestPriority) {
  switch (priority) {
    case "Urgent":
      return { label: "Urgent", className: "text-rose-600 dark:text-rose-400 font-semibold" };
    case "High":
      return { label: "High", className: "text-amber-700 dark:text-amber-300 font-medium" };
    case "Normal":
      return { label: "Normal", className: "text-slate-500 dark:text-zinc-400" };
    case "Flexible":
      return { label: "Flexible", className: "text-slate-500 dark:text-zinc-400" };
  }
}

interface RequestCardGridItemProps {
  req: BookingRequestRecord;
  fwdSummary: BookingForwarderSummary;
  allForwarderRequests: ForwarderQuoteRequestRecord[];
  onSelectRequest: (request: BookingRequestRecord) => void;
  onViewQuotations?: (request: BookingRequestRecord) => void;
  onConfirmBooking?: (request: BookingRequestRecord) => void;
}

const RequestCardGridItem = memo(function RequestCardGridItem({
  req,
  fwdSummary,
  allForwarderRequests,
  onSelectRequest,
  onViewQuotations,
  onConfirmBooking,
}: RequestCardGridItemProps) {
  const isConfirmed =
    req.status === "Approved" ||
    req.status === "Confirmed" ||
    req.status === "Booking Confirmed" ||
    req.confirmationStatus === "CONFIRMED" ||
    Boolean(req.isMovementConfirmed) ||
    Boolean(req.isConfirmed) ||
    Boolean(req.confirmedAt) ||
    fwdSummary.overallStatus === "CONFIRMED";

  if (isConfirmed) {
    return (
      <BookingConfirmationReceiptCard
        key={req.id}
        request={req}
        forwarderRequests={allForwarderRequests}
        onSelectRequest={onSelectRequest}
        onConfirmBooking={onConfirmBooking}
      />
    );
  }

  const priorityMeta = getPriorityTone(req.priority);
  const isAwarded =
    !isConfirmed && (req.status === "Line Allocation" || fwdSummary.overallStatus === "AWARDED");
  const statusText = isAwarded ? "Awarded" : req.status;

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111318] p-5 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20">
      <div>
        {/* Header: Reference & Unboxed Status Metadata */}
        <div className="flex items-baseline justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-white/[0.06]">
          <button
            type="button"
            onClick={() => onSelectRequest(req)}
            className="font-mono text-[13.5px] font-semibold tracking-tight text-slate-950 dark:text-zinc-100 hover:underline text-left tabular-nums cursor-pointer truncate"
          >
            {req.movementNumber || req.reference}
          </button>

          <div className="flex items-center gap-1.5 text-[11.5px] shrink-0">
            <span className={priorityMeta.className}>{priorityMeta.label}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
              ·
            </span>
            <span className="font-medium text-slate-700 dark:text-zinc-300">{statusText}</span>
          </div>
        </div>

        {/* Route & Schedule (Clean Whitespace, No Nested Box) */}
        <div className="py-3.5 border-b border-slate-100 dark:border-white/[0.06]">
          <div className="flex items-center justify-between gap-2">
            <PortFlagDisplay
              portCode={req.polCode}
              portName={req.polName}
              align="left"
              size="md"
              className="max-w-[42%]"
            />

            <ArrowRight className="size-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />

            <PortFlagDisplay
              portCode={req.podCode}
              portName={req.podName}
              align="right"
              size="md"
              className="max-w-[42%]"
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
            <span>
              ETD{" "}
              <span className="font-medium text-slate-800 dark:text-zinc-200">
                {req.requestedEtd}
              </span>
            </span>
            {req.estimatedEta && (
              <span>
                ETA{" "}
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {req.estimatedEta}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Parties & Specs 2x2 Grid */}
        <div className="pt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 text-[12.5px]">
          <div className="min-w-0">
            <div className="text-[11px] text-slate-400 dark:text-zinc-500">Buyer</div>
            <div className="mt-0.5 font-medium text-slate-900 dark:text-zinc-100 truncate">
              {req.buyerName}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-slate-400 dark:text-zinc-500">Supplier</div>
            <div
              className="mt-0.5 font-medium text-slate-800 dark:text-zinc-200 truncate"
              title={`${req.supplierName} (${req.supplierLoadPoint || req.supplierCity || req.polName})`}
            >
              {req.supplierName}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-slate-400 dark:text-zinc-500">Equipment</div>
            <div className="mt-0.5 font-medium text-slate-900 dark:text-zinc-100 tabular-nums truncate">
              {req.containerCount}x {req.containerSize}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-slate-400 dark:text-zinc-500">Target Freight</div>
            <div className="mt-0.5 font-semibold text-slate-950 dark:text-zinc-100 tabular-nums truncate">
              ${req.totalFreight.toLocaleString()}{" "}
              <span className="text-[10.5px] font-normal text-slate-400 dark:text-zinc-500">
                {req.currency}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 dark:border-white/[0.06] pt-3.5">
        <Button
          type="button"
          size="sm"
          onClick={() => onConfirmBooking?.(req)}
          className="flex-1 h-8.5 gap-1.5 bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-xs font-medium cursor-pointer"
          title="Confirm booking with forwarder and update movement"
        >
          <CheckCircle2 className="size-3.5 text-emerald-400 dark:text-emerald-600" />
          <span>Confirm</span>
        </Button>

        {fwdSummary.quotationsReceived > 0 && onViewQuotations && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onViewQuotations(req)}
            className="h-8.5 px-2.5 text-xs text-slate-700 dark:text-zinc-200 border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] hover:bg-slate-50 dark:hover:bg-white/[0.05] tabular-nums cursor-pointer"
          >
            Quotes ({fwdSummary.quotationsReceived})
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onSelectRequest(req)}
          className="h-8.5 px-2.5 text-xs text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white font-medium cursor-pointer"
          title="View full booking details"
        >
          Details
          <ChevronRight className="size-3.5 ml-0.5" />
        </Button>
      </div>
    </article>
  );
});

export const RequestsCardGrid = memo(function RequestsCardGrid({
  requests,
  forwarderRequests,
  onSelectRequest,
  onViewQuotations,
  onConfirmBooking,
}: RequestsCardGridProps) {
  const allForwarderRequests = useMemo(() => {
    const fromProps = forwarderRequests || [];
    const fromLocal = getLocalForwarderRequests();
    const map = new Map<string, ForwarderQuoteRequestRecord>();
    for (const r of fromLocal) {
      if (r?.id) map.set(r.id, r);
    }
    for (const r of fromProps) {
      if (r?.id) map.set(r.id, r);
    }
    return Array.from(map.values());
  }, [forwarderRequests]);

  const forwarderSummaryMap = useMemo(() => {
    const map = new Map<string, BookingForwarderSummary>();
    for (const req of requests) {
      const summary = getBookingForwarderSummary(
        req.movementNumber || req.bookingReference || req.id,
        allForwarderRequests,
      );
      map.set(req.id, summary);
    }
    return map;
  }, [requests, allForwarderRequests]);

  const defaultSummary: BookingForwarderSummary = useMemo(
    () => ({
      movementNumber: "",
      totalForwarders: 0,
      quotationsReceived: 0,
      pendingReplies: 0,
      declinedCount: 0,
      overallStatus: "NO_FORWARDERS",
    }),
    [],
  );

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-white/60 dark:bg-[#111318]/60 p-12 text-center">
        <Ship className="size-6 text-slate-400 dark:text-zinc-500" />
        <h3 className="mt-3 text-[15px] font-semibold text-slate-950 dark:text-zinc-100">
          No Booking Requests Found
        </h3>
        <p className="mt-1 max-w-md text-[13px] text-slate-500 dark:text-zinc-400">
          Try adjusting your search query, status tabs, or shipping line filters.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {requests.map((req) => (
        <RequestCardGridItem
          key={req.id}
          req={req}
          fwdSummary={forwarderSummaryMap.get(req.id) || defaultSummary}
          allForwarderRequests={allForwarderRequests}
          onSelectRequest={onSelectRequest}
          onViewQuotations={onViewQuotations}
          onConfirmBooking={onConfirmBooking}
        />
      ))}
    </div>
  );
});
