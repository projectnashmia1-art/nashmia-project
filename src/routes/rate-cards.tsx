import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  DirectorySummaryStripSkeleton,
  DirectoryTableSkeleton,
} from "@/components/nashmia/skeletons/DirectorySkeletons";

const RateCardsPage = lazy(() =>
  import("@/components/nashmia/rate-cards/RateCardsPage").then((m) => ({
    default: m.RateCardsPage,
  })),
);

const title = "Commercial Rate Cards | Nashmia Industries Logistics Platform";
const description =
  "Manage agreed freight contracts, ocean container rate benchmarks, and validity windows across global trade corridors.";

export const Route = createFileRoute("/rate-cards")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: RateCardsRoute,
});

function RateCardsRoute() {
  return (
    <AppLayout bg="bg-white dark:bg-[#090B0E]">
      {({ onOpenMobileMenu }) => (
        <Suspense
          fallback={
            <div className="space-y-6 p-4 sm:p-6">
              <DirectorySummaryStripSkeleton />
              <DirectoryTableSkeleton rows={6} />
            </div>
          }
        >
          <RateCardsPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}

export default RateCardsRoute;
