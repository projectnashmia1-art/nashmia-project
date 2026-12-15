import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  DocumentsFoldersSkeleton,
  DocumentsTableSkeleton,
} from "@/components/nashmia/skeletons/DocumentSkeletons";

const DocumentsPage = lazy(() =>
  import("@/components/nashmia/documents/DocumentsPage").then((m) => ({
    default: m.DocumentsPage,
  })),
);

const title = "My Drive & Documents | Nashmia Logistics Platform";
const description =
  "Access, manage, and collaborate on drive documents, spreadsheets, certificates, and quick access folders.";

export const Route = createFileRoute("/documents")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: DocumentsRoute,
});

function DocumentsRoute() {
  return (
    <AppLayout bg="bg-white dark:bg-[#090B0E]">
      {({ onOpenMobileMenu }) => (
        <Suspense
          fallback={
            <div className="space-y-6 p-4 sm:p-6">
              <DocumentsFoldersSkeleton />
              <DocumentsTableSkeleton rows={6} />
            </div>
          }
        >
          <DocumentsPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
