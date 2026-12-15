import { useState, useEffect, useRef, useCallback } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Check,
  Clock,
  Container,
  Copy,
  Edit2,
  MessageCircle,
  Plus,
  Send,
  Ship,
  X,
} from "lucide-react";
import { ForwarderAccount } from "@/lib/forwarders-data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { useSwipeToDismiss } from "@/hooks/use-swipe-to-dismiss";

interface ForwarderDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  forwarder: ForwarderAccount | null;
  onEditForwarder: (forwarder: ForwarderAccount) => void;
  onToggleArchive: (forwarderId: string) => void;
  onOpenTestEmail: (forwarder: ForwarderAccount) => void;
}

function getAvatarInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function ForwarderDetailDrawer({
  open,
  onOpenChange,
  forwarder,
  onEditForwarder,
  onToggleArchive,
  onOpenTestEmail,
}: ForwarderDetailDrawerProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "rates" | "bookings">("overview");
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const backdropRef = useRef<HTMLDivElement>(null);
  const handleDragProgress = useCallback((progress: number) => {
    const el = backdropRef.current;
    if (!el) return;
    if (progress <= 0) {
      el.style.transition = "opacity 220ms ease-out";
      el.style.opacity = "";
    } else if (progress >= 1) {
      el.style.transition = "opacity 180ms ease-out";
      el.style.opacity = "0";
    } else {
      el.style.transition = "none";
      el.style.opacity = String(Math.max(0.08, 1 - progress * 0.92));
    }
  }, []);

  const { setElementRef, setHandleRef } = useSwipeToDismiss<HTMLDivElement>({
    direction: "down",
    onDismiss: () => onOpenChange(false),
    enabled: isMobile && open,
    onDragProgress: handleDragProgress,
  });

  // Lock body scroll and handle Escape key when drawer is open
  useEffect(() => {
    if (!open) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open || !forwarder) return null;

  const initials = getAvatarInitials(forwarder.name);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    toast.success(`Copied ${label}`, {
      description: text,
      duration: 2000,
    });
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onOpenChange(false);
        }
      }}
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-slate-950/50 dark:bg-black/75 animate-modal-backdrop"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        ref={setElementRef}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[92dvh] sm:max-h-[92vh] w-full max-w-3xl flex-col rounded-t-[28px] rounded-b-none sm:rounded-2xl border-t sm:border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-0 shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] animate-sheet-mobile sm:animate-modal-card overflow-hidden overscroll-y-contain outline-none"
      >
        {/* Mobile Tactile Drag Handle */}
        <div
          ref={setHandleRef}
          data-swipe-handle="true"
          className="group mx-auto pt-2 pb-1 flex h-8 w-full cursor-grab touch-none items-center justify-center sm:hidden active:cursor-grabbing select-none shrink-0 bg-white dark:bg-[#111318]"
          aria-label="Drag down to dismiss"
        >
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-zinc-600 transition-[width,background-color] duration-150 group-hover:bg-slate-400 group-active:w-14" />
        </div>

        {/* HEADER SECTION */}
        <div
          data-sheet-header="true"
          className="relative border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-5 sm:p-6 pb-4 shrink-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              {/* Square Initials Avatar */}
              <div className="grid size-14 sm:size-16 shrink-0 place-items-center rounded-2xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-[19px] font-bold text-white dark:text-zinc-100">
                {initials}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-zinc-100 truncate">
                    {forwarder.name}
                  </h2>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[11px] font-semibold tracking-tight shrink-0",
                      forwarder.status === "Active"
                        ? "text-slate-950 dark:text-zinc-100"
                        : "text-slate-500 dark:text-zinc-400",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        forwarder.status === "Active"
                          ? "bg-emerald-500"
                          : "bg-slate-400 dark:bg-zinc-500",
                      )}
                    />
                    <span>{forwarder.status}</span>
                  </span>
                </div>

                <p className="text-[13px] text-slate-500 dark:text-zinc-400 font-medium truncate mt-0.5">
                  Freight Forwarder &amp; Ocean Logistics Partner
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="rounded-md bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:text-zinc-300 tabular-nums">
                    {forwarder.code}
                  </span>
                  <span className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                    {forwarder.badge}
                  </span>
                  <span className="text-[11.5px] text-slate-400 dark:text-zinc-500">
                    {forwarder.country} ({forwarder.countryCode})
                  </span>
                </div>
              </div>
            </div>

            {/* Top Right: Actions & Close */}
            <div className="flex items-center gap-2 self-stretch sm:self-auto shrink-0">
              <Link
                to="/new-booking"
                search={{ bookingAgentId: forwarder.id }}
                onClick={() => onOpenChange(false)}
                className="flex-1 sm:flex-none inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-4 text-xs font-semibold text-white dark:text-slate-950 transition-colors"
              >
                <Plus className="size-3.5" />
                <span>Create Booking</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  onOpenTestEmail(forwarder);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                title="Send test email"
              >
                <Send className="size-3.5 text-slate-500 dark:text-zinc-400" />
                <span className="hidden sm:inline">Test Email</span>
              </button>

              <button
                type="button"
                onClick={() => onEditForwarder(forwarder)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                title="Edit Forwarder"
              >
                <Edit2 className="size-3.5 text-slate-500 dark:text-zinc-400" />
                <span className="hidden sm:inline">Edit</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="grid size-9 place-items-center rounded-lg text-slate-400 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer ml-1"
                title="Close (Esc)"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* TABS SWITCHER */}
          <div className="flex items-center gap-2 mt-5 -mb-4">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={cn(
                "pb-2.5 text-xs font-semibold px-3 border-b-2 transition-colors cursor-pointer",
                activeTab === "overview"
                  ? "border-slate-950 dark:border-white text-slate-950 dark:text-zinc-100"
                  : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
              )}
            >
              Overview &amp; Contact
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rates")}
              className={cn(
                "pb-2.5 text-xs font-semibold px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer",
                activeTab === "rates"
                  ? "border-slate-950 dark:border-white text-slate-950 dark:text-zinc-100"
                  : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
              )}
            >
              <span>Rates &amp; Lines</span>
              <span className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.2 text-[10px] font-bold text-slate-700 dark:text-zinc-300 tabular-nums">
                {forwarder.rateCards.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("bookings")}
              className={cn(
                "pb-2.5 text-xs font-semibold px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer",
                activeTab === "bookings"
                  ? "border-slate-950 dark:border-white text-slate-950 dark:text-zinc-100"
                  : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
              )}
            >
              <span>Active Bookings</span>
              <span className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.2 text-[10px] font-bold text-slate-700 dark:text-zinc-300 tabular-nums">
                {forwarder.activeBookings}
              </span>
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-[#0D1017] p-5 sm:p-6 space-y-6 scrollbar-thin">
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* STATS STRIP */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Active Bookings
                  </span>
                  <p className="mt-1 text-[22px] font-bold text-slate-950 dark:text-zinc-100 leading-tight tabular-nums">
                    {forwarder.activeBookings}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Agreed Rates
                  </span>
                  <p className="mt-1 text-[22px] font-bold text-slate-950 dark:text-zinc-100 leading-tight tabular-nums">
                    {forwarder.rateCards.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Shipping Lines
                  </span>
                  <p className="mt-1 text-[22px] font-bold text-slate-950 dark:text-zinc-100 leading-tight tabular-nums">
                    {forwarder.shippingLines.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Tier Badge
                  </span>
                  <p className="mt-1 text-[13.5px] font-bold text-slate-950 dark:text-zinc-100 truncate leading-snug">
                    {forwarder.badge}
                  </p>
                </div>
              </div>

              {/* CONTACT INFORMATION */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Primary Contact Information
                </h4>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-1">
                    <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                      Contact Person
                    </p>
                    <p className="font-bold text-slate-950 dark:text-zinc-100 text-[14.5px]">
                      {forwarder.contactPerson}
                    </p>
                    {forwarder.contactRole && (
                      <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        {forwarder.contactRole}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-1">
                    <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                      Headquarters
                    </p>
                    <p className="font-bold text-slate-950 dark:text-zinc-100 text-[14.5px]">
                      {forwarder.country} ({forwarder.countryCode})
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono tabular-nums">
                      Agent Code: {forwarder.code}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 sm:col-span-2 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                        Email Address
                      </p>
                      <p className="font-semibold text-slate-950 dark:text-zinc-100 text-[14px] truncate mt-0.5">
                        {forwarder.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(forwarder.email, "Email")}
                      className="grid size-8 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors shrink-0 cursor-pointer"
                      title="Copy Email"
                    >
                      {copiedField === "Email" ? (
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 sm:col-span-2 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                        WhatsApp / Direct Phone
                      </p>
                      <p className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-950 dark:text-zinc-100 text-[14px] mt-0.5 tabular-nums">
                        <MessageCircle className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>{forwarder.whatsapp}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(forwarder.whatsapp, "WhatsApp")}
                      className="grid size-8 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors shrink-0 cursor-pointer"
                      title="Copy WhatsApp"
                    >
                      {copiedField === "WhatsApp" ? (
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Operational Notes */}
                {forwarder.notes && (
                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 text-[12.5px] text-slate-700 dark:text-zinc-300 space-y-1 mt-3">
                    <p className="font-bold text-slate-950 dark:text-zinc-100 flex items-center gap-1.5">
                      <Clock className="size-3.5 text-slate-500 dark:text-zinc-400" />
                      <span>Operational Notes</span>
                    </p>
                    <p className="text-slate-600 dark:text-zinc-400 leading-relaxed font-medium">
                      {forwarder.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "rates" && (
            <div className="space-y-6">
              {/* CONNECTED SHIPPING LINES */}
              <div className="space-y-2.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Connected Shipping Lines &amp; Alliances
                </h4>

                <div className="flex flex-wrap gap-2.5">
                  {forwarder.shippingLines.map((line) => (
                    <div
                      key={line}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-3.5 py-2.5"
                    >
                      <div className="grid size-7 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-950 dark:text-zinc-100">
                        <Ship className="size-3.5" />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-slate-950 dark:text-zinc-100 leading-none">
                          {line}
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-0.5">
                          Contracted Carrier
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RATE CARDS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-[14px] font-bold tracking-tight text-slate-950 dark:text-zinc-100">
                      Contracted Ocean Rate Cards
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Active agreed rates and validity periods
                    </p>
                  </div>

                  <Link
                    to="/rate-cards"
                    search={{ forwarderId: forwarder.id }}
                    onClick={() => onOpenChange(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors"
                  >
                    <span>View Rate Directory</span>
                    <ArrowRight className="size-3" />
                  </Link>
                </div>

                {forwarder.rateCards.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-zinc-500 italic py-3">
                    No active rate cards registered for this forwarder.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {forwarder.rateCards.map((rc) => (
                      <div
                        key={rc.id}
                        className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-2.5 hover:border-slate-300 dark:hover:border-white/20 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[14px] text-slate-950 dark:text-zinc-100">
                            {rc.lane}
                          </span>
                          <span className="font-mono font-bold text-xs rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-slate-700 dark:text-zinc-300">
                            {rc.containerSize}
                          </span>
                        </div>

                        <div className="flex items-baseline justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06]">
                          <div className="tabular-nums">
                            <span className="font-mono text-[20px] font-bold text-slate-950 dark:text-zinc-100">
                              ${rc.rate.toLocaleString()}
                            </span>
                            <span className="ml-1 text-xs font-bold text-slate-500 dark:text-zinc-400 font-mono">
                              {rc.currency}
                            </span>
                          </div>

                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[10.5px] font-semibold text-slate-950 dark:text-zinc-100">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            <span>{rc.status}</span>
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-400 dark:text-zinc-500 tabular-nums">
                          Effective:{" "}
                          <strong className="text-slate-700 dark:text-zinc-300 font-semibold">
                            {rc.effectiveFrom}
                          </strong>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "bookings" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-[14px] font-bold tracking-tight text-slate-950 dark:text-zinc-100">
                    Active Bookings &amp; Shipments
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Ocean shipments placed with {forwarder.name}
                  </p>
                </div>
                <Link
                  to="/new-booking"
                  search={{ bookingAgentId: forwarder.id }}
                  onClick={() => onOpenChange(false)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-950 dark:text-zinc-100 hover:underline"
                >
                  <span>New Booking</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              {forwarder.recentMovements.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 bg-white dark:bg-[#111318] p-8 text-center">
                  <Container className="mx-auto size-8 text-slate-300 dark:text-zinc-600" />
                  <p className="mt-2 text-[13.5px] font-bold text-slate-950 dark:text-zinc-100">
                    No active movements
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Bookings placed with this agent will display live stages here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {forwarder.recentMovements.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-2 hover:border-slate-300 dark:hover:border-white/20 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[13.5px] text-slate-950 dark:text-zinc-100 tabular-nums">
                            {m.ref}
                          </span>
                          <span className="text-xs text-slate-400 dark:text-zinc-600">·</span>
                          <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                            Buyer:{" "}
                            <strong className="text-slate-950 dark:text-zinc-100">
                              {m.buyerName}
                            </strong>
                          </span>
                        </div>
                        <span
                          className={cn(
                            "rounded-md border px-2.5 py-0.5 text-[10.5px] font-semibold",
                            m.stage === "In Transit"
                              ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
                              : m.stage === "Delivered"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                                : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
                          )}
                        >
                          ● {m.stage}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-zinc-400 pt-1 border-t border-slate-100 dark:border-white/[0.06]">
                        <div>
                          Route:{" "}
                          <span className="font-semibold text-slate-950 dark:text-zinc-100">
                            {m.route}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-slate-950 dark:text-zinc-100 font-bold tabular-nums">
                          Container: {m.containerSize} × {m.containersCount}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 pt-2 border-t border-slate-100 dark:border-white/[0.06] tabular-nums">
                        <span>
                          Vessel:{" "}
                          <strong className="text-slate-900 dark:text-zinc-100">{m.vessel}</strong>
                        </span>
                        <span>
                          ETD:{" "}
                          <strong className="text-slate-900 dark:text-zinc-100">{m.etd}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="border-t border-slate-200 dark:border-white/10 px-6 py-4 bg-white dark:bg-[#111318] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => onToggleArchive(forwarder.id)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            {forwarder.status === "Active" ? (
              <>
                <Archive className="size-3.5 text-amber-600 dark:text-amber-400" />
                <span>Archive Forwarder</span>
              </>
            ) : (
              <>
                <ArchiveRestore className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Activate Forwarder</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
