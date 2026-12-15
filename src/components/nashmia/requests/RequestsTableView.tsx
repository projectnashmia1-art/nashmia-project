import { memo, useMemo } from "react";
import { CheckCircle2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPortCountryMeta } from "@/lib/port-flags";
import { CountryFlagSvg } from "@/components/nashmia/common/CountryFlagSvg";
import {
  getLocalForwarderRequests,
  getBookingForwarderSummary,
  type BookingForwarderSummary,
} from "@/lib/multi-forwarder-service";
import type { BookingRequestRecord, ForwarderQuoteRequestRecord } from "@/types/requests";

interface RequestsTableViewProps {
  requests: BookingRequestRecord[];
  forwarderRequests?: ForwarderQuoteRequestRecord[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onSelectRequest: (request: BookingRequestRecord) => void;
  onApproveRequest: (request: BookingRequestRecord) => void;
  onRequestRevision: (request: BookingRequestRecord) => void;
  onComposeEmail?: (request: BookingRequestRecord) => void;
  onRequestQuotes?: (request: BookingRequestRecord) => void;
  onViewQuotations?: (request: BookingRequestRecord) => void;
  onOpenAwardDrawer?: (request: BookingRequestRecord) => void;
  onConfirmBooking?: (request: BookingRequestRecord) => void;
}

interface RequestTableRowItemProps {
  req: BookingRequestRecord;
  isSelected: boolean;
  fwdSummary: BookingForwarderSummary;
  onToggleSelect: (id: string) => void;
  onSelectRequest: (request: BookingRequestRecord) => void;
  onOpenAwardDrawer?: (request: BookingRequestRecord) => void;
  onViewQuotations?: (request: BookingRequestRecord) => void;
  onRequestQuotes?: (request: BookingRequestRecord) => void;
  onConfirmBooking?: (request: BookingRequestRecord) => void;
}

const RequestTableRowItem = memo(function RequestTableRowItem({
  req,
  isSelected,
  fwdSummary,
  onToggleSelect,
  onSelectRequest,
  onOpenAwardDrawer,
  onViewQuotations,
  onRequestQuotes,
  onConfirmBooking,
}: RequestTableRowItemProps) {
  const isConfirmed =
    req.status === "Approved" ||
    req.status === "Confirmed" ||
    req.status === "Booking Confirmed" ||
    req.confirmationStatus === "CONFIRMED" ||
    Boolean(req.isMovementConfirmed) ||
    Boolean(req.confirmedAt) ||
    fwdSummary.overallStatus === "CONFIRMED";

  const isAwarded =
    !isConfirmed && (req.status === "Line Allocation" || fwdSummary.overallStatus === "AWARDED");

  const isOffers =
    !isConfirmed &&
    !isAwarded &&
    (fwdSummary.overallStatus === "OFFERS_RECEIVED" || req.status === "Rate Verification");

  const polMeta = getPortCountryMeta(req.polCode, req.polName);
  const podMeta = getPortCountryMeta(req.podCode, req.podName);

  const priorityTone =
    req.priority === "Urgent"
      ? "text-rose-600 dark:text-rose-400 font-semibold"
      : req.priority === "High"
        ? "text-amber-700 dark:text-amber-300 font-medium"
        : "text-slate-400 dark:text-zinc-500";

  return (
    <tr
      className={`transition-colors ${
        isSelected
          ? "bg-slate-50 dark:bg-white/[0.06]"
          : "hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
      }`}
    >
      <td className="px-4 py-3">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(req.id)}
          className="rounded border-slate-300 dark:border-white/20 dark:bg-[#161922] text-slate-900 dark:text-zinc-100 focus:ring-slate-900 dark:focus:ring-white/20"
          aria-label={`Select request ${req.reference}`}
        />
      </td>

      {/* Reference & Priority */}
      <td className="px-4 py-3">
        <button
          type="button"
          onClick={() => onSelectRequest(req)}
          className="text-left font-mono text-[13px] font-semibold text-slate-950 dark:text-zinc-100 hover:underline tabular-nums cursor-pointer"
        >
          {req.movementNumber || req.reference}
        </button>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
          <span className={priorityTone}>{req.priority}</span>
          {req.bookingReference && req.bookingReference !== req.movementNumber && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
                ·
              </span>
              <span className="font-mono text-slate-400 dark:text-zinc-500">
                {req.bookingReference}
              </span>
            </>
          )}
        </div>
      </td>

      {/* Buyer & Supplier */}
      <td className="px-4 py-3 max-w-[200px]">
        <p className="font-medium text-slate-900 dark:text-zinc-100 truncate">{req.buyerName}</p>
        <p
          className="text-[11.5px] text-slate-400 dark:text-zinc-500 truncate"
          title={req.supplierName}
        >
          {req.supplierName}
        </p>
      </td>

      {/* Route */}
      <td className="px-4 py-3 whitespace-nowrap">
        <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-zinc-100">
          <CountryFlagSvg countryCode={polMeta.countryCode} size="xs" title={polMeta.countryName} />
          <span>{req.polCode}</span>
          <span className="text-slate-400 dark:text-zinc-500">→</span>
          <CountryFlagSvg countryCode={podMeta.countryCode} size="xs" title={podMeta.countryName} />
          <span>{req.podCode}</span>
        </div>
        <p className="text-[11px] text-slate-400 dark:text-zinc-500 tabular-nums mt-0.5">
          ETD {req.requestedEtd}
        </p>
      </td>

      {/* Equipment */}
      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
        <p className="font-medium text-slate-900 dark:text-zinc-100">
          {req.containerCount}x {req.containerSize}
        </p>
        <p className="text-[11px] text-slate-400 dark:text-zinc-500">
          {req.containerType || "High Cube Dry"}
        </p>
      </td>

      {/* Forwarder Quotes */}
      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
        <div className="text-[12.5px] font-medium text-slate-800 dark:text-zinc-200">
          {fwdSummary.quotationsReceived} / {fwdSummary.totalForwarders} quotes
        </div>
        <div className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
          {fwdSummary.pendingReplies} pending
        </div>
      </td>

      {/* Status */}
      <td className="px-4 py-3 whitespace-nowrap">
        {isConfirmed ? (
          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="size-3.5" />
            Confirmed
          </span>
        ) : req.confirmationStatus === "PENDING" || isAwarded ? (
          <span className="text-[12px] font-medium text-slate-800 dark:text-zinc-200">
            Pending Confirmation
          </span>
        ) : isOffers ? (
          <span className="text-[12px] font-medium text-indigo-700 dark:text-indigo-300">
            Offers Received
          </span>
        ) : (
          <span className="text-[12px] text-slate-600 dark:text-zinc-300">{req.status}</span>
        )}
      </td>

      {/* Award Status */}
      <td className="px-4 py-3 whitespace-nowrap">
        <button
          type="button"
          onClick={() => {
            if (onOpenAwardDrawer) {
              onOpenAwardDrawer(req);
            } else if (onViewQuotations) {
              onViewQuotations(req);
            }
          }}
          className="cursor-pointer hover:underline text-left text-[12px]"
          title="Open Award Status & Rates Drawer"
        >
          {isAwarded && (fwdSummary.awardedForwarder || req.forwarderName) ? (
            <span className="font-medium text-slate-950 dark:text-zinc-100">
              {fwdSummary.awardedForwarder || req.forwarderName}
            </span>
          ) : fwdSummary.quotationsReceived > 0 ? (
            <span className="font-medium text-slate-800 dark:text-zinc-200 tabular-nums">
              {fwdSummary.bestRate
                ? `Best $${fwdSummary.bestRate.toLocaleString()}`
                : `${fwdSummary.quotationsReceived} quotes`}
            </span>
          ) : (
            <span className="text-slate-400 dark:text-zinc-500">Awaiting quotes</span>
          )}
        </button>
      </td>

      {/* Actions */}
      <td className="px-4 py-3 text-right whitespace-nowrap">
        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            size="sm"
            onClick={() => onConfirmBooking?.(req)}
            className="h-7.5 bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 px-2.5 text-[11.5px] font-medium gap-1 cursor-pointer"
          >
            <CheckCircle2 className="size-3 text-emerald-400 dark:text-emerald-600" />
            {isConfirmed ? "Confirmed" : "Confirm"}
          </Button>

          {(onViewQuotations || onRequestQuotes) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => (onViewQuotations ? onViewQuotations(req) : onRequestQuotes?.(req))}
              className="h-7.5 border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] hover:bg-slate-50 dark:hover:bg-white/[0.05] text-slate-700 dark:text-zinc-200 px-2.5 text-[11.5px] font-medium gap-1 tabular-nums cursor-pointer"
            >
              <Users className="size-3" />
              {fwdSummary.quotationsReceived}
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onSelectRequest(req)}
            className="h-7.5 px-2 text-[11.5px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white cursor-pointer"
          >
            Details
          </Button>
        </div>
      </td>
    </tr>
  );
});

