import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/nashmia/AppLayout";
import { Skeleton } from "@/components/ui/skeleton";

const ProfileSettingsPage = lazy(() =>
  import("@/components/nashmia/profile/ProfileSettingsPage").then((m) => ({
    default: m.ProfileSettingsPage,
  })),
);

const title = "Profile & Account Settings | Nashmia Industries Logistics Platform";
const description =
  "Manage authenticated user credentials, organizational details, security preferences, and Supabase backend status.";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: SettingsRoute,
});

function SettingsRoute() {
  return (
    <AppLayout>
      {({ onOpenMobileMenu }) => (
        <Suspense
          fallback={
            <div className="space-y-6 p-4 sm:p-6">
              <Skeleton className="h-9 w-48 rounded-xl bg-slate-200/70 dark:bg-white/10" />
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <Skeleton className="h-[280px] rounded-2xl bg-slate-200/60 dark:bg-white/[0.06]" />
                <Skeleton className="lg:col-span-3 h-[380px] rounded-2xl bg-slate-200/60 dark:bg-white/[0.06]" />
              </div>
            </div>
          }
        >
          <ProfileSettingsPage onOpenMobileMenu={onOpenMobileMenu} />
        </Suspense>
      )}
    </AppLayout>
  );
}
