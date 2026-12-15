import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  RequestsMetricsSkeleton,
  RequestsCardGridSkeleton,
} from "@/components/nashmia/skeletons/RequestsSkeletons";

const RequestsPage = lazy(() =>
  import("@/components/nashmia/requests/RequestsPage").then((m) => ({
    default: m.RequestsPage,
  })),
);

const title = "Booking Requests | Nashmia Industries Logistics Desk";
const description =
  "Review incoming export booking requests, verify ocean carrier rates, allocate equipment, and confirm container schedules with Nashmia Industries.";

export const Route = createFileRoute("/requests")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: RequestsRoute,
});

function RequestsRoute() {
  return (
    <AppLayout>
      {({ onOpenMobileMenu }) => (
        <Suspense
          fallback={
            <div className="space-y-6 p-4 sm:p-6">
              <RequestsMetricsSkeleton />
              <RequestsCardGridSkeleton count={6} />
            </div>
          }
        >
          <RequestsPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
