import { memo } from "react";
import { Link } from "@tanstack/react-router";
import { Plus, RefreshCw, Download, Menu, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RequestsHeaderProps {
  onOpenMobileMenu?: () => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  onExportCsv?: () => void;
  onOpenMultiForwarderModal?: () => void;
  totalRequests: number;
  pendingCount: number;
}

export const RequestsHeader = memo(function RequestsHeader({
  onOpenMobileMenu,
  onRefresh,
  isRefreshing = false,
  onExportCsv,
  onOpenMultiForwarderModal,
  totalRequests,
  pendingCount,
}: RequestsHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-slate-200/70 dark:border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
      {/* Title & Minimal Context */}
      <div className="flex items-start gap-3">
        {onOpenMobileMenu && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onOpenMobileMenu}
            className="size-9 shrink-0 border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] lg:hidden"
            aria-label="Open mobile navigation"
          >
            <Menu className="size-4.5" />
          </Button>
        )}

        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-tight text-slate-950 dark:text-zinc-100">
              Booking Requests
            </h1>
            <div className="flex items-center gap-2 text-[12.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
              <span>{totalRequests} total</span>
              {pendingCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
                    ·
                  </span>
                  <span className="font-medium text-amber-700 dark:text-amber-300">
                    {pendingCount} awaiting review
                  </span>
                </>
              )}
            </div>
          </div>
          <p className="mt-1 text-[13px] text-slate-500 dark:text-zinc-400">
            Review shipment requests, compare forwarder quotes, and confirm bookings.
          </p>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center gap-2 sm:justify-end shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-9 gap-1.5 px-3 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Refresh booking requests"
        >
          <RefreshCw
            className={`size-3.5 ${isRefreshing ? "animate-spin text-slate-950 dark:text-white" : ""}`}
          />
          <span className="hidden sm:inline">Refresh</span>
        </Button>

        {onExportCsv && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onExportCsv}
            className="h-9 gap-1.5 px-3 border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-200 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.05] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        )}

        {onOpenMultiForwarderModal && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenMultiForwarderModal}
            className="h-9 gap-1.5 px-3.5 border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-800 dark:text-zinc-100 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.05] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="size-3.5" />
            <span>Request Quotes</span>
          </Button>
        )}

        <Button
          asChild
          size="sm"
          className="h-9 gap-1.5 bg-slate-950 dark:bg-white px-4 font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Link to="/new-booking">
            <Plus className="size-3.5" />
            <span>New Booking</span>
          </Link>
        </Button>
      </div>
    </header>
  );
});
