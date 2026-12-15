import { memo } from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import {
  useDashboardData,
  DEFAULT_ATTENTION,
  iconMap,
} from "@/components/nashmia/DashboardSections";
import { NeedsAttentionSkeleton } from "@/components/nashmia/skeletons/DashboardSkeletons";

export const NeedsAttentionSection = memo(function NeedsAttentionSection() {
  const { metrics, isLoading } = useDashboardData();
  const navigate = useNavigate();
  const safeAttentionList =
    metrics?.attention && metrics.attention.length > 0 ? metrics.attention : DEFAULT_ATTENTION;

  if (isLoading && (!metrics || !metrics.attention || metrics.attention.length === 0)) {
    return <NeedsAttentionSkeleton />;
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.03)] dark:shadow-none">
      <h3 className="text-[18px] font-semibold text-slate-900 dark:text-zinc-100">Needs Attention</h3>
      <p className="mt-1 text-[13.5px] text-slate-500 dark:text-zinc-400">Items waiting on an operator decision.</p>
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

export default NeedsAttentionSection;
