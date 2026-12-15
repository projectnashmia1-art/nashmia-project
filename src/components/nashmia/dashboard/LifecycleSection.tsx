import { memo } from "react";
import { Container, Check, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useDashboardData, DEFAULT_LIFECYCLE } from "@/components/nashmia/DashboardSections";
import { LifecycleSkeleton } from "@/components/nashmia/skeletons/DashboardSkeletons";

export const LifecycleSection = memo(function LifecycleSection() {
  const { metrics, isLoading } = useDashboardData();
  const safeLifecycleList =
    metrics?.lifecycle && metrics.lifecycle.length > 0 ? metrics.lifecycle : DEFAULT_LIFECYCLE;
  const max = Math.max(...safeLifecycleList.map((s) => s.count), 1);
  const totalContainersInPipeline = safeLifecycleList.reduce(
    (acc, curr) => acc + (curr.count || 0),
    0,
  );

  if (isLoading && (!metrics || !metrics.lifecycle || metrics.lifecycle.length === 0)) {
    return <LifecycleSkeleton />;
  }

  return (
    <section className="relative overflow-hidden rounded-[24px] sm:rounded-[26px] border border-slate-100/90 dark:border-white/10 bg-white dark:bg-[#111318] p-5 sm:p-6 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.06),0_2px_6px_-1px_rgba(0,0,0,0.02)] dark:shadow-none transition-all duration-300">
      {/* Soft subtle warm ambient background glow matching the fintech theme */}
      <div className="pointer-events-none absolute -top-16 -right-12 h-60 w-80 bg-gradient-to-br from-amber-400/15 via-slate-400/10 to-transparent dark:from-white/[0.04] dark:via-transparent blur-3xl opacity-50 -z-10" />

      {/* Header with icon, title, count pill and status legend pills */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100/90 dark:border-white/10 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="size-11 sm:size-12 rounded-full border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shadow-2xs shrink-0">
            <Container className="size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-[18px] sm:text-[20px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight leading-snug">
                Container Lifecycle
              </h3>
              <span className="hidden sm:inline-flex items-center rounded-full bg-slate-100/90 dark:bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-zinc-300 border border-slate-200/60 dark:border-white/10 font-mono">
                {totalContainersInPipeline} in pipeline
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-slate-500 dark:text-zinc-400 font-normal">
              Real-time stage distribution across freight & cargo milestones.
            </p>
          </div>
        </div>

        {/* Status Legends in clean frosted pills */}
        <div className="flex items-center gap-2 sm:gap-2.5 text-[11.5px] font-medium">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50/80 dark:bg-emerald-500/15 px-2.5 py-1 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-500/30 shadow-2xs">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 dark:bg-white/[0.08] px-2.5 py-1 text-slate-900 dark:text-zinc-100 border border-slate-900/20 dark:border-white/15 shadow-2xs">
            <span className="size-1.5 rounded-full bg-slate-950 dark:bg-white animate-pulse" />
            Active Gate
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 dark:bg-white/[0.04] px-2.5 py-1 text-slate-500 dark:text-zinc-400 border border-slate-200/60 dark:border-white/10 shadow-2xs">
            <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600" />
            Upcoming
          </span>
        </div>
      </div>

      {/* Connected Stage Cards Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
        {safeLifecycleList.map((s, i) => {
          const percent = Math.min(100, Math.round((s.count / max) * 100));
          const isActive = s.state === "active";
          const isComplete = s.state === "complete";

          return (
            <div
              key={s.stage}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-[20px] p-3 sm:p-3.5 text-center transition-all duration-300 hover:-translate-y-1",
                isActive &&
                  "border border-slate-900/35 dark:border-white/25 bg-gradient-to-b from-slate-100/90 via-slate-50/70 to-white dark:from-white/[0.08] dark:via-white/[0.04] dark:to-[#161922] shadow-[0_8px_22px_-6px_rgba(15,23,42,0.22)] dark:shadow-none ring-1 ring-slate-900/20 dark:ring-white/15",
                isComplete &&
                  "border border-emerald-100/90 dark:border-emerald-500/25 bg-gradient-to-b from-emerald-50/40 via-emerald-50/15 to-white dark:from-emerald-500/10 dark:via-emerald-500/[0.04] dark:to-[#161922] shadow-[0_4px_16px_-4px_rgba(16,185,129,0.08)] dark:shadow-none hover:border-emerald-200 dark:hover:border-emerald-500/40",
                !isActive &&
                  !isComplete &&
                  "border border-slate-100 dark:border-white/10 bg-slate-50/40 dark:bg-[#161922]/70 shadow-2xs hover:border-slate-200 dark:hover:border-white/20 hover:bg-white dark:hover:bg-[#161922]",
              )}
            >
              {/* Step badge pill */}
              <div className="flex items-center justify-center">
                <span
                  className={cn(
                    "flex size-7.5 items-center justify-center rounded-full text-[11px] font-bold transition-all duration-200",
                    isActive &&
                      "bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-[0_0_12px_rgba(15,23,42,0.5)] dark:shadow-none ring-4 ring-slate-900/10 dark:ring-white/10",
                    isComplete &&
                      "bg-emerald-500 text-white shadow-[0_0_8px_rgba(16,185,129,0.35)]",
                    !isActive && !isComplete && "border border-slate-200 dark:border-white/15 bg-white dark:bg-[#111318] text-slate-400 dark:text-zinc-500",
                  )}
                >
                  {isComplete ? <Check className="size-3 stroke-[3]" /> : i + 1}
                </span>
              </div>

              {/* Stage Title */}
              <p className="mt-2.5 text-[11.5px] font-semibold leading-tight tracking-tight text-slate-800 dark:text-zinc-200 min-h-[28px] flex items-center justify-center">
                {s.stage}
              </p>

              {/* Big Metric Value */}
              <p className="font-mono mt-1.5 text-[22px] sm:text-[24px] font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                {s.count}
              </p>

              {/* Mini Progress capsule indicator */}
              <div className="mt-2.5 w-full">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100/90 dark:bg-white/[0.08]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      isActive
                        ? "bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-300"
                        : isComplete
                          ? "bg-emerald-500"
                          : "bg-slate-300/70 dark:bg-zinc-600/70",
                    )}
                    style={{ width: `${Math.max(percent, s.count > 0 ? 15 : 6)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Footer Info Ribbon */}
      <div className="mt-5 pt-3.5 border-t border-slate-100/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-[12px] text-slate-500 dark:text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-slate-950 dark:bg-white" />
          <span>Automated EDI tracking & milestone updates enabled</span>
        </div>
        <Link
          to="/requests"
          className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-zinc-100 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <span>View Requests & Quotations</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </section>
  );
});

export default LifecycleSection;
