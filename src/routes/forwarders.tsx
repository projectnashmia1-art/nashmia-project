import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  DirectorySummaryStripSkeleton,
  DirectoryCardGridSkeleton,
} from "@/components/nashmia/skeletons/DirectorySkeletons";

const ForwardersDirectoryPage = lazy(() =>
  import("@/components/nashmia/forwarders/ForwardersDirectoryPage").then((m) => ({
    default: m.ForwardersDirectoryPage,
  })),
);

const title = "Forwarders Directory | Nashmia Industries Logistics Platform";
const description =
  "Manage booking agents, contacts, communication details, and agreed rate cards inside the Nashmia Industries operating system.";

export const Route = createFileRoute("/forwarders")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: ForwardersRoute,
});

function ForwardersRoute() {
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
          <ForwardersDirectoryPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
