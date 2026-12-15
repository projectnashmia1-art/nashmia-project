import React, { useState, useMemo } from "react";
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  Inbox,
  Lightbulb,
  Mail,
  MessageSquareReply,
  Package,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { showPillToast } from "@/lib/pill-toast";
import { useNotifications, type NotificationItem } from "@/lib/notifications-context";
import { cn } from "@/lib/utils";
import { NotificationsListSkeleton } from "@/components/nashmia/skeletons/NotificationSkeletons";

interface AINotificationCenterProps {
  onClose?: () => void;
  className?: string;
  isBottomSheet?: boolean;
}

type DateTabType = "all" | "today" | "thisWeek" | "earlier";
type FilterType = "all" | "replies" | "requests" | "milestones" | "cutoffs" | "unread";

export const AINotificationCenter: React.FC<AINotificationCenterProps> = ({
  onClose,
  className,
  isBottomSheet = false,
}) => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isSyncing,
    markAsRead,
    markAllAsRead,
    clearAll,
    deleteNotification,
    refreshNotifications,
  } = useNotifications();

  const [activeDateTab, setActiveDateTab] = useState<DateTabType>("all");
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Filter items by Date Tab + Sub Filter + Search Query
  const filteredItems = useMemo(() => {
    return notifications.filter((item) => {
      // 1. Date Tab Filter
      if (activeDateTab !== "all" && item.category !== activeDateTab) {
        return false;
      }

      // 2. Category Sub-filter
      if (filterType === "replies" && item.type !== "booking_reply") return false;
      if (filterType === "requests" && item.type !== "booking_request") return false;
      if (filterType === "milestones" && item.type !== "tracking_event" && item.type !== "system")
        return false;
      if (filterType === "cutoffs" && item.type !== "cutoff_reminder") return false;
      if (filterType === "unread" && !item.unread) return false;

      // 3. Search Query Filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const titleMatch = item.title.toLowerCase().includes(query);
        const descMatch = (item.rawDescription || "").toLowerCase().includes(query);
        const refMatch = (item.bookingReference || "").toLowerCase().includes(query);
        const senderMatch = (item.senderName || "").toLowerCase().includes(query);
        const recipientMatch = (item.recipientName || "").toLowerCase().includes(query);

        if (!titleMatch && !descMatch && !refMatch && !senderMatch && !recipientMatch) {
          return false;
        }
      }

      return true;
    });
  }, [notifications, activeDateTab, filterType, searchQuery]);

  // Dynamic counts
  const totalCount = notifications.length;
  const replyCount = useMemo(
    () => notifications.filter((n) => n.type === "booking_reply").length,
    [notifications],
  );
  const requestCount = useMemo(
    () => notifications.filter((n) => n.type === "booking_request").length,
    [notifications],
  );
  const milestoneCount = useMemo(
    () => notifications.filter((n) => n.type === "tracking_event" || n.type === "system").length,
    [notifications],
  );
  const cutoffCount = useMemo(
    () => notifications.filter((n) => n.type === "cutoff_reminder").length,
    [notifications],
  );

  const todayCount = useMemo(
    () => notifications.filter((n) => n.category === "today").length,
    [notifications],
  );
  const thisWeekCount = useMemo(
    () => notifications.filter((n) => n.category === "thisWeek").length,
    [notifications],
  );
  const earlierCount = useMemo(
    () => notifications.filter((n) => n.category === "earlier").length,
    [notifications],
  );

  const renderIcon = (type: NotificationItem["icon"], itemType: NotificationItem["type"]) => {
    if (itemType === "cutoff_reminder" || type === "alert") {
      return <Timer className="size-4.5 text-amber-600 dark:text-amber-400 stroke-[2.2]" />;
    }
    if (itemType === "booking_reply" || itemType === "quote_received" || type === "reply") {
      return <MessageSquareReply className="size-4.5 text-emerald-600 dark:text-emerald-400 stroke-[2.2]" />;
    }
    if (itemType === "booking_request" || type === "mail") {
      return <Send className="size-4.5 text-slate-900 dark:text-zinc-100 stroke-[2.2]" />;
    }
    if (itemType === "booking_confirmed" || type === "check") {
      return <CheckCircle2 className="size-4.5 text-blue-600 dark:text-blue-400 stroke-[2]" />;
    }
    if (itemType === "document_uploaded" || type === "package") {
      return <Package className="size-4.5 text-indigo-600 dark:text-indigo-400 stroke-[2]" />;
    }
    switch (type) {
      case "sparkles":
        return <Sparkles className="size-4.5 text-purple-600 dark:text-purple-400 stroke-[2]" />;
      case "check":
        return <CheckCircle2 className="size-4.5 text-blue-600 dark:text-blue-400 stroke-[2]" />;
      case "shield":
        return <ShieldCheck className="size-4.5 text-indigo-600 dark:text-indigo-400 stroke-[2]" />;
      case "package":
        return <Package className="size-4.5 text-amber-600 dark:text-amber-400 stroke-[2]" />;
      case "trend":
        return <TrendingUp className="size-4.5 text-slate-700 dark:text-zinc-300 stroke-[2]" />;
      case "wrench":
        return <Wrench className="size-4.5 text-slate-700 dark:text-zinc-300 stroke-[2]" />;
      default:
        return <Lightbulb className="size-4.5 text-slate-700 dark:text-zinc-300 stroke-[2]" />;
    }
  };

  const handleItemClick = (item: NotificationItem) => {
    markAsRead(item.id);
    onClose?.();

    const isCutoff =
      item.type === "cutoff_reminder" ||
      item.type === "cutoff_updated" ||
      item.linkUrl?.includes("tab=cutoffs") ||
      (item.title || "").toLowerCase().includes("cut-off") ||
      (item.title || "").toLowerCase().includes("cutoff") ||
      (typeof item.description === "string" &&
        (item.description.toLowerCase().includes("cut-off") ||
          item.description.toLowerCase().includes("cutoff")));

    const isDoc =
      item.type === "document_uploaded" ||
      item.linkUrl?.includes("tab=documents") ||
      item.linkUrl?.includes("/documents") ||
      (item.title || "").toLowerCase().includes("document") ||
      (typeof item.description === "string" && item.description.toLowerCase().includes("document"));

    const ref =
      item.bookingReference?.trim() ||
      `${item.title} ${item.description} ${item.linkUrl || ""}`
        .match(
          /\b(MOV-\d{4}-\d{3,6}|BK-[A-Z0-9-]+|REQ-[A-Z0-9-]+|REF-[A-Z0-9-]+|NASH-[A-Z0-9-]+)\b/i,
        )?.[0]
        ?.trim();

    // 1. Movement-centric, Cut-off & Document events: open Movement Details popup directly in place with focus
    if (ref) {
      window.dispatchEvent(
        new CustomEvent("nashmia_open_movement_drawer", {
          detail: {
            movementNumber: ref,
            reference: ref,
            bookingId: ref,
            defaultTab: isCutoff ? "cutoffs" : isDoc ? "documents" : "overview",
            isDocument: isDoc,
          },
        }),
      );
      return;
    }

    // 2. Request & Quote events (new booking requests, incoming forwarder quotes, offer awards)
    if (
      item.type === "booking_request" ||
      item.type === "quote_received" ||
      item.linkUrl?.includes("/requests")
    ) {
      navigate({
        to: "/requests",
      });
      return;
    }

    // 3. Document events without specific movement
    if (item.type === "document_uploaded" || item.linkUrl?.includes("/documents")) {
      navigate({
        to: "/documents",
      });
      return;
    }

    // 4. Fallback link or search
    if (item.linkUrl) {
      const cleanUrl = item.linkUrl.replace(/^\/movements/, "/");
      navigate({ to: cleanUrl });
    } else if (ref) {
      navigate({
        to: "/",
        search: { ref } as Record<string, unknown>,
      });
      window.dispatchEvent(
        new CustomEvent("nashmia_open_movement_drawer", {
          detail: { movementNumber: ref, reference: ref },
        }),
      );
    } else {
      showPillToast.info(item.rawDescription || item.title, item.title);
    }
  };

  return (
    <div
      id="ai-notification-center"
      className={cn(
        "text-left font-sans transition-all select-none w-full max-w-full overflow-hidden",
        isBottomSheet
          ? "rounded-none bg-transparent p-0 border-0 shadow-none"
          : "w-[min(460px,calc(100vw-24px))] max-w-full rounded-[24px] bg-white dark:bg-[#14171F] p-4 sm:p-5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.18),0_0_1px_1px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.75)] border border-slate-100/90 dark:border-white/10",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3 gap-2 w-full max-w-full">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <div className="relative grid size-8 sm:size-8.5 shrink-0 place-items-center rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm">
            <Bell className="size-3.5 sm:size-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 size-2 sm:size-2.5 rounded-full bg-slate-950 dark:bg-emerald-400 ring-2 ring-white dark:ring-[#14171F]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h2 className="text-[14.5px] sm:text-[15.5px] font-bold tracking-tight text-slate-900 dark:text-zinc-100 truncate">
                Notification Center
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex shrink-0 items-center rounded-full bg-slate-900/10 dark:bg-white/10 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-slate-900 dark:text-zinc-100">
                  {unreadCount} new
                </span>
              )}
            </div>
            <p className="text-[10.5px] sm:text-[11px] font-medium text-slate-400 dark:text-zinc-500 truncate max-w-[210px] xs:max-w-xs sm:max-w-none">
              Live Booking Requests & Milestones
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              clearAll();
            }}
            disabled={notifications.length === 0}
            title="Clear all notifications"
            className="flex items-center gap-1 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-1 text-[11px] sm:text-[11.5px] font-semibold text-slate-600 dark:text-zinc-300 transition-all hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:border-rose-200 dark:hover:border-rose-500/30 disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-[#161922] disabled:hover:text-slate-600 dark:disabled:hover:text-zinc-300 disabled:cursor-not-allowed"
          >
            <Trash2 className="size-3 sm:size-3.5 text-rose-500 dark:text-rose-400" />
            <span className="hidden xs:inline">Clear All</span>
            <span className="xs:hidden">Clear</span>
          </button>
          <button
            type="button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            title="Mark all as read"
            className="rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-1 text-[11px] sm:text-[11.5px] font-semibold text-slate-600 dark:text-zinc-300 transition-all hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-zinc-100 disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-[#161922] disabled:hover:text-slate-600 dark:disabled:hover:text-zinc-300 disabled:cursor-not-allowed"
          >
            <span className="hidden xs:inline">Read All</span>
            <span className="xs:hidden">Read</span>
          </button>
        </div>
      </div>

      {/* Date Period Tabs */}
      <div className="mt-2.5 sm:mt-3 grid grid-cols-4 gap-1 rounded-xl bg-slate-100/90 dark:bg-white/[0.05] p-1 w-full max-w-full">
        <button
          type="button"
          onClick={() => setActiveDateTab("all")}
          className={cn(
            "rounded-lg py-1 px-1 text-[11px] sm:text-[12px] font-semibold transition-all flex items-center justify-center gap-0.5 sm:gap-1 truncate",
            activeDateTab === "all"
              ? "bg-white dark:bg-[#1E222D] text-slate-900 dark:text-zinc-100 shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-none"
              : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
          )}
        >
          <span>All</span>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500">({totalCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveDateTab("today")}
          className={cn(
            "rounded-lg py-1 px-1 text-[11px] sm:text-[12px] font-semibold transition-all flex items-center justify-center gap-0.5 sm:gap-1 truncate",
            activeDateTab === "today"
              ? "bg-white dark:bg-[#1E222D] text-slate-900 dark:text-zinc-100 shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-none"
              : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
          )}
        >
          <span>Today</span>
          {todayCount > 0 && (
            <span className="text-[10px] text-slate-400 dark:text-zinc-500">({todayCount})</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveDateTab("thisWeek")}
          className={cn(
            "rounded-lg py-1 px-1 text-[11px] sm:text-[12px] font-semibold transition-all flex items-center justify-center gap-0.5 sm:gap-1 truncate",
            activeDateTab === "thisWeek"
              ? "bg-white dark:bg-[#1E222D] text-slate-900 dark:text-zinc-100 shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-none"
              : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
          )}
        >
          <span>
            <span className="hidden sm:inline">This </span>Week
          </span>
          {thisWeekCount > 0 && (
            <span className="text-[10px] text-slate-400 dark:text-zinc-500">({thisWeekCount})</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveDateTab("earlier")}
          className={cn(
            "rounded-lg py-1 px-1 text-[11px] sm:text-[12px] font-semibold transition-all flex items-center justify-center gap-0.5 sm:gap-1 truncate",
            activeDateTab === "earlier"
              ? "bg-white dark:bg-[#1E222D] text-slate-900 dark:text-zinc-100 shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-none"
              : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
          )}
        >
          <span>Earlier</span>
          {earlierCount > 0 && (
            <span className="text-[10px] text-slate-400 dark:text-zinc-500">({earlierCount})</span>
          )}
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="mt-2.5 relative w-full max-w-full">
        <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter by ref, forwarder, or keyword..."
          className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200/90 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] text-[12px] text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-[#1A1E28] focus:outline-none focus:ring-1 focus:ring-slate-900 dark:focus:ring-white/30 truncate"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] sm:text-xs no-scrollbar w-full max-w-full">
        <button
          type="button"
          onClick={() => setFilterType("all")}
          className={cn(
            "px-2.5 py-1 rounded-lg font-medium transition-all shrink-0",
            filterType === "all"
              ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-xs"
              : "bg-slate-100/70 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-white/[0.1]",
          )}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setFilterType("replies")}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-all shrink-0",
            filterType === "replies"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25",
          )}
        >
          <MessageSquareReply className="size-3" />
          <span>Replies ({replyCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("requests")}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-all shrink-0",
            filterType === "requests"
              ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950 shadow-xs"
              : "bg-slate-900/10 dark:bg-white/[0.08] text-slate-900 dark:text-zinc-200 hover:bg-slate-900/15 dark:hover:bg-white/[0.14]",
          )}
        >
          <Send className="size-3" />
          <span>Sent Requests ({requestCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("milestones")}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-all shrink-0",
            filterType === "milestones"
              ? "bg-purple-600 text-white shadow-xs"
              : "bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-500/25",
          )}
        >
          <Sparkles className="size-3" />
          <span>Milestones ({milestoneCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("cutoffs")}
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-all shrink-0",
            filterType === "cutoffs"
              ? "bg-amber-600 text-white shadow-xs"
              : "bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25",
          )}
        >
          <Timer className="size-3" />
          <span>Cut-Offs ({cutoffCount})</span>
        </button>
      </div>

      {/* Notifications Scroll Area */}
      <div
        className={cn(
          "mt-2.5 sm:mt-3 divide-y divide-slate-100 dark:divide-white/5 overflow-y-auto pr-0.5 sm:pr-1 w-full max-w-full",
          isBottomSheet ? "max-h-[50vh] sm:max-h-[55vh]" : "max-h-[340px]",
        )}
      >
        {isSyncing && notifications.length === 0 ? (
          <NotificationsListSkeleton count={4} />
        ) : filteredItems.length === 0 ? (
          <div className="py-10 text-center">
            <Inbox className="size-8 mx-auto text-slate-300 dark:text-zinc-600 mb-2" />
            <p className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              No notifications found
            </p>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
              {searchQuery
                ? `No results matching "${searchQuery}".`
                : filterType !== "all"
                  ? `No ${filterType} available in this view.`
                  : "All operational communication is synchronized."}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isConfirmed =
              item.type === "booking_confirmed" ||
              item.title.toLowerCase().includes("confirmed") ||
              item.description.toLowerCase().includes("confirmed");
            const isReply = item.type === "booking_reply";
            const isRequest = item.type === "booking_request";
            const isCutoff = item.type === "cutoff_reminder";

            const displayRef =
              item.bookingReference ||
              `${item.title} ${item.description}`.match(
                /\b(MOV-\d{4}-\d{3,6}|BK-[A-Z0-9-]+|REQ-[A-Z0-9-]+|REF-[A-Z0-9-]+|NASH-[A-Z0-9-]+)\b/i,
              )?.[0];

            return (
              <div
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={cn(
                  "group relative flex cursor-pointer items-start gap-2.5 sm:gap-3 py-2.5 sm:py-3 px-1.5 sm:px-2 rounded-xl transition-all hover:bg-slate-50 dark:hover:bg-white/[0.04] active:scale-[0.99] w-full max-w-full min-w-0",
                  item.unread &&
                    "bg-slate-900/4 dark:bg-white/[0.05] hover:bg-slate-900/8 dark:hover:bg-white/[0.08]",
                )}
              >
                {/* Left Icon */}
                <div
                  className={cn(
                    "grid size-8 sm:size-9 shrink-0 place-items-center rounded-xl border bg-white dark:bg-[#161922] shadow-2xs transition-all",
                    isCutoff
                      ? "border-amber-200 dark:border-amber-500/30 bg-amber-50/90 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : isConfirmed
                        ? "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : isReply
                          ? "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : isRequest
                            ? "border-slate-900/25 dark:border-white/15 bg-slate-900/5 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100"
                            : "border-slate-200/90 dark:border-white/10 text-slate-600 dark:text-zinc-300",
                  )}
                >
                  {renderIcon(item.icon, item.type)}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      {item.unread && (
                        <span className="size-1.5 shrink-0 rounded-full bg-slate-950 dark:bg-white" />
                      )}
                      <span className="truncate text-[12.5px] sm:text-[13px] font-bold text-slate-900 dark:text-zinc-100">
                        {item.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-[10.5px] sm:text-[11px] font-normal text-slate-400 dark:text-zinc-500">
                      {item.time}
                    </span>
                  </div>

                  {/* Description / Snippet */}
                  <p className="mt-0.5 text-[11.5px] sm:text-[12px] leading-relaxed text-slate-600 dark:text-zinc-400 line-clamp-2 break-words">
                    {item.description}
                  </p>

                  {/* Badges / Tags */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1 sm:gap-1.5 max-w-full">
                    {displayRef && (
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold tracking-tight shadow-2xs truncate max-w-[130px]",
                          isConfirmed
                            ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30"
                            : "bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-300 border border-slate-200/60 dark:border-white/10",
                        )}
                      >
                        {displayRef}
                      </span>
                    )}
                    {isConfirmed && (
                      <span className="inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-500/30">
                        <CheckCircle2 className="size-2.5 sm:size-3" />
                        Confirmed
                      </span>
                    )}
                    {isReply && !isConfirmed && (
                      <span className="inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded-md">
                        <MessageSquareReply className="size-2.5 sm:size-3" />
                        Reply
                      </span>
                    )}
                    {isRequest && (
                      <span className="inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] font-semibold text-slate-900 dark:text-zinc-200 bg-slate-900/10 dark:bg-white/10 px-1.5 py-0.5 rounded-md">
                        <Send className="size-2.5 sm:size-3" />
                        Request Sent
                      </span>
                    )}
                    {isCutoff && (
                      <span className="inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-1.5 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-500/30">
                        <Timer className="size-2.5 sm:size-3" />
                        Deadline
                      </span>
                    )}
                    {isCutoff && item.cutoffDetails?.cutoffType && (
                      <span className="inline-flex items-center text-[10px] sm:text-[10.5px] font-medium text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-500/20 px-1.5 py-0.5 rounded-md truncate max-w-[110px]">
                        {item.cutoffDetails.cutoffType}
                      </span>
                    )}
                    <span className="text-[10px] sm:text-[10.5px] text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-200 inline-flex items-center gap-0.5 ml-auto opacity-0 sm:group-hover:opacity-100 transition-opacity font-medium">
                      Open <ExternalLink className="size-2.5" />
                    </span>
                  </div>
                </div>

                {/* Dismiss item button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNotification(item.id);
                  }}
                  className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 text-slate-400 dark:text-zinc-500 hover:text-rose-500 dark:hover:text-rose-400 p-1 rounded transition-all shrink-0"
                  title="Dismiss notification"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-white/10 pt-2.5 text-[11px] sm:text-[11.5px] w-full max-w-full">
        <button
          type="button"
          onClick={clearAll}
          className="text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
        >
          Clear all
        </button>
        <button
          type="button"
          onClick={() => {
            onClose?.();
            navigate({ to: "/emails" });
          }}
          className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-zinc-100 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <Mail className="size-3.5" />
          <span>Open Email Center</span>
        </button>
      </div>
    </div>
  );
};
