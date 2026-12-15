import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  DirectorySummaryStripSkeleton,
  DirectoryCardGridSkeleton,
} from "@/components/nashmia/skeletons/DirectorySkeletons";

const BuyersDirectoryPage = lazy(() =>
  import("@/components/nashmia/buyers/BuyersDirectoryPage").then((m) => ({
    default: m.BuyersDirectoryPage,
  })),
);

const title = "Buyers Directory | Nashmia Industries Logistics Platform";
const description =
  "Manage the accounts and buyers associated with your container movements inside the Nashmia Industries operating system.";

export const Route = createFileRoute("/buyers")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: BuyersRoute,
});

function BuyersRoute() {
  return (
    <AppLayout bg="bg-white dark:bg-[#090B0E]">
      {({ onOpenMobileMenu }) => (
        <Suspense
          fallback={
            <div className="space-y-6 p-4 sm:p-6">
              <DirectorySummaryStripSkeleton />
              <DirectoryCardGridSkeleton count={6} />
            </div>
          }
        >
          <BuyersDirectoryPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
