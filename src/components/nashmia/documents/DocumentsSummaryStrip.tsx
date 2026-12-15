import React from "react";
import { CheckCircle2, Clock, File, Ship, AlertCircle } from "lucide-react";

interface DocumentsSummaryStripProps {
  totalCount: number;
  cutoffCount: number;
  blCount: number;
  unassignedCount?: number;
  otherCount: number;
  activeFilter?: "all" | "cutoff" | "bl" | "unassigned" | "other";
  onSelectFilter?: (filter: "all" | "cutoff" | "bl" | "unassigned" | "other") => void;
}

export function DocumentsSummaryStrip({
  totalCount,
  cutoffCount,
  blCount,
  unassignedCount = 0,
  otherCount,
  activeFilter = "all",
  onSelectFilter,
}: DocumentsSummaryStripProps) {
  return (
    <div className="relative w-full min-w-0 max-w-full">
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* 1. CARD 1: Total Documents (Minimal White Card with 5-bar vertical sparkline) */}
        <button
          type="button"
          onClick={() => onSelectFilter?.("all")}
          className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111318] p-3.5 sm:p-5 border transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[116px] sm:min-h-[145px] cursor-pointer text-left w-full ${
            activeFilter === "all"
              ? "border-slate-950 dark:border-white ring-1 ring-slate-950 dark:ring-white shadow-[0_8px_24px_-8px_rgba(15,23,42,0.12)] dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]"
              : "border-slate-200/90 dark:border-white/10 shadow-2xs hover:border-slate-300 dark:hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="size-8 sm:size-11 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shrink-0">
              <CheckCircle2 className="size-4 sm:size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                Total
              </span>
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                Documents
              </span>
            </div>
          </div>

          <div className="mt-3 sm:mt-4 flex items-end justify-between">
            <span className="text-[22px] sm:text-[30px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight leading-none tabular-nums">
              {totalCount}
            </span>
            <div className="flex items-end gap-1 sm:gap-1.5 h-5 sm:h-6 pb-0.5">
              <span className="w-1 sm:w-1.5 h-1.5 sm:h-2 rounded-full bg-slate-900/90 dark:bg-zinc-200/80" />
              <span className="w-1 sm:w-1.5 h-3 sm:h-3.5 rounded-full bg-slate-900/90 dark:bg-zinc-200/80" />
              <span className="w-1 sm:w-1.5 h-5 sm:h-6 rounded-full bg-slate-950 dark:bg-white" />
              <span className="w-1 sm:w-1.5 h-4 sm:h-5 rounded-full bg-slate-950 dark:bg-white" />
              <span className="w-1 sm:w-1.5 h-2 sm:h-2.5 rounded-full bg-slate-900/80 dark:bg-zinc-300/75" />
            </div>
          </div>
        </button>

        {/* 2. CARD 2: Cut-Off Notices (Minimal Black Card with Sine Sparkline) */}
        <button
          type="button"
          onClick={() => onSelectFilter?.(activeFilter === "cutoff" ? "all" : "cutoff")}
          className={`group relative overflow-hidden rounded-2xl bg-[#0B0D11] dark:bg-[#181C26] p-3.5 sm:p-5 border transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[116px] sm:min-h-[145px] cursor-pointer text-left w-full ${
            activeFilter === "cutoff"
              ? "border-slate-400 dark:border-white/40 ring-2 ring-slate-950/30 dark:ring-white/25 shadow-[0_14px_32px_-10px_rgba(15,23,42,0.32)]"
              : "border-slate-800/90 dark:border-white/15 shadow-[0_10px_28px_-10px_rgba(15,23,42,0.22)] hover:border-slate-700 dark:hover:border-white/25"
          }`}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent" />

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="size-8 sm:size-11 rounded-full border border-white/15 bg-white/[0.06] flex items-center justify-center text-slate-100 shrink-0">
              <Clock className="size-4 sm:size-5 stroke-[1.8] text-slate-100" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-200 truncate">
                Cut-Off
              </span>
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-200 truncate">
                Notices
              </span>
            </div>
          </div>

          <div className="mt-3 sm:mt-4 flex items-end justify-between">
            <div className="flex items-baseline">
              <span className="text-[22px] sm:text-[30px] font-bold text-white tracking-tight leading-none tabular-nums">
                {cutoffCount}
              </span>
              <span className="text-[11px] sm:text-[13px] font-normal text-slate-400 ml-1">
                docs
              </span>
            </div>

            <div className="pb-1">
              <svg
                className="w-10 sm:w-14 h-4 sm:h-5 overflow-visible"
                viewBox="0 0 64 22"
                fill="none"
              >
                <path
                  d="M 2 15 C 10 15 14 5 22 5 C 30 5 34 18 42 18 C 50 18 54 8 62 8"
                  stroke="rgba(255, 255, 255, 0.78)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="22" cy="5" r="2" fill="rgba(255, 255, 255, 0.95)" />
                <circle cx="42" cy="18" r="2" fill="rgba(255, 255, 255, 0.95)" />
                <circle cx="62" cy="8" r="2" fill="rgba(255, 255, 255, 0.95)" />
              </svg>
            </div>
          </div>
        </button>

        {/* 3. CARD 3: Bills of Lading (Minimal White Card with Pulse Wave) */}
        <button
          type="button"
          onClick={() => onSelectFilter?.(activeFilter === "bl" ? "all" : "bl")}
          className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111318] p-3.5 sm:p-5 border transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[116px] sm:min-h-[145px] cursor-pointer text-left w-full ${
            activeFilter === "bl"
              ? "border-slate-950 dark:border-white ring-1 ring-slate-950 dark:ring-white shadow-[0_8px_24px_-8px_rgba(15,23,42,0.12)] dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]"
              : "border-slate-200/90 dark:border-white/10 shadow-2xs hover:border-slate-300 dark:hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="size-8 sm:size-11 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shrink-0">
              <Ship className="size-4 sm:size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                Bills of
              </span>
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                Lading
              </span>
            </div>
          </div>

          <div className="mt-3 sm:mt-4 flex items-end justify-between">
            <span className="text-[22px] sm:text-[30px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight leading-none tabular-nums">
              {blCount}
            </span>
            <div className="pb-1.5 text-slate-950 dark:text-zinc-100">
              <svg
                className="w-10 sm:w-14 h-3.5 sm:h-4 overflow-visible"
                viewBox="0 0 64 16"
                fill="none"
              >
                <path
                  d="M 2 13 C 4 13 5 6 8 6 C 11 6 12 13 14 13 H 18 C 20 13 21 6 24 6 C 27 6 28 13 30 13 H 34 C 36 13 37 6 40 6 C 43 6 44 13 46 13 H 50 C 52 13 53 6 56 6 C 59 6 60 13 62 13"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </button>

        {/* 4. CARD 4: Unassigned Documents (Minimal White Card with Semantic Amber Accent) */}
        <button
          type="button"
          onClick={() => onSelectFilter?.(activeFilter === "unassigned" ? "all" : "unassigned")}
          className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111318] p-3.5 sm:p-5 border transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[116px] sm:min-h-[145px] cursor-pointer text-left w-full ${
            activeFilter === "unassigned"
              ? "border-amber-500 ring-1 ring-amber-500 shadow-[0_8px_24px_-8px_rgba(217,119,6,0.14)]"
              : "border-slate-200/90 dark:border-white/10 shadow-2xs hover:border-amber-300 dark:hover:border-amber-500/40"
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="size-8 sm:size-11 rounded-full border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
              <AlertCircle className="size-4 sm:size-5 stroke-[2] text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                Unassigned
              </span>
              <span className="text-[12px] sm:text-[14px] font-semibold leading-[1.2] text-amber-700 dark:text-amber-400 truncate">
                Documents
              </span>
            </div>
          </div>

          <div className="mt-3 sm:mt-4 flex items-end justify-between">
            <span className="text-[22px] sm:text-[30px] font-bold text-amber-700 dark:text-amber-400 tracking-tight leading-none tabular-nums">
              {unassignedCount}
            </span>
            <span className="text-[10.5px] sm:text-[11px] font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-500/30">
              Needs Link
            </span>
          </div>
        </button>

        {/* 5. CARD 5: Other Documents (Minimal White Card with Dot Matrix) */}
        <button
          type="button"
          onClick={() => onSelectFilter?.(activeFilter === "other" ? "all" : "other")}
          className={`col-span-2 lg:col-span-1 group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111318] p-3.5 sm:p-5 border transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[116px] sm:min-h-[145px] cursor-pointer text-left w-full ${
            activeFilter === "other"
              ? "border-slate-950 dark:border-white ring-1 ring-slate-950 dark:ring-white shadow-[0_8px_24px_-8px_rgba(15,23,42,0.12)] dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]"
              : "border-slate-200/90 dark:border-white/10 shadow-2xs hover:border-slate-300 dark:hover:border-white/20"
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="size-8 sm:size-11 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shrink-0">
              <File className="size-4 sm:size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                Other
              </span>
              <span className="text-[12px] sm:text-[14px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200 truncate">
                Documents
              </span>
            </div>
          </div>

          <div className="mt-3 sm:mt-4 flex items-end justify-between">
            <span className="text-[22px] sm:text-[30px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight leading-none tabular-nums">
              {otherCount}
            </span>
            <div className="grid grid-rows-3 grid-flow-col gap-x-1.5 gap-y-1 pb-1">
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
              <span className="size-1.5 rounded-full bg-slate-950 dark:bg-white" />
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />

              <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />
              <span className="size-1 rounded-full bg-slate-400 dark:bg-zinc-500" />
              <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />

              <span className="size-1.5 rounded-full bg-slate-950 dark:bg-white" />
              <span className="size-1.5 rounded-full bg-slate-950 dark:bg-white" />
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />

              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
              <span className="size-1.5 rounded-full bg-slate-950 dark:bg-white" />
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
