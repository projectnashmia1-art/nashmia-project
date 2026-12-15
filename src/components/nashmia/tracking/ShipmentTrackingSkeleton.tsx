import { ChevronLeft } from "lucide-react";

export function ShipmentTrackingSkeleton() {
  return (
    <div className="relative flex flex-col min-h-full w-full bg-white dark:bg-[#090B0E] text-slate-800 dark:text-zinc-100 antialiased font-sans animate-pulse">
      <div className="flex flex-col lg:flex-row flex-1 w-full min-h-0">
        {/* LEFT SIDEBAR SKELETON */}
        <aside className="w-full lg:w-[340px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-5 lg:p-6 lg:min-h-full flex flex-col justify-start z-10">
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 bg-white dark:bg-[#151820]">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-slate-200 dark:bg-white/10 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-2.5 w-10 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-4 w-28 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-3 w-20 bg-slate-100 dark:bg-white/[0.06] rounded" />
              </div>
            </div>
          </div>

          <div className="mt-3 h-10 w-full rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
          <div className="mt-3 h-2.5 w-24 bg-slate-100 dark:bg-white/[0.06] rounded" />

          <div className="mt-6 space-y-6 relative pl-1">
            <div className="flex items-start gap-3.5">
              <div className="size-7 rounded-full bg-slate-200 dark:bg-white/10 shrink-0" />
              <div className="space-y-2 flex-1 pt-1">
                <div className="h-3.5 w-24 bg-slate-200 dark:bg-white/10 rounded" />
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="size-7 rounded-full bg-slate-200 dark:bg-white/10 shrink-0" />
              <div className="space-y-2.5 flex-1 pt-1">
                <div className="h-3.5 w-32 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-3 w-44 bg-slate-100 dark:bg-white/[0.06] rounded" />
                <div className="h-3 w-40 bg-slate-100 dark:bg-white/[0.06] rounded" />
                <div className="h-3 w-36 bg-slate-100 dark:bg-white/[0.06] rounded" />
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="size-7 rounded-full bg-slate-200 dark:bg-white/10 shrink-0" />
              <div className="h-3 w-40 bg-slate-100 dark:bg-white/[0.06] rounded" />
            </div>

            <div className="flex items-start gap-3.5">
              <div className="size-7 rounded-full bg-slate-200 dark:bg-white/10 shrink-0" />
              <div className="space-y-2 flex-1 pt-1">
                <div className="h-3.5 w-28 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-3 w-36 bg-slate-100 dark:bg-white/[0.06] rounded" />
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="size-7 rounded-full bg-slate-200 dark:bg-white/10 shrink-0" />
              <div className="space-y-2 flex-1 pt-1">
                <div className="h-3.5 w-28 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-3 w-32 bg-slate-100 dark:bg-white/[0.06] rounded" />
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN AREA SKELETON */}
        <main className="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#090B0E]">
          <div className="relative w-full h-[300px] sm:h-[350px] md:h-[390px] bg-slate-100 dark:bg-[#0D1117] border-b border-slate-200/80 dark:border-white/10 overflow-hidden flex items-center justify-center">
            <div className="absolute top-4 left-4 z-20">
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 dark:bg-[#111318]/95 px-3 py-1.5 border border-slate-200/80 dark:border-white/15">
                <ChevronLeft className="size-3.5 text-slate-400 dark:text-zinc-500" />
                <div className="h-3 w-28 bg-slate-200 dark:bg-white/10 rounded" />
              </div>
            </div>

            <div className="rounded-xl bg-white/90 dark:bg-[#111318]/90 px-4 py-2 border border-slate-200 dark:border-white/15 flex items-center gap-2">
              <div className="size-2.5 rounded-full bg-slate-300 dark:bg-white/20" />
              <div className="h-3.5 w-40 bg-slate-300 dark:bg-white/15 rounded" />
            </div>
          </div>

          <div className="px-5 sm:px-8 pt-6 pb-2">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="size-5 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-7 w-48 sm:w-64 bg-slate-200 dark:bg-white/10 rounded-lg" />
              </div>

              <div className="flex items-center gap-2">
                <div className="h-9 w-20 rounded-xl bg-slate-200 dark:bg-white/10" />
                <div className="h-9 w-24 rounded-xl bg-slate-200 dark:bg-white/10" />
              </div>
            </div>

            <div className="mt-3 h-4 w-72 bg-slate-100 dark:bg-white/[0.06] rounded" />

            <div className="mt-6 flex items-center gap-8 border-b border-slate-200/80 dark:border-white/10 pb-3">
              <div className="h-4 w-24 bg-slate-300 dark:bg-white/15 rounded" />
              <div className="h-4 w-36 bg-slate-200 dark:bg-white/10 rounded" />
            </div>
          </div>

          <div className="p-5 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white dark:bg-[#111318] rounded-2xl p-6 border border-slate-200/80 dark:border-white/10 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/[0.06]">
                  <div className="h-5 w-40 bg-slate-200 dark:bg-white/10 rounded" />
                  <div className="h-7 w-44 bg-slate-100 dark:bg-white/[0.06] rounded-xl" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="space-y-1.5">
                      <div className="h-3 w-20 bg-slate-200 dark:bg-white/10 rounded" />
                      <div className="h-4 w-36 bg-slate-100 dark:bg-white/[0.06] rounded" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 bg-white dark:bg-[#111318] rounded-2xl p-6 border border-slate-200/80 dark:border-white/10 space-y-5">
                <div className="h-5 w-28 bg-slate-200 dark:bg-white/10 rounded pb-2 border-b border-slate-100 dark:border-white/[0.06]" />
                <div className="space-y-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-1.5">
                      <div className="h-3 w-24 bg-slate-200 dark:bg-white/10 rounded" />
                      <div className="h-4 w-32 bg-slate-100 dark:bg-white/[0.06] rounded" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
