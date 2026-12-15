import { Building2, Menu, Plus, Users } from "lucide-react";
import { Link } from "@tanstack/react-router";

interface BuyersHeaderProps {
  onOpenMobileMenu?: () => void;
  onAddBuyer: () => void;
  totalBuyersCount?: number;
}

export function BuyersHeader({
  onOpenMobileMenu,
  onAddBuyer,
  totalBuyersCount,
}: BuyersHeaderProps) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      {/* Left side: Eyebrow + Large Title + Subtitle */}
      <div className="flex items-start gap-3.5">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Toggle navigation menu"
            className="mt-1 grid size-10 shrink-0 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-800 dark:text-zinc-200 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] lg:hidden"
          >
            <Menu className="size-5" />
          </button>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
              <Users className="size-3" />
              Consignee Directory
            </span>
            {totalBuyersCount !== undefined && (
              <span className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 tabular-nums">
                {totalBuyersCount} Registered
              </span>
            )}
          </div>
          <h1 className="text-[28px] font-bold tracking-tight text-slate-950 dark:text-zinc-100 sm:text-[34px] leading-tight">
            Buyers & Accounts
          </h1>
          <p className="max-w-2xl text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
            Manage your global consignees, commercial accounts, and container shipment allocations.
          </p>
        </div>
      </div>

      {/* Right side: Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Link
          to="/new-booking"
          className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-4 text-[13px] font-semibold text-slate-700 dark:text-zinc-200 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white"
        >
          <Building2 className="size-4 text-slate-500 dark:text-zinc-400" />
          <span>New Booking</span>
        </Link>

        <button
          type="button"
          onClick={onAddBuyer}
          className="group flex h-10 items-center gap-2 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-4.5 text-[13px] font-semibold text-white dark:text-slate-950 transition-colors active:scale-[0.99] cursor-pointer"
        >
          <Plus className="size-4 transition-transform duration-200 group-hover:rotate-90" />
          <span>Add Buyer</span>
        </button>
      </div>
    </header>
  );
}
