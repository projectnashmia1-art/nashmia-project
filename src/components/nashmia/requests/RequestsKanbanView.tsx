import { memo } from "react";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPortCountryMeta } from "@/lib/port-flags";
import { CountryFlagSvg } from "@/components/nashmia/common/CountryFlagSvg";
import { BookingConfirmationReceiptCard } from "@/components/nashmia/requests/BookingConfirmationReceiptCard";
import type { BookingRequestRecord, RequestStatus } from "@/types/requests";

interface RequestsKanbanViewProps {
  requests: BookingRequestRecord[];
  onSelectRequest: (request: BookingRequestRecord) => void;
  onApproveRequest: (request: BookingRequestRecord) => void;
  onRequestRevision: (request: BookingRequestRecord) => void;
  onConfirmBooking?: (request: BookingRequestRecord) => void;
}

interface KanbanColumn {
  id: RequestStatus;
  title: string;
}

const COLUMNS: KanbanColumn[] = [
  { id: "Pending Review", title: "Pending Review" },
  { id: "Rate Verification", title: "Rate Verification" },
  { id: "Line Allocation", title: "Line Allocation" },
  { id: "Approved", title: "Confirmed" },
  { id: "Revision Requested", title: "Needs Revision" },
];

export const RequestsKanbanView = memo(function RequestsKanbanView({
  requests,
  onSelectRequest,
  onConfirmBooking,
}: RequestsKanbanViewProps) {
  return (
    <div className="grid grid-cols-1 gap-4 overflow-x-auto pb-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {COLUMNS.map((col) => {
        const colRequests = requests.filter((r) => {
          if (col.id === "Approved") {
            return (
              r.status === "Approved" ||
              r.status === "Confirmed" ||
              r.status === "Booking Confirmed" ||
              r.confirmationStatus === "CONFIRMED" ||
              Boolean(r.isMovementConfirmed) ||
              Boolean(r.isConfirmed)
            );
          }
          return r.status === col.id;
        });

        return (
          <div
            key={col.id}
            className="flex flex-col rounded-2xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-50/50 dark:bg-[#111318]/60 p-3"
          >
            {/* Minimal Column Header */}
            <div className="flex items-center justify-between px-1.5 pb-2.5 border-b border-slate-200/70 dark:border-white/[0.06]">
              <span className="text-[12.5px] font-semibold text-slate-800 dark:text-zinc-200">
                {col.title}
              </span>
              <span className="text-[11.5px] font-medium text-slate-400 dark:text-zinc-500 tabular-nums">
                {colRequests.length}
              </span>
            </div>

            {/* Cards List */}
            <div className="mt-3 flex flex-1 flex-col gap-2.5">
              {colRequests.length === 0 ? (
                <div className="grid flex-1 place-items-center rounded-xl border border-dashed border-slate-200/80 dark:border-white/[0.08] p-6 text-center text-[12px] text-slate-400 dark:text-zinc-500">
                  No requests
                </div>
              ) : (
                colRequests.map((req) => {
                  const isConfirmed =
                    req.status === "Approved" ||
                    req.status === "Confirmed" ||
                    req.status === "Booking Confirmed" ||
                    req.confirmationStatus === "CONFIRMED" ||
                    Boolean(req.isMovementConfirmed) ||
                    Boolean(req.isConfirmed) ||
                    Boolean(req.confirmedAt);

                  if (isConfirmed) {
                    return (
                      <BookingConfirmationReceiptCard
                        key={req.id}
                        request={req}
                        onSelectRequest={onSelectRequest}
                        onConfirmBooking={onConfirmBooking}
                      />
                    );
                  }

                  return (
                    <div
                      key={req.id}
                      onClick={() => onSelectRequest(req)}
                      className="cursor-pointer rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#161922] p-3.5 transition-colors hover:border-slate-300 dark:hover:border-white/20"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold text-slate-950 dark:text-zinc-100 tabular-nums truncate">
                          {req.movementNumber || req.reference}
                        </span>
                        <span
                          className={`text-[11px] shrink-0 ${
                            req.priority === "Urgent"
                              ? "text-rose-600 dark:text-rose-400 font-semibold"
                              : req.priority === "High"
                                ? "text-amber-700 dark:text-amber-300 font-medium"
                                : "text-slate-400 dark:text-zinc-500"
                          }`}
                        >
                          {req.priority}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[12.5px] font-medium text-slate-900 dark:text-zinc-100 line-clamp-1">
                        {req.buyerName}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 line-clamp-1">
                        {req.supplierName}
                      </p>

                      {/* Route */}
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11.5px] font-medium text-slate-800 dark:text-zinc-200">
                        <span className="flex items-center gap-1.5">
                          <CountryFlagSvg
                            countryCode={getPortCountryMeta(req.polCode, req.polName).countryCode}
                            size="xs"
                            title={getPortCountryMeta(req.polCode, req.polName).countryName}
                          />
                          <span>{req.polCode}</span>
                        </span>
                        <ArrowRight className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                        <span className="flex items-center gap-1.5">
                          <span>{req.podCode}</span>
                          <CountryFlagSvg
                            countryCode={getPortCountryMeta(req.podCode, req.podName).countryCode}
                            size="xs"
                            title={getPortCountryMeta(req.podCode, req.podName).countryName}
                          />
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11.5px] tabular-nums">
                        <span className="text-slate-500 dark:text-zinc-400">
                          {req.containerCount}x {req.containerSize}
                        </span>
                        <span className="font-semibold text-slate-950 dark:text-zinc-100">
                          ${req.totalFreight.toLocaleString()}
                        </span>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                        <Button
                          type="button"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onConfirmBooking?.(req);
                          }}
                          className="w-full h-7.5 bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-[11.5px] font-medium gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="size-3 text-emerald-400 dark:text-emerald-600" />
                          <span>Confirm</span>
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
});
