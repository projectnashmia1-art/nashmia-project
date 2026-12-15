import { Skeleton } from "@/components/ui/skeleton";

export function RequestsMetricsSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 skeleton-container">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111318] p-4 sm:p-4.5 flex flex-col justify-between min-h-[108px]"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-24 bg-slate-100 dark:bg-white/[0.06]" />
            <Skeleton className="size-4 rounded bg-slate-100 dark:bg-white/[0.06]" />
          </div>
          <div className="flex items-baseline justify-between gap-2 mt-3">
            <Skeleton className="h-7 w-10 bg-slate-200/80 dark:bg-white/10" />
            <Skeleton className="h-3 w-16 bg-slate-100 dark:bg-white/[0.06]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RequestsTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111318] skeleton-container">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.02]">
            <tr>
              <th className="w-10 px-4 py-3">
                <Skeleton className="size-4 rounded bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3">
                <Skeleton className="h-3 w-24 bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3">
                <Skeleton className="h-3 w-28 bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3">
                <Skeleton className="h-3 w-24 bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3">
                <Skeleton className="h-3 w-24 bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3">
                <Skeleton className="h-3 w-20 bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3">
                <Skeleton className="h-3 w-16 bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3">
                <Skeleton className="h-3 w-16 bg-slate-200/70 dark:bg-white/10" />
              </th>
              <th className="px-4 py-3 text-right">
                <Skeleton className="h-3 w-14 ml-auto bg-slate-200/70 dark:bg-white/10" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i}>
                <td className="px-4 py-3.5">
                  <Skeleton className="size-4 rounded bg-slate-200/60 dark:bg-white/[0.08]" />
                </td>
                <td className="px-4 py-3.5">
                  <Skeleton className="h-4 w-28 rounded bg-slate-200/80 dark:bg-white/10 mb-1" />
                  <Skeleton className="h-2.5 w-16 bg-slate-100 dark:bg-white/[0.06]" />
                </td>
                <td className="px-4 py-3.5">
                  <Skeleton className="h-4 w-32 bg-slate-200/70 dark:bg-white/10 mb-1" />
                  <Skeleton className="h-2.5 w-24 bg-slate-100 dark:bg-white/[0.06]" />
                </td>
                <td className="px-4 py-3.5">
                  <Skeleton className="h-3.5 w-20 bg-slate-200/70 dark:bg-white/10 mb-1" />
                  <Skeleton className="h-2.5 w-14 bg-slate-100 dark:bg-white/[0.06]" />
                </td>
                <td className="px-4 py-3.5">
                  <Skeleton className="h-4 w-20 bg-slate-200/70 dark:bg-white/10 mb-1" />
                  <Skeleton className="h-2.5 w-20 bg-slate-100 dark:bg-white/[0.06]" />
                </td>
                <td className="px-4 py-3.5">
                  <Skeleton className="h-4 w-24 bg-slate-200/70 dark:bg-white/10 mb-1" />
                  <Skeleton className="h-2.5 w-16 bg-slate-100 dark:bg-white/[0.06]" />
                </td>
                <td className="px-4 py-3.5">
                  <Skeleton className="h-4 w-16 bg-slate-200/80 dark:bg-white/10" />
                </td>
                <td className="px-4 py-3.5">
                  <Skeleton className="h-4 w-20 bg-slate-200/70 dark:bg-white/10" />
                </td>
                <td className="px-4 py-3.5 text-right">
                  <Skeleton className="h-7 w-16 ml-auto rounded-lg bg-slate-200/60 dark:bg-white/[0.08]" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RequestsCardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 skeleton-container">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111318] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-28 rounded bg-slate-200/80 dark:bg-white/10" />
            <Skeleton className="h-3.5 w-20 bg-slate-100 dark:bg-white/[0.06]" />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06]">
            <Skeleton className="h-4 w-20 bg-slate-100 dark:bg-white/[0.06]" />
            <Skeleton className="h-3.5 w-8 bg-slate-100 dark:bg-white/[0.06]" />
            <Skeleton className="h-4 w-20 bg-slate-100 dark:bg-white/[0.06]" />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
            <Skeleton className="h-8 w-full bg-slate-100 dark:bg-white/[0.06]" />
            <Skeleton className="h-8 w-full bg-slate-100 dark:bg-white/[0.06]" />
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
            <Skeleton className="h-8 flex-1 rounded-lg bg-slate-200/70 dark:bg-white/10" />
            <Skeleton className="h-8 w-20 rounded-lg bg-slate-100 dark:bg-white/[0.06]" />
          </div>
        </div>
      ))}
    </div>
  );
}
