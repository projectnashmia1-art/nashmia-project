import { ArrowLeft, Check, Menu } from "lucide-react";
import { Link } from "@tanstack/react-router";

interface BookingHeaderProps {
  onBack?: () => void;
  onOpenMobileMenu?: () => void;
  isSaved?: boolean;
}

export function BookingHeader({ onBack, onOpenMobileMenu, isSaved = true }: BookingHeaderProps) {
  return (
    <header className="space-y-4">
      {/* Top navigation row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-zinc-400">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Toggle navigation menu"
              className="mr-1 grid size-9 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-200 shadow-2xs transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] lg:hidden cursor-pointer"
            >
              <Menu className="size-4.5" />
            </button>
          )}
          <Link
            to="/"
            onClick={onBack}
            className="group inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white"
          >
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Movements</span>
          </Link>
          <span className="text-slate-300 dark:text-zinc-600">/</span>
          <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">Movements</span>
          <span className="text-slate-300 dark:text-zinc-600">/</span>
          <span className="text-xs font-semibold text-slate-950 dark:text-zinc-100">
            New Booking
          </span>
        </div>

        {/* Live Auto-Save Status */}
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 shadow-2xs">
          <span className="size-1.5 rounded-full bg-slate-950 dark:bg-emerald-400" />
          <span className="font-semibold text-slate-950 dark:text-zinc-100">Draft</span>
          <span className="text-slate-300 dark:text-zinc-600">•</span>
          <span className="flex items-center gap-1 text-slate-500 dark:text-zinc-400">
            {isSaved ? (
              <>
                <Check className="size-3 text-slate-950 dark:text-emerald-400" />
                <span>Auto-saved</span>
              </>
            ) : (
              <span>Saving...</span>
            )}
          </span>
        </div>
      </div>

      {/* Main Title & Subtitle */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-slate-950 dark:text-zinc-100 leading-tight">
              New Booking Request
            </h1>
            <span className="hidden items-center rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200 sm:inline-flex">
              Automated Lifecycle
            </span>
          </div>
          <p className="text-[13.5px] text-slate-500 dark:text-zinc-400">
            Create a movement and prepare the booking request for your forwarder.
          </p>
        </div>
      </div>
    </header>
  );
}
