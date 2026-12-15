import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import {
  EmailListSkeleton,
  EmailPreviewSkeleton,
} from "@/components/nashmia/skeletons/EmailSkeletons";

const EmailsManagementPage = lazy(() =>
  import("@/components/nashmia/emails/EmailsManagementPage").then((m) => ({
    default: m.EmailsManagementPage,
  })),
);

const title = "Emails Management | Nashmia Industries Logistics Platform";
const description =
  "Manage booking requests, sent emails, drafts, and email correspondence within the Nashmia Industries operating system.";

export const Route = createFileRoute("/emails")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: EmailsRoute,
});

function EmailsRoute() {
  return (
    <AppLayout>
      {({ onOpenMobileMenu }) => (
        <Suspense
          fallback={
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-6 h-[calc(100vh-80px)]">
              <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] overflow-hidden">
                <EmailListSkeleton count={6} />
              </div>
              <div className="hidden lg:block lg:col-span-7">
                <EmailPreviewSkeleton />
              </div>
            </div>
          }
        >
          <EmailsManagementPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
