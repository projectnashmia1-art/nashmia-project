import { memo } from "react";
import { Plus } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { quickActions } from "@/lib/nashmia-data";
import { iconMap } from "@/components/nashmia/DashboardSections";

export const QuickActionsSection = memo(function QuickActionsSection() {
  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.03)] dark:shadow-none">
      <h3 className="text-[18px] font-semibold text-slate-900 dark:text-zinc-100">Quick Actions</h3>
      <p className="mt-1 text-[13.5px] text-slate-500 dark:text-zinc-400">Start a common operation.</p>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {quickActions.map((a) => {
          const Icon = iconMap[a.icon] ?? Plus;
          if (a.label === "New Booking") {
            return (
              <Link
                key={a.label}
                to="/new-booking"
                className="group flex flex-col items-start gap-3 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-4 transition-colors hover:border-slate-200 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
              >
                <span className="grid size-9 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100 transition-transform duration-150 group-hover:scale-105">
                  <Icon className="size-[17px]" />
                </span>
                <span className="text-[13px] font-semibold text-slate-800 dark:text-zinc-200">{a.label}</span>
              </Link>
            );
          }
          return (
            <button
              key={a.label}
              type="button"
              className="group flex flex-col items-start gap-3 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-4 transition-colors hover:border-slate-200 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
            >
              <span className="grid size-9 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100 transition-transform duration-150 group-hover:scale-105">
                <Icon className="size-[17px]" />
              </span>
              <span className="text-[13px] font-semibold text-slate-800 dark:text-zinc-200">{a.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
});

export default QuickActionsSection;
