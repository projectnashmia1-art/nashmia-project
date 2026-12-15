import { Plus, RotateCcw, SearchX, Users } from "lucide-react";

interface BuyersEmptyStateProps {
  isSearchEmpty?: boolean;
  onResetFilters?: () => void;
  onAddBuyer?: () => void;
}

export function BuyersEmptyState({
  isSearchEmpty,
  onResetFilters,
  onAddBuyer,
}: BuyersEmptyStateProps) {
  if (isSearchEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-6 py-16 text-center shadow-2xs">
        <div className="grid size-12 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200">
          <SearchX className="size-6 stroke-[1.75]" />
        </div>
        <h3 className="mt-4 text-[18px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
          No matching buyers found
        </h3>
        <p className="mt-1.5 max-w-sm text-[13.5px] text-slate-500 dark:text-zinc-400">
          We couldn't find any buyers matching your current search query or active filter selection.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-4 text-[13px] font-semibold text-slate-700 dark:text-zinc-200 transition-colors hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06] active:scale-[0.99] cursor-pointer"
          >
            <RotateCcw className="size-3.5 text-slate-400 dark:text-zinc-400" />
            <span>Clear Filters & Reset</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-6 py-20 text-center shadow-2xs">
      <div className="grid size-14 place-items-center rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950">
        <Users className="size-7 stroke-[1.75]" />
      </div>
      <h3 className="mt-5 text-[20px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
        No registered buyers yet
      </h3>
      <p className="mt-1.5 max-w-md text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
        Register your first buyer account to establish trade corridors, record consignee tax IDs,
        and allocate active container movements.
      </p>
      {onAddBuyer && (
        <button
          type="button"
          onClick={onAddBuyer}
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-5 text-[13px] font-semibold text-white dark:text-slate-950 transition-colors active:scale-[0.99] cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Register First Buyer</span>
        </button>
      )}
    </div>
  );
}
