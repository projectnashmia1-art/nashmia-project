import { memo } from "react";

export const AppShellSkeleton = memo(function AppShellSkeleton() {
  return (
    <div className="relative min-h-screen min-h-[100dvh] w-full bg-white dark:bg-[#090B0E] select-none">
      {/* Fixed Desktop Rail Skeleton */}
      <aside
        aria-hidden="true"
        className="fixed inset-y-0 left-0 z-30 hidden h-[100dvh] w-[60px] flex-col border-r border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0C0E12] lg:flex"
      >
        <div className="flex h-14 shrink-0 items-center justify-center border-b border-slate-100 dark:border-white/10">
          <div className="size-7 rounded-lg bg-slate-200/80 dark:bg-white/10 animate-pulse" />
        </div>
        <div className="flex-1 flex flex-col items-center gap-2.5 py-3">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div
              key={i}
              className="size-9 rounded-lg bg-slate-100 dark:bg-white/[0.06] animate-pulse"
            />
          ))}
        </div>
        <div className="flex shrink-0 flex-col items-center gap-2 border-t border-slate-100 dark:border-white/10 py-3">
          <div className="size-8 rounded-lg bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
          <div className="size-8 rounded-lg bg-slate-200/80 dark:bg-white/10 animate-pulse" />
        </div>
      </aside>

      {/* Main Content Area Skeleton */}
      <div className="w-full min-w-0 max-w-full lg:pl-[60px]">
        <main className="relative z-0 min-h-screen min-h-[100dvh] w-full px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">
          <div className="mx-auto w-full max-w-[1600px] space-y-6">
            {/* Header Skeleton */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="h-7 w-56 rounded-lg bg-slate-200 dark:bg-white/10 animate-pulse" />
                <div className="h-3.5 w-80 rounded-md bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-9 w-28 rounded-xl bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
                <div className="size-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
              </div>
            </div>

            {/* KPI Cards Skeleton Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-[22px] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-4 shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-16 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
                    <div className="size-4 rounded-full bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
                  </div>
                  <div className="h-7 w-14 rounded-md bg-slate-200 dark:bg-white/10 animate-pulse" />
                  <div className="h-2 w-20 rounded bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
                </div>
              ))}
            </div>

            {/* Mid Section Skeleton Grid */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
              <div className="xl:col-span-2 h-72 rounded-[26px] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-4">
                  <div className="space-y-1.5">
                    <div className="h-5 w-40 rounded-md bg-slate-200 dark:bg-white/10 animate-pulse" />
                    <div className="h-3 w-64 rounded bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
                  </div>
                  <div className="h-6 w-20 rounded-full bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
                </div>
                <div className="grid grid-cols-6 gap-2 pt-4">
                  {[1, 2, 3, 4, 5, 6].map((k) => (
                    <div
                      key={k}
                      className="h-32 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-100 dark:border-white/5 p-3 space-y-2"
                    >
                      <div className="h-3 w-12 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
                      <div className="h-5 w-8 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="h-72 rounded-[26px] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-2xs space-y-3">
                <div className="h-5 w-32 rounded-md bg-slate-200 dark:bg-white/10 animate-pulse" />
                <div className="h-3 w-48 rounded bg-slate-100 dark:bg-white/[0.06] animate-pulse" />
                <div className="space-y-2 pt-3">
                  {[1, 2, 3].map((k) => (
                    <div
                      key={k}
                      className="h-12 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-100 dark:border-white/5 animate-pulse"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
});
