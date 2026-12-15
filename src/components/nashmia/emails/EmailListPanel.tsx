import { useState, useMemo, useEffect } from "react";
import {
  Search,
  SlidersHorizontal,
  Paperclip,
  RotateCcw,
  CheckCircle2,
  FileEdit,
  Inbox,
  X,
} from "lucide-react";
import type { EmailMessageRecord } from "@/types/email.types";
import { cn } from "@/lib/utils";
import { classifyConfirmationDeterministic } from "@/lib/forwarder-confirmation-detector";
import { getLocalBookings } from "@/lib/supabase-services";
import { EmailListSkeleton } from "@/components/nashmia/skeletons/EmailSkeletons";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";

interface EmailListPanelProps {
  emails: EmailMessageRecord[];
  selectedEmailId: string | null;
  onSelectEmail: (email: EmailMessageRecord) => void;
  isLoading: boolean;
  onOpenComposeDraft?: (email: EmailMessageRecord) => void;
  onRetryEmail?: (email: EmailMessageRecord) => void;
}

export function formatCardTimestamp(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    const timeFormatted = d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    if (isToday) {
      return timeFormatted;
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getDate() === yesterday.getDate() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getFullYear() === yesterday.getFullYear();

    if (isYesterday) {
      return "Yesterday";
    }

    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 3600 * 24));
    if (diffDays < 7) {
      return d.toLocaleDateString("en-US", { weekday: "short" });
    }

    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function EmailListPanel({
  emails,
  selectedEmailId,
  onSelectEmail,
  isLoading,
  onOpenComposeDraft,
  onRetryEmail,
}: EmailListPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("ALL");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("ALL");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const handleUpdate = () => {
      setRefreshTick((t) => t + 1);
    };

    window.addEventListener("nashmia_booking_confirmed", handleUpdate);
    window.addEventListener("nashmia_forwarder_offer_received", handleUpdate);
    window.addEventListener("nashmia_multi_forwarder_updated", handleUpdate);
    window.addEventListener("nashmia_multi_forwarder_dispatched", handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener("nashmia_booking_confirmed", handleUpdate);
      window.removeEventListener("nashmia_forwarder_offer_received", handleUpdate);
      window.removeEventListener("nashmia_multi_forwarder_updated", handleUpdate);
      window.removeEventListener("nashmia_multi_forwarder_dispatched", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const { confirmedBookingRefs, acceptedThreadIds } = useMemo(() => {
    const refs = new Set<string>();
    const threads = new Set<string>();

    const bookings = getLocalBookings();
    for (const b of bookings) {
      const statusUpper = (b.status || "").toUpperCase();
      const confUpper = (b.confirmation_status || "").toUpperCase();
      if (
        statusUpper.includes("CONFIRM") ||
        statusUpper === "LOADED" ||
        statusUpper === "IN TRANSIT" ||
        confUpper === "CONFIRMED"
      ) {
        if (b.booking_reference) refs.add(b.booking_reference.trim().toUpperCase());
        if (b.movement_number) refs.add(b.movement_number.trim().toUpperCase());
        if (b.reference) refs.add(b.reference.trim().toUpperCase());
        if (b.id) refs.add(b.id.trim().toUpperCase());
      }
    }

    try {
      const fwdRaw = localStorage.getItem("nashmia_forwarder_requests");
      if (fwdRaw) {
        const parsed = JSON.parse(fwdRaw);
        if (Array.isArray(parsed)) {
          for (const req of parsed) {
            if (req.status === "ACCEPTED" || req.status === "OFFER_RECEIVED") {
              if (req.movementNumber) refs.add(req.movementNumber.trim().toUpperCase());
              if (req.bookingId) refs.add(req.bookingId.trim().toUpperCase());
              if (req.gmailThreadId) threads.add(req.gmailThreadId.trim());
            }
          }
        }
      }
    } catch {
      // ignore JSON parse error
    }

    try {
      const cachedRaw = localStorage.getItem("nashmia_cached_bookings");
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed)) {
          for (const b of parsed) {
            const st = (b.status || "").toUpperCase();
            const cf = (b.confirmationStatus || b.confirmation_status || "").toUpperCase();
            if (st.includes("CONFIRM") || cf === "CONFIRMED") {
              if (b.reference) refs.add(b.reference.trim().toUpperCase());
              if (b.id) refs.add(b.id.trim().toUpperCase());
            }
          }
        }
      }
    } catch {
      // ignore
    }

    return { confirmedBookingRefs: refs, acceptedThreadIds: threads };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emails, refreshTick]);

  const filteredList = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return emails.filter((item) => {
      if (q) {
        const matchRecipient = `${item.toEmail} ${item.toName || ""}`.toLowerCase().includes(q);
        const matchSender = `${item.fromEmail} ${item.fromName || ""}`.toLowerCase().includes(q);
        const matchSubject = item.subject.toLowerCase().includes(q);
        const matchRef = (item.bookingReference || "").toLowerCase().includes(q);
        const matchBody = item.body.toLowerCase().includes(q);
        const matchForwarder = (item.forwarderName || "").toLowerCase().includes(q);

        if (
          !matchRecipient &&
          !matchSender &&
          !matchSubject &&
          !matchRef &&
          !matchBody &&
          !matchForwarder
        ) {
          return false;
        }
      }

      if (selectedStatusFilter !== "ALL" && item.status !== selectedStatusFilter) {
        return false;
      }

      if (selectedTypeFilter !== "ALL" && item.emailType !== selectedTypeFilter) {
        return false;
      }

      return true;
    });
  }, [emails, searchQuery, selectedStatusFilter, selectedTypeFilter]);

  const hasActiveFilters = selectedStatusFilter !== "ALL" || selectedTypeFilter !== "ALL";

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden select-none">
      {/* Top Integrated Search & Filter Bar */}
      <div className="relative border-b border-slate-100 dark:border-white/[0.06] px-3.5 py-2.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <Search className="size-4 text-slate-400 dark:text-zinc-500 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search emails..."
            className="flex-1 min-w-0 bg-transparent text-[13.5px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none py-1"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 p-1 rounded-lg cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFilterOpen((v) => !v)}
            title="Filter options"
            aria-label="Filter emails"
            className={cn(
              "p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer",
              isFilterOpen || hasActiveFilters
                ? "bg-slate-100 dark:bg-white/10 text-slate-950 dark:text-white"
                : "text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]",
            )}
          >
            <SlidersHorizontal className="size-4" />
          </button>
        </div>

        {/* Collapsible Filter Drawer */}
        {isFilterOpen && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-zinc-300">
              <span>Filter conversations</span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStatusFilter("ALL");
                    setSelectedTypeFilter("ALL");
                  }}
                  className="text-slate-900 dark:text-white hover:underline text-[11px] font-semibold cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <LifecycleDropdownSelect
                label="Status"
                value={selectedStatusFilter}
                onChange={(val) => setSelectedStatusFilter(val)}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "SENT", label: "Sent" },
                  { value: "PENDING", label: "Pending" },
                  { value: "DRAFT", label: "Drafts" },
                  { value: "FAILED", label: "Failed" },
                ]}
                placeholder="All Statuses"
                size="sm"
                activeColor="teal"
                triggerClassName="h-8 w-full text-xs font-medium"
              />

              <LifecycleDropdownSelect
                label="Category"
                value={selectedTypeFilter}
                onChange={(val) => setSelectedTypeFilter(val)}
                options={[
                  { value: "ALL", label: "All Categories" },
                  { value: "BOOKING_REQUEST", label: "Booking Request" },
                  { value: "BOOKING_CONFIRMATION", label: "Confirmation" },
                  { value: "BOOKING_UPDATE", label: "Booking Update" },
                ]}
                placeholder="All Categories"
                size="sm"
                activeColor="teal"
                triggerClassName="h-8 w-full text-xs font-medium"
              />
            </div>
          </div>
        )}
      </div>

      {/* Scrollable Email Rows */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.06] scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-white/10">
        {isLoading ? (
          <EmailListSkeleton count={5} />
        ) : filteredList.length === 0 ? (
          <div className="p-10 text-center space-y-2.5">
            <div className="size-10 rounded-full bg-slate-100 dark:bg-[#161922] text-slate-400 dark:text-zinc-500 grid place-items-center mx-auto">
              <Inbox className="size-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              No emails found
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-xs mx-auto">
              {searchQuery || hasActiveFilters
                ? "No conversations match your current filters."
                : "No messages recorded in this mailbox yet."}
            </p>
          </div>
        ) : (
          filteredList.map((item) => {
            const isSelected = selectedEmailId === item.id;
            const senderName =
              item.direction === "outbound"
                ? item.toName || item.forwarderName || item.toEmail
                : item.fromName ||
                  item.forwarderName ||
                  (item.fromEmail
                    ? item.fromEmail.split("@")[0]?.replace(/[._-]/g, " ") || "Freight Forwarder"
                    : "Freight Forwarder");

            const timeText = formatCardTimestamp(item.sentAt || item.createdAt);
            const previewText = item.snippet || item.body || "No preview available";
            const attachmentCount =
              item.attachments && item.attachments.length > 0 ? item.attachments.length : 0;

            const movementRef =
              item.movementNumber ||
              item.bookingReference ||
              `${item.subject} ${item.body} ${item.snippet || ""}`.match(
                /\b(MOV-\d{4}-\d{3,6}|BK-[A-Z0-9-]+|REQ-[A-Z0-9-]+|REF-[A-Z0-9-]+|NASH-[A-Z0-9-]+)\b/i,
              )?.[0];

            const detResult = classifyConfirmationDeterministic(
              item.subject || "",
              item.body || item.snippet || "",
              item.snippet,
            );

            const isDeterministicConfirmed = detResult?.status === "CONFIRMED";
            const isLinkedBookingConfirmed = Boolean(
              movementRef && confirmedBookingRefs.has(movementRef.trim().toUpperCase()),
            );

            const textLower = `${item.subject} ${item.body} ${item.snippet || ""}`.toLowerCase();
            const hasConfirmKeyword =
              textLower.includes("booking confirmed") ||
              textLower.includes("space confirmed") ||
              textLower.includes("booking is confirmed") ||
              textLower.includes("space is confirmed") ||
              textLower.includes("booking has been confirmed") ||
              textLower.includes("we confirm") ||
              textLower.includes("pleased to confirm") ||
              textLower.includes("happy to confirm") ||
              textLower.includes("allocation confirmed") ||
              textLower.includes("booking approved") ||
              textLower.includes("booking accepted") ||
              textLower.includes("space secured") ||
              textLower.includes("confirmed as booked") ||
              textLower.includes("confirmed for sailing") ||
              textLower.includes("confirmed on vessel") ||
              textLower.includes("confirmed with carrier");

            const isThreadAccepted = Boolean(
              (item.threadId && acceptedThreadIds.has(item.threadId.trim())) ||
              (item.gmailThreadId && acceptedThreadIds.has(item.gmailThreadId.trim())),
            );

            const isConfirmed =
              item.confirmationStatus === "CONFIRMED" ||
              item.emailType === "BOOKING_CONFIRMATION" ||
              isDeterministicConfirmed ||
              isLinkedBookingConfirmed ||
              isThreadAccepted ||
              hasConfirmKeyword;

            const initials =
              senderName
                .split(" ")
                .map((n) => n[0])
                .filter(Boolean)
                .slice(0, 2)
                .join("")
                .toUpperCase() || "EM";

            return (
              <div
                key={item.id}
                onClick={() => onSelectEmail(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectEmail(item);
                  }
                }}
                className={cn(
                  "group relative px-4 py-3.5 transition-colors cursor-pointer outline-none focus-visible:bg-slate-50 dark:focus-visible:bg-white/[0.06]",
                  isSelected
                    ? "bg-slate-50/90 dark:bg-white/[0.07]"
                    : "hover:bg-slate-50/60 dark:hover:bg-white/[0.03]",
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Clean Initial Avatar */}
                  <div
                    className={cn(
                      "size-9 rounded-full grid place-items-center font-semibold text-[11px] shrink-0 mt-0.5",
                      isSelected
                        ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                        : isConfirmed
                          ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                          : "bg-slate-100 dark:bg-[#161922] text-slate-600 dark:text-zinc-300",
                    )}
                  >
                    {initials}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    {/* Row 1: Sender & Time */}
                    <div className="flex items-baseline justify-between gap-2">
                      <h4
                        className={cn(
                          "text-[13.5px] truncate leading-snug",
                          isSelected
                            ? "font-semibold text-slate-950 dark:text-white"
                            : "font-semibold text-slate-900 dark:text-zinc-100",
                        )}
                      >
                        {senderName}
                      </h4>
                      <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium whitespace-nowrap shrink-0 tabular-nums">
                        {timeText}
                      </span>
                    </div>

                    {/* Row 2: Subject */}
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-[13px] font-medium text-slate-700 dark:text-zinc-200 truncate flex-1">
                        {item.subject}
                      </p>
                      {attachmentCount > 0 && (
                        <Paperclip className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                      )}
                    </div>

                    {/* Row 3: Snippet */}
                    <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-1 leading-relaxed">
                      {previewText}
                    </p>

                    {/* Row 4: Unboxed Metadata / Inline Actions */}
                    {(isConfirmed ||
                      movementRef ||
                      item.status === "DRAFT" ||
                      item.status === "FAILED") && (
                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          {isConfirmed && (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                              <CheckCircle2 className="size-3 shrink-0" />
                              Confirmed
                            </span>
                          )}
                          {isConfirmed && movementRef && (
                            <span className="text-slate-300 dark:text-zinc-600" aria-hidden="true">
                              ·
                            </span>
                          )}
                          {movementRef && (
                            <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                              {movementRef}
                            </span>
                          )}
                          {item.status === "DRAFT" && onOpenComposeDraft && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenComposeDraft(item);
                              }}
                              className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-zinc-200 hover:underline cursor-pointer"
                            >
                              <FileEdit className="size-3" />
                              Edit Draft
                            </button>
                          )}
                          {item.status === "FAILED" && onRetryEmail && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRetryEmail(item);
                              }}
                              className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              <RotateCcw className="size-3" />
                              Retry Send
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
