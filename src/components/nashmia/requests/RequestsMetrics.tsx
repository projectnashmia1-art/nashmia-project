import { memo } from "react";
import { Boxes, Clock, Receipt, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { RequestsStatsSummary } from "@/types/requests";

interface RequestsMetricsProps {
  stats: RequestsStatsSummary;
  onFilterStatus?: (status: string) => void;
  activeStatusFilter?: string;
}

export const RequestsMetrics = memo(function RequestsMetrics({
  stats,
  onFilterStatus,
  activeStatusFilter = "All",
}: RequestsMetricsProps) {
  const cards = [
    {
      key: "All",
      label: "Total Requests",
      sublabel: "All bookings",
      value: stats.total,
      icon: Boxes,
      isSelected: activeStatusFilter === "All" || !activeStatusFilter,
      accentText: "",
    },
    {
      key: "Pending Review",
      label: "Pending Review",
      sublabel: "Awaiting check",
      value: stats.pendingReview,
      icon: Clock,
      isSelected: activeStatusFilter === "Pending Review",
      accentText: "",
    },
    {
      key: "Rate Verification",
      label: "Rate Verification",
      sublabel: "Quotes under review",
      value: stats.rateVerification,
      icon: Receipt,
      isSelected: activeStatusFilter === "Rate Verification",
      accentText: "",
    },
    {
      key: "Urgent",
      label: "Urgent Cut-Offs",
      sublabel: stats.urgentCutoffs > 0 ? "Needs priority" : "On schedule",
      value: stats.urgentCutoffs,
      icon: AlertTriangle,
      isSelected: activeStatusFilter === "Urgent",
      accentText: stats.urgentCutoffs > 0 ? "text-rose-600 dark:text-rose-400" : "",
    },
    {
      key: "Approved",
      label: "Confirmed",
      sublabel: "Bookings released",
      value: stats.approved,
      icon: CheckCircle2,
      isSelected: activeStatusFilter === "Approved",
      accentText: "",
    },
  ];

  return (
    <div className="w-full min-w-0 max-w-full">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onFilterStatus?.(card.key)}
              className={`group flex flex-col justify-between rounded-2xl border p-4 sm:p-4.5 text-left transition-colors duration-150 cursor-pointer min-h-[108px] ${
                card.isSelected
                  ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                  : "border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111318] text-slate-900 dark:text-zinc-100 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[12.5px] font-medium truncate ${
                    card.isSelected
                      ? "text-slate-300 dark:text-slate-600"
                      : "text-slate-500 dark:text-zinc-400"
                  }`}
                >
                  {card.label}
                </span>
                <Icon
                  className={`size-4 shrink-0 stroke-[1.75] ${
                    card.isSelected
                      ? "text-white/80 dark:text-slate-900/80"
                      : card.accentText || "text-slate-400 dark:text-zinc-500"
                  }`}
                />
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span
                  className={`text-[26px] sm:text-[28px] font-semibold tracking-tight leading-none tabular-nums ${
                    card.isSelected
                      ? "text-white dark:text-slate-950"
                      : card.accentText || "text-slate-950 dark:text-zinc-100"
                  }`}
                >
                  {card.value}
                </span>
                <span
                  className={`text-[11px] truncate ${
                    card.isSelected
                      ? "text-slate-400 dark:text-slate-600"
                      : "text-slate-400 dark:text-zinc-500"
                  }`}
                >
                  {card.sublabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});
