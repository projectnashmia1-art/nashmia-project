import { useState } from "react";
import { Bell } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useNotifications } from "@/lib/notifications-context";
import { cn } from "@/lib/utils";
import { AINotificationCenter } from "./AINotificationCenter";

interface NotificationCenterTriggerProps {
  className?: string;
  id?: string;
  iconClassName?: string;
}

export function NotificationCenterTrigger({
  className,
  id,
  iconClassName = "size-4",
}: NotificationCenterTriggerProps) {
  const { unreadCount, isMounted } = useNotifications();
  const [isDesktopOpen, setIsDesktopOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <>
      {/* Desktop & Tablet Popover (Visible on sm and up) */}
      <div className="hidden sm:block">
        <Popover open={isDesktopOpen} onOpenChange={setIsDesktopOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              id={id}
              aria-label="Notifications"
              className={cn("relative cursor-pointer focus:outline-none", className)}
            >
              <Bell className={iconClassName} />
              {isMounted && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-slate-950 dark:bg-white px-1 text-[10px] font-bold text-white dark:text-slate-950 shadow-[0_2px_6px_rgba(15,23,42,0.4)] ring-2 ring-white dark:ring-[#090B0E] animate-in zoom-in-50">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-auto max-w-[calc(100vw-24px)] p-0 border-0 bg-transparent shadow-none"
          >
            {isDesktopOpen && <AINotificationCenter onClose={() => setIsDesktopOpen(false)} />}
          </PopoverContent>
        </Popover>
      </div>

      {/* Mobile Bottom Sheet (Visible below sm) */}
      <div className="block sm:hidden">
        <button
          type="button"
          id={id ? `${id}-mobile` : "mobile-notifications-button"}
          onClick={() => setIsMobileOpen(true)}
          aria-label="Notifications"
          className={cn("relative cursor-pointer focus:outline-none", className)}
        >
          <Bell className={iconClassName} />
          {isMounted && unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-slate-950 dark:bg-white px-1 text-[10px] font-bold text-white dark:text-slate-950 shadow-[0_2px_6px_rgba(15,23,42,0.4)] ring-2 ring-white dark:ring-[#090B0E] animate-in zoom-in-50">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetContent
            side="bottom"
            className="px-3.5 pt-1.5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:hidden rounded-t-[28px] border-t border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] max-h-[88dvh] overflow-y-auto overflow-x-hidden w-full max-w-full"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Notification Center</SheetTitle>
            </SheetHeader>
            {isMobileOpen && (
              <AINotificationCenter isBottomSheet onClose={() => setIsMobileOpen(false)} />
            )}
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
