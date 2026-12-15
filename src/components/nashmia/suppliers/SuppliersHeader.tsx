import { Menu, Plus, Warehouse } from "lucide-react";

interface SuppliersHeaderProps {
  onOpenMobileMenu?: () => void;
  onAddSupplier: () => void;
}

export function SuppliersHeader({ onOpenMobileMenu, onAddSupplier }: SuppliersHeaderProps) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      {/* Left side: Eyebrow + Title + Subtitle */}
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
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-200">
              <Warehouse className="size-3" />
              Vendor Network
            </span>
          </div>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-slate-950 dark:text-zinc-100 leading-tight">
            Suppliers &amp; Pickup Points
          </h1>
          <p className="max-w-2xl text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
            Manage origin suppliers, certified factories, and primary cargo loading locations.
          </p>
        </div>
      </div>

      {/* Right side: Primary Register Button */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onAddSupplier}
          className="group inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 px-4.5 text-[13px] font-semibold text-white transition-colors active:scale-[0.99] cursor-pointer"
        >
          <Plus className="size-4 transition-transform duration-200 group-hover:rotate-90" />
          <span>Register Supplier</span>
        </button>
      </div>
    </header>
  );
}
