import {
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Container,
  Copy,
  HelpCircle,
  Lock,
  Receipt,
  Route,
  Ship,
  User,
  Warehouse,
} from "lucide-react";
import { useState } from "react";
import type {
  BuyerAccount,
  SupplierVendor,
  Port,
  ShippingLine,
  BookingAgent,
  RateCard,
  ContainerSize,
  FreightRateMode,
} from "@/lib/booking-data";
import { cn } from "@/lib/utils";

interface BookingSummaryCardProps {
  reference: string;
  buyer: BuyerAccount | null;
  supplier: SupplierVendor | null;
  pol: Port | null;
  pod: Port | null;
  shippingLine: ShippingLine | null;
  bookingAgent: BookingAgent | null;
  selectedBookingAgents?: BookingAgent[];
  containerSize: ContainerSize;
  quantity: number;
  loadingDate: string;
  matchedRate: RateCard | null;
  rateMode?: FreightRateMode;
  customRate?: number | null;
  currency?: string;
  onSubmit: () => void;
  onSaveDraft: () => void;
  isSubmitting?: boolean;
}

export function BookingSummaryCard({
  reference,
  buyer,
  supplier,
  pol,
  pod,
  shippingLine,
  bookingAgent,
  selectedBookingAgents,
  containerSize,
  quantity,
  loadingDate,
  matchedRate,
  rateMode = "AGREED_RATE",
  customRate = null,
  currency = "USD",
  onSubmit,
  onSaveDraft,
  isSubmitting = false,
}: BookingSummaryCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyRef = () => {
    navigator.clipboard.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const effectiveRate =
    customRate !== null && customRate !== undefined
      ? customRate
      : matchedRate
        ? matchedRate.ratePerContainer
        : null;

  const totalFreight = effectiveRate !== null ? effectiveRate * quantity : null;

  // Format loading date or range nicely (e.g. "10–20 Aug 2026" or "18 Aug 2026")
  const formattedDate = (() => {
    if (!loadingDate) return "18 Aug 2026";
    if (loadingDate.includes(" to ") || loadingDate.includes(" - ")) {
      const [start, end] = loadingDate.includes(" to ")
        ? loadingDate.split(" to ")
        : loadingDate.split(" - ");
      const d1 = new Date(start?.trim());
      const d2 = new Date(end?.trim());
      if (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) {
        if (d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear()) {
          return `${d1.getDate()}–${d2.getDate()} ${d1.toLocaleString("en-GB", { month: "short" })} ${d1.getFullYear()}`;
        }
        return `${d1.getDate()} ${d1.toLocaleString("en-GB", { month: "short" })} – ${d2.getDate()} ${d2.toLocaleString("en-GB", { month: "short" })} ${d2.getFullYear()}`;
      }
      return loadingDate;
    }
    const d = new Date(loadingDate);
    return isNaN(d.getTime())
      ? loadingDate
      : d.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  })();

  return (
    <aside className="sticky top-6 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-2xs transition-all duration-200">
      {/* Header */}
      <div className="border-b border-slate-100 dark:border-white/[0.06] pb-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold tracking-tight text-slate-950 dark:text-zinc-100">
            Booking Summary
          </h3>
          <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
            Live Preview
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
          Review before creating the movement.
        </p>
      </div>

      {/* GENERATED MOVEMENT REFERENCE */}
      <div className="mt-4 rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <Lock className="size-3 text-slate-400 dark:text-zinc-500" />
            <span>Movement Reference</span>
          </div>
          <button
            type="button"
            onClick={handleCopyRef}
            className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white cursor-pointer transition-colors"
          >
            {copied ? (
              <>
                <Check className="size-3 text-slate-950 dark:text-emerald-400" />
                <span className="text-slate-950 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span
            suppressHydrationWarning
            className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-950 dark:text-zinc-100 font-mono tabular-nums"
          >
            {reference}
          </span>
          <span className="text-[10px] font-medium text-slate-400 dark:text-zinc-500 shrink-0">
            Auto-generated
          </span>
        </div>
      </div>

      {/* SUMMARY ATTRIBUTES LIST */}
      <div className="mt-5 space-y-2.5 text-xs">
        {/* Buyer */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <User className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Buyer
          </span>
          <span className="font-semibold text-slate-950 dark:text-zinc-100">
            {buyer ? buyer.name : "—"}
          </span>
        </div>

        {/* Supplier */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <Warehouse className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Supplier
          </span>
          <span className="font-semibold text-slate-950 dark:text-zinc-100">
            {supplier ? supplier.name : "—"}
          </span>
        </div>

        {/* Load Point */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <Container className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Load Point
          </span>
          <span className="font-semibold text-slate-950 dark:text-zinc-100 text-right truncate max-w-[160px]">
            {supplier ? supplier.loadPoint : "—"}
          </span>
        </div>

        {/* Route */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <Route className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Route
          </span>
          <span className="font-semibold text-slate-950 dark:text-zinc-100">
            {pol && pod ? `${pol.name} → ${pod.name}` : pol ? `${pol.code} → —` : "—"}
          </span>
        </div>

        {/* Shipping Line */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <Ship className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Shipping Line
          </span>
          <span className="font-semibold text-slate-950 dark:text-zinc-100">
            {shippingLine ? shippingLine.name : "—"}
          </span>
        </div>

        {/* Forwarder */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <Receipt className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Forwarder{selectedBookingAgents && selectedBookingAgents.length > 1 ? "s" : ""}
          </span>
          <span
            className="font-semibold text-slate-950 dark:text-zinc-100 text-right max-w-[180px] truncate"
            title={
              selectedBookingAgents && selectedBookingAgents.length > 1
                ? selectedBookingAgents.map((a) => a.name).join(", ")
                : bookingAgent?.name || ""
            }
          >
            {selectedBookingAgents && selectedBookingAgents.length > 1
              ? `${selectedBookingAgents.length} Forwarders (${selectedBookingAgents.map((a) => a.name).join(", ")})`
              : bookingAgent
                ? bookingAgent.name
                : "—"}
          </span>
        </div>

        {/* Container */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <Container className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Equipment
          </span>
          <span className="font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
            {containerSize} × {quantity}
          </span>
        </div>

        {/* Loading Date */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            <Calendar className="size-3.5 text-slate-400 dark:text-zinc-500" />
            Loading Date
          </span>
          <span className="font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
            {formattedDate}
          </span>
        </div>

        {/* Rate Mode Indicator */}
        <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
            {rateMode === "ASKING_RATE" ? (
              <HelpCircle className="size-3.5 text-slate-600 dark:text-zinc-400" />
            ) : (
              <Receipt className="size-3.5 text-slate-950 dark:text-zinc-200" />
            )}
            Freight Mode
          </span>
          <span
            className={cn(
              "font-semibold rounded-md border px-2 py-0.5 text-[11px]",
              rateMode === "ASKING_RATE"
                ? "border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-300"
                : "border-slate-950 dark:border-white bg-slate-950 dark:bg-white text-white dark:text-slate-950",
            )}
          >
            {rateMode === "ASKING_RATE" ? "Asking Rate" : "Agreed Rate"}
          </span>
        </div>
      </div>

      {/* RATE SUMMARY SECTION */}
      {rateMode === "ASKING_RATE" ? (
        <div className="mt-5 rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Rate Inquiry Status
            </span>
            <span className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-zinc-300">
              Asking Rate
            </span>
          </div>

          <div className="mt-2">
            <span className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-zinc-100 sm:text-2xl">
              Quotation Requested
            </span>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
              The freight forwarder will be asked to provide the freight rate.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-slate-950 dark:border-white/15 bg-[#0B0D11] dark:bg-[#181C26] p-4 text-white">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-300 dark:text-zinc-400">
              Agreed Total Freight
            </span>
            <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white">
              {customRate ? "Custom agreed rate" : "Monthly rate card"}
            </span>
          </div>

          <div className="mt-2 flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl">
                {totalFreight !== null ? `$${totalFreight.toLocaleString()}` : "Rate Pending"}
              </span>
              {effectiveRate !== null && (
                <p className="mt-0.5 text-[11px] text-slate-300 dark:text-zinc-400 tabular-nums">
                  ${effectiveRate.toLocaleString()} {currency} × {quantity} container
                  {quantity > 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ACTION CTAs */}
      <div className="mt-6 space-y-2.5">
        {/* CREATE BOOKING PRIMARY BUTTON */}
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="group relative flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 dark:bg-white font-semibold text-sm text-white dark:text-slate-950 shadow-[0_2px_10px_rgba(15,23,42,0.18)] transition-all duration-200 hover:bg-slate-800 dark:hover:bg-zinc-200 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
        >
          <span>Create Booking</span>
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </button>

        {/* SAVE AS DRAFT SECONDARY BUTTON */}
        <button
          type="button"
          onClick={onSaveDraft}
          disabled={isSubmitting}
          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-xs font-semibold text-slate-700 dark:text-zinc-300 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white cursor-pointer"
        >
          <Bookmark className="size-3.5 text-slate-500 dark:text-zinc-400" />
          <span>Save as Draft</span>
        </button>
      </div>

      {/* Security note */}
      <p className="mt-3 text-center text-[10.5px] text-slate-400 dark:text-zinc-500">
        Creates a formal electronic booking request in the Nashmia Movement Registry.
      </p>
    </aside>
  );
}
