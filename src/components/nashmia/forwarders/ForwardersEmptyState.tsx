import { Plus, RotateCcw, Search, Send } from "lucide-react";

interface ForwardersEmptyStateProps {
  isSearchEmpty?: boolean;
  onResetFilters: () => void;
  onAddForwarder: () => void;
}

export function ForwardersEmptyState({
  isSearchEmpty = false,
  onResetFilters,
  onAddForwarder,
}: ForwardersEmptyStateProps) {
  if (isSearchEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-6 py-16 text-center shadow-2xs">
        <div className="grid size-14 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-600 dark:text-zinc-300">
          <Search className="size-6 stroke-[1.75]" />
        </div>
        <h3 className="mt-4 text-[18px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
          No Forwarders Found
        </h3>
        <p className="mt-1.5 max-w-md text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
          No booking agents match your current search criteria or active filters.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-4 text-[13px] font-semibold text-slate-700 dark:text-zinc-200 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <RotateCcw className="size-3.5 text-slate-400 dark:text-zinc-500" />
          <span>Clear Filters</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-6 py-20 text-center shadow-2xs">
      <div className="grid size-16 place-items-center rounded-2xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100">
        <Send className="size-7 stroke-[1.75]" />
      </div>
      <h3 className="mt-5 text-[20px] font-bold tracking-tight text-slate-950 dark:text-zinc-100">
        No Forwarders Yet
      </h3>
      <p className="mt-1.5 max-w-md text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
        Add your booking agents to start managing booking requests and agreed rates.
      </p>
      <button
        type="button"
        onClick={onAddForwarder}
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 px-5 text-[13px] font-semibold text-white transition-colors cursor-pointer"
      >
        <Plus className="size-4" />
        <span>Add Forwarder</span>
      </button>
    </div>
  );
}
