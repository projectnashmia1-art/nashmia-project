import { CheckCircle2, Container, Globe2, Users } from "lucide-react";

interface BuyersSummaryStripProps {
  totalBuyers: number;
  activeBuyers: number;
  withActiveMovements: number;
  totalCountries: number;
}

export function BuyersSummaryStrip({
  totalBuyers,
  activeBuyers,
  withActiveMovements,
  totalCountries,
}: BuyersSummaryStripProps) {
  return (
    <div className="relative w-full min-w-0 max-w-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-4.5">
        {/* 1. Active Accounts */}
        <div className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111318] p-5 sm:p-6 border border-slate-200/90 dark:border-white/10 shadow-2xs transition-colors hover:border-slate-300 dark:hover:border-white/20 flex flex-col justify-between min-h-[145px] sm:min-h-[155px]">
          {/* Top: Circular outline icon + Two-line title */}
          <div className="flex items-center gap-3">
            <div className="size-11 sm:size-12 rounded-full border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shadow-2xs shrink-0">
              <CheckCircle2 className="size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
            </div>
            <div className="flex flex-col">
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200">
                Active
              </span>
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200">
                Accounts
              </span>
            </div>
          </div>

          {/* Bottom: Big metric + 5 vertical equalizer bars */}
          <div className="mt-4 flex items-end justify-between">
            <span className="text-[28px] sm:text-[32px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight leading-none tabular-nums">
              {activeBuyers}
            </span>
            {/* 5-bar vertical sparkline */}
            <div className="flex items-end gap-1.5 h-6 pb-0.5">
              <span className="w-1.5 h-2 rounded-full bg-slate-900/90 dark:bg-zinc-300/80" />
              <span className="w-1.5 h-3.5 rounded-full bg-slate-900/90 dark:bg-zinc-200/90" />
              <span className="w-1.5 h-6 rounded-full bg-slate-900 dark:bg-white" />
              <span className="w-1.5 h-5 rounded-full bg-slate-900 dark:bg-white" />
              <span className="w-1.5 h-2.5 rounded-full bg-slate-900/80 dark:bg-zinc-400" />
            </div>
          </div>
        </div>

        {/* 2. Active Movements (Minimal Black) */}
        <div className="group relative overflow-hidden rounded-2xl bg-[#0B0D11] dark:bg-[#181C26] p-5 sm:p-6 border border-slate-800 dark:border-white/15 shadow-2xs transition-colors hover:border-slate-700 dark:hover:border-white/25 flex flex-col justify-between min-h-[145px] sm:min-h-[155px]">
          {/* Top: Minimal Dark Icon circle + Two-line title */}
          <div className="flex items-center gap-3">
            <div className="size-11 sm:size-12 rounded-full border border-white/15 bg-white/[0.06] flex items-center justify-center text-slate-100 shrink-0">
              <Container className="size-5 stroke-[1.8] text-slate-100" />
            </div>
            <div className="flex flex-col">
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-200">
                Active
              </span>
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-200">
                Movements
              </span>
            </div>
          </div>

          {/* Bottom: Big metric + unit and crisp white sine wave sparkline */}
          <div className="mt-4 flex items-end justify-between">
            <div className="flex items-baseline">
              <span className="text-[28px] sm:text-[32px] font-bold text-white tracking-tight leading-none tabular-nums">
                {withActiveMovements}
              </span>
              <span className="text-[14px] font-normal text-slate-400 ml-1">mvts</span>
            </div>

            {/* Minimal white sine wave sparkline with vertex dots */}
            <div className="pb-1">
              <svg className="w-16 h-5 overflow-visible" viewBox="0 0 64 22" fill="none">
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
        </div>

        {/* 3. Total Buyers */}
        <div className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111318] p-5 sm:p-6 border border-slate-200/90 dark:border-white/10 shadow-2xs transition-colors hover:border-slate-300 dark:hover:border-white/20 flex flex-col justify-between min-h-[145px] sm:min-h-[155px]">
          {/* Top: Icon circle + Two-line title */}
          <div className="flex items-center gap-3">
            <div className="size-11 sm:size-12 rounded-full border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shadow-2xs shrink-0">
              <Users className="size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
            </div>
            <div className="flex flex-col">
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200">
                Total
              </span>
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200">
                Buyers
              </span>
            </div>
          </div>

          {/* Bottom: Big metric + rhythmic bracket pulse step wave */}
          <div className="mt-4 flex items-end justify-between">
            <span className="text-[28px] sm:text-[32px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight leading-none tabular-nums">
              {totalBuyers}
            </span>
            {/* Rhythmic bracket step arch sparkline */}
            <div className="pb-1.5">
              <svg
                className="w-16 h-4 overflow-visible text-slate-900 dark:text-zinc-100"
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
        </div>

        {/* 4. Global Corridors */}
        <div className="group relative overflow-hidden rounded-2xl bg-white dark:bg-[#111318] p-5 sm:p-6 border border-slate-200/90 dark:border-white/10 shadow-2xs transition-colors hover:border-slate-300 dark:hover:border-white/20 flex flex-col justify-between min-h-[145px] sm:min-h-[155px]">
          {/* Top: Icon circle + Two-line title */}
          <div className="flex items-center gap-3">
            <div className="size-11 sm:size-12 rounded-full border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-700 dark:text-zinc-200 shadow-2xs shrink-0">
              <Globe2 className="size-5 stroke-[1.8] text-slate-700 dark:text-zinc-200" />
            </div>
            <div className="flex flex-col">
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200">
                Global
              </span>
              <span className="text-[14px] sm:text-[15px] font-medium leading-[1.2] text-slate-800 dark:text-zinc-200">
                Corridors
              </span>
            </div>
          </div>

          {/* Bottom: Big metric + 3x5 dot matrix pattern */}
          <div className="mt-4 flex items-end justify-between">
            <span className="text-[28px] sm:text-[32px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight leading-none tabular-nums">
              {totalCountries}
            </span>
            {/* 3x5 dot matrix pattern matching the image */}
            <div className="grid grid-rows-3 grid-flow-col gap-x-1.5 gap-y-1 pb-1">
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
              <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />

              <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />
              <span className="size-1 rounded-full bg-slate-400 dark:bg-zinc-400" />
              <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />

              <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
              <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />

              <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />
              <span className="size-1 rounded-full bg-slate-400 dark:bg-zinc-400" />
              <span className="size-1 rounded-full bg-slate-200 dark:bg-zinc-700" />

              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
              <span className="size-1.5 rounded-full bg-slate-900 dark:bg-white" />
              <span className="size-1 rounded-full bg-slate-300 dark:bg-zinc-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
