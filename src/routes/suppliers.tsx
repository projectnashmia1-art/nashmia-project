import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  DirectorySummaryStripSkeleton,
  DirectoryCardGridSkeleton,
} from "@/components/nashmia/skeletons/DirectorySkeletons";

const SuppliersDirectoryPage = lazy(() =>
  import("@/components/nashmia/suppliers/SuppliersDirectoryPage").then((m) => ({
    default: m.SuppliersDirectoryPage,
  })),
);

const title = "Suppliers Directory | Nashmia Industries Logistics Platform";
const description =
  "Manage pickup vendors and their loading locations inside the Nashmia Industries operating system.";

export const Route = createFileRoute("/suppliers")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: SuppliersRoute,
});

function SuppliersRoute() {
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
          <SuppliersDirectoryPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
