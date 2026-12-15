import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  DashboardDataProvider,
  KpiGrid,
  PageTitle,
  TopHeader,
} from "@/components/nashmia/DashboardSections";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { DeferredMount } from "@/components/common/DeferredMount";
import {
  LifecycleSkeleton,
  NeedsAttentionSkeleton,
  RecentMovementsSkeleton,
  UpcomingCutoffsSkeleton,
} from "@/components/nashmia/skeletons/DashboardSkeletons";

// Non-critical below-the-fold elements code-split into independent chunks
const Lifecycle = lazy(() => import("@/components/nashmia/dashboard/LifecycleSection"));
const NeedsAttention = lazy(() => import("@/components/nashmia/dashboard/NeedsAttentionSection"));
const RecentMovements = lazy(() => import("@/components/nashmia/dashboard/RecentMovementsSection"));
const UpcomingCutoffs = lazy(() => import("@/components/nashmia/dashboard/UpcomingCutoffsSection"));
const QuickActions = lazy(() => import("@/components/nashmia/dashboard/QuickActionsSection"));

const title = "Container Operations Dashboard | Nashmia Industries";
const description =
  "Nashmia Industries container logistics command center: track bookings, transits, cut-offs and deliveries in one premium operations dashboard.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  return (
    <AppLayout
      maxWidth="max-w-[1600px]"
      mainClassName="px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-10"
    >
      {({ onOpenMobileMenu }) => (
        <DashboardDataProvider>
          <div className="space-y-6">
            {/* Above-the-fold Critical Path: Instant Hydration & Zero Lag */}
            <TopHeader onOpenMobileMenu={onOpenMobileMenu} />
            <PageTitle />

            <ErrorBoundary moduleName="KPI Metrics">
              <KpiGrid />
            </ErrorBoundary>

            {/* Below-the-fold Progressive Hydration: Lifecycle Tracker & Action Items */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <ErrorBoundary moduleName="Lifecycle Tracker">
                  <DeferredMount priority="high" fallback={<LifecycleSkeleton />}>
                    <Suspense fallback={<LifecycleSkeleton />}>
                      <Lifecycle />
                    </Suspense>
                  </DeferredMount>
                </ErrorBoundary>
              </div>
              <ErrorBoundary moduleName="Action Items">
                <DeferredMount priority="high" fallback={<NeedsAttentionSkeleton />}>
                  <Suspense fallback={<NeedsAttentionSkeleton />}>
                    <NeedsAttention />
                  </Suspense>
                </DeferredMount>
              </ErrorBoundary>
            </div>

            {/* Below-the-fold Progressive Hydration: Movements Table, Cut-Offs & Actions */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <ErrorBoundary moduleName="Recent Movements Table">
                  <DeferredMount priority="normal" fallback={<RecentMovementsSkeleton />}>
                    <Suspense fallback={<RecentMovementsSkeleton />}>
                      <RecentMovements />
                    </Suspense>
                  </DeferredMount>
                </ErrorBoundary>
              </div>
              <div className="space-y-5">
                <ErrorBoundary moduleName="Upcoming Cut-offs">
                  <DeferredMount priority="normal" fallback={<UpcomingCutoffsSkeleton />}>
                    <Suspense fallback={<UpcomingCutoffsSkeleton />}>
                      <UpcomingCutoffs />
                    </Suspense>
                  </DeferredMount>
                </ErrorBoundary>
                <ErrorBoundary moduleName="Quick Actions">
                  <DeferredMount
                    priority="idle"
                    fallback={
                      <div className="h-44 rounded-2xl bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/10 shadow-xs animate-pulse" />
                    }
                  >
                    <Suspense
                      fallback={
                        <div className="h-44 rounded-2xl bg-white dark:bg-[#111318] border border-slate-100 dark:border-white/10 shadow-xs animate-pulse" />
                      }
                    >
                      <QuickActions />
                    </Suspense>
                  </DeferredMount>
                </ErrorBoundary>
              </div>
            </div>
          </div>
        </DashboardDataProvider>
      )}
    </AppLayout>
  );
}
