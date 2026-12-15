import { Plus, RotateCcw, Search, Warehouse } from "lucide-react";

interface SuppliersEmptyStateProps {
  isSearchEmpty: boolean;
  onResetFilters: () => void;
  onAddSupplier: () => void;
}

export function SuppliersEmptyState({
  isSearchEmpty,
  onResetFilters,
  onAddSupplier,
}: SuppliersEmptyStateProps) {
  if (isSearchEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-6 py-16 text-center shadow-2xs">
        <div className="grid size-14 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-600 dark:text-zinc-300">
          <Search className="size-6 stroke-[1.75]" />
        </div>

        <h3 className="mt-4 text-[18px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
          No matching suppliers found
        </h3>
        <p className="mt-1.5 max-w-md text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
          We couldn&apos;t find any pickup vendors or loading locations matching your search query or
          active filter selection.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-4 text-[13px] font-semibold text-slate-700 dark:text-zinc-200 transition-colors hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 cursor-pointer"
          >
            <RotateCcw className="size-3.5 text-slate-400 dark:text-zinc-500" />
            <span>Clear Filters &amp; Reset</span>
          </button>
          <button
            type="button"
            onClick={onAddSupplier}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 px-5 text-[13px] font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Register Supplier</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-6 py-20 text-center shadow-2xs">
      <div className="grid size-16 place-items-center rounded-2xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100">
        <Warehouse className="size-7 stroke-[1.75]" />
      </div>

      <h3 className="mt-5 text-[20px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
        No registered suppliers yet
      </h3>
      <p className="mt-1.5 max-w-md text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
        Register your first origin vendor to configure default factory load points, manage contact
        roles, and streamline container movement bookings.
      </p>

      <div className="mt-6">
        <button
          type="button"
          onClick={onAddSupplier}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 px-5 text-[13px] font-semibold text-white transition-colors cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Register First Supplier</span>
        </button>
      </div>
    </div>
  );
}
