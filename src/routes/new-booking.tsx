import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import { Skeleton } from "@/components/ui/skeleton";

const NewBookingPage = lazy(() =>
  import("@/components/nashmia/booking/NewBookingPage").then((m) => ({
    default: m.NewBookingPage,
  })),
);

const title = "New Booking Request | Nashmia Industries Logistics Platform";
const description =
  "Create an important logistics movement and prepare the booking request for your forwarder inside the Nashmia Industries operating system.";

export const Route = createFileRoute("/new-booking")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: NewBookingRoute,
});

function NewBookingRoute() {
  return (
    <AppLayout maxWidth="max-w-[1520px]">
      {({ onOpenMobileMenu }) => (
        <Suspense
          fallback={
            <div className="space-y-6 p-4 sm:p-6">
              <Skeleton className="h-9 w-56 rounded-xl bg-slate-200/70 dark:bg-white/10" />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Skeleton className="lg:col-span-2 h-[420px] rounded-2xl bg-slate-200/60 dark:bg-white/[0.06]" />
                <Skeleton className="h-[320px] rounded-2xl bg-slate-200/60 dark:bg-white/[0.06]" />
              </div>
            </div>
          }
        >
          <NewBookingPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
