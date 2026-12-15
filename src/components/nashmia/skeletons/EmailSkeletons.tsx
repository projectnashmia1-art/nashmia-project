import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function EmailListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-white/[0.06] skeleton-container">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="px-4 py-3.5 space-y-2">
          <div className="flex items-start gap-3">
            <Skeleton className="size-9 rounded-full bg-slate-200/70 dark:bg-white/10 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3.5 w-28 bg-slate-200/80 dark:bg-white/10" />
                <Skeleton className="h-3 w-12 bg-slate-100 dark:bg-white/[0.06] shrink-0" />
              </div>
              <Skeleton className="h-3.5 w-44 bg-slate-200/60 dark:bg-white/10" />
              <Skeleton className="h-3 w-full bg-slate-100 dark:bg-white/[0.06]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmailPreviewSkeleton() {
  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden skeleton-container">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-16 rounded-lg bg-slate-200/70 dark:bg-white/10" />
          <Skeleton className="size-7 rounded-lg bg-slate-200/60 dark:bg-white/10" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-3.5 w-12 bg-slate-100 dark:bg-white/[0.06]" />
          <Skeleton className="size-7 rounded-lg bg-slate-200/60 dark:bg-white/10" />
        </div>
      </div>

      {/* Subject & Sender Header */}
      <div className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-white/[0.06] space-y-4">
        <Skeleton className="h-6 w-3/4 bg-slate-200/80 dark:bg-white/10" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-full bg-slate-200/80 dark:bg-white/10 shrink-0" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-32 bg-slate-200/80 dark:bg-white/10" />
              <Skeleton className="h-3 w-40 bg-slate-100 dark:bg-white/[0.06]" />
            </div>
          </div>
          <Skeleton className="h-3 w-16 bg-slate-100 dark:bg-white/[0.06] shrink-0" />
        </div>
      </div>

      {/* Message Body Lines */}
      <div className="flex-1 p-6 space-y-3 overflow-y-auto">
        <Skeleton className="h-3.5 w-full bg-slate-100 dark:bg-white/[0.06]" />
        <Skeleton className="h-3.5 w-11/12 bg-slate-100 dark:bg-white/[0.06]" />
        <Skeleton className="h-3.5 w-4/5 bg-slate-100 dark:bg-white/[0.06]" />
        <Skeleton className="h-3.5 w-full bg-slate-100 dark:bg-white/[0.06]" />
        <Skeleton className="h-3.5 w-3/4 bg-slate-100 dark:bg-white/[0.06]" />
      </div>
    </div>
  );
}