interface RequestMobileCardItemProps {
  req: BookingRequestRecord;
  isSelected: boolean;
  fwdSummary: BookingForwarderSummary;
  onToggleSelect: (id: string) => void;
  onSelectRequest: (request: BookingRequestRecord) => void;
  onViewQuotations?: (request: BookingRequestRecord) => void;
  onRequestQuotes?: (request: BookingRequestRecord) => void;
}

const RequestMobileCardItem = memo(function RequestMobileCardItem({
  req,
  isSelected,
  fwdSummary,
  onToggleSelect,
  onSelectRequest,
  onViewQuotations,
  onRequestQuotes,
}: RequestMobileCardItemProps) {
  const isConfirmed =
    req.status === "Approved" ||
    req.status === "Confirmed" ||
    req.status === "Booking Confirmed" ||
    req.confirmationStatus === "CONFIRMED" ||
    Boolean(req.isMovementConfirmed) ||
    Boolean(req.isConfirmed) ||
    Boolean(req.confirmedAt) ||
    fwdSummary.overallStatus === "CONFIRMED";

  const polMeta = getPortCountryMeta(req.polCode, req.polName);
  const podMeta = getPortCountryMeta(req.podCode, req.podName);

  return (
    <div
      onClick={() => onSelectRequest(req)}
      className={`p-4 space-y-3 cursor-pointer transition-colors ${
        isSelected
          ? "bg-slate-50 dark:bg-white/[0.06]"
          : "active:bg-slate-50 dark:active:bg-white/[0.04]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => {
              e.stopPropagation();
              onToggleSelect(req.id);
            }}
            className="rounded border-slate-300 dark:border-white/20 dark:bg-[#161922] text-slate-900 dark:text-zinc-100 size-4 shrink-0"
            aria-label={`Select request ${req.reference}`}
          />
          <span className="font-mono font-semibold text-sm text-slate-950 dark:text-zinc-100 tabular-nums truncate">
            {req.movementNumber || req.reference}
          </span>
        </div>

        <span
          className={`text-[11.5px] font-medium shrink-0 ${
            isConfirmed
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-slate-600 dark:text-zinc-300"
          }`}
        >
          {isConfirmed ? "Confirmed" : req.status}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-800 dark:text-zinc-200">
        <div className="flex items-center gap-1.5 font-medium">
          <CountryFlagSvg countryCode={polMeta.countryCode} size="xs" title={polMeta.countryName} />
          <span>{req.polCode}</span>
          <span className="text-slate-400 dark:text-zinc-500">→</span>
          <CountryFlagSvg countryCode={podMeta.countryCode} size="xs" title={podMeta.countryName} />
          <span>{req.podCode}</span>
        </div>
        <span className="text-[11px] text-slate-400 dark:text-zinc-500 tabular-nums">
          ETD {req.requestedEtd}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-zinc-400">
        <span className="truncate font-medium text-slate-800 dark:text-zinc-200">
          {req.buyerName}
        </span>
        <span className="tabular-nums shrink-0 ml-2">
          {req.containerCount}x {req.containerSize}
        </span>
      </div>

      <div
        className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06]"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-[11.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
          {fwdSummary.quotationsReceived} / {fwdSummary.totalForwarders} quotes
        </span>
        <div className="flex items-center gap-2">
          {(onViewQuotations || onRequestQuotes) && (
            <Button
              type="button"
              size="sm"
              onClick={() => (onViewQuotations ? onViewQuotations(req) : onRequestQuotes?.(req))}
              className="h-8 bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 px-3 text-xs font-medium text-white dark:text-slate-950"
            >
              Quotes ({fwdSummary.quotationsReceived})
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onSelectRequest(req)}
            className="h-8 px-2.5 text-xs text-slate-600 dark:text-zinc-300"
          >
            Details
          </Button>
        </div>
      </div>
    </div>
  );
});

export const RequestsTableView = memo(function RequestsTableView({
  requests,
  forwarderRequests,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onSelectRequest,
  onRequestQuotes,
  onViewQuotations,
  onOpenAwardDrawer,
  onConfirmBooking,
}: RequestsTableViewProps) {
  const isAllSelected = requests.length > 0 && selectedIds.length === requests.length;
  const localList = useMemo(() => getLocalForwarderRequests(), []);
  const allForwarderRequests =
    forwarderRequests && forwarderRequests.length > 0 ? forwarderRequests : localList;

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

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-white/15 bg-white/60 dark:bg-[#111318]/60 p-12 text-center">
        <p className="text-[13.5px] font-medium text-slate-500 dark:text-zinc-400">
          No requests match current table filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111318]">
      {/* Mobile List */}
      <div className="md:hidden divide-y divide-slate-100 dark:divide-white/[0.06]">
        {requests.map((req) => (
          <RequestMobileCardItem
            key={req.id}
            req={req}
            isSelected={selectedSet.has(req.id)}
            fwdSummary={forwarderSummaryMap.get(req.id) || defaultSummary}
            onToggleSelect={onToggleSelect}
            onSelectRequest={onSelectRequest}
            onViewQuotations={onViewQuotations}
            onRequestQuotes={onRequestQuotes}
          />
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.02] text-[11.5px] font-medium text-slate-500 dark:text-zinc-400">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={onToggleSelectAll}
                  className="rounded border-slate-300 dark:border-white/20 dark:bg-[#111318] text-slate-900 dark:text-zinc-100 focus:ring-slate-900 dark:focus:ring-white/20"
                  aria-label="Select all requests"
                />
              </th>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Buyer & Supplier</th>
              <th className="px-4 py-3">Route</th>
              <th className="px-4 py-3">Equipment</th>
              <th className="px-4 py-3">Quotes</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Award</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {requests.map((req) => (
              <RequestTableRowItem
                key={req.id}
                req={req}
                isSelected={selectedSet.has(req.id)}
                fwdSummary={forwarderSummaryMap.get(req.id) || defaultSummary}
                onToggleSelect={onToggleSelect}
                onSelectRequest={onSelectRequest}
                onOpenAwardDrawer={onOpenAwardDrawer}
                onViewQuotations={onViewQuotations}
                onRequestQuotes={onRequestQuotes}
                onConfirmBooking={onConfirmBooking}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
