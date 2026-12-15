import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Building2,
  MapPin,
  DollarSign,
  Edit2,
  Trash2,
  Plus,
  ArrowRight,
  Receipt,
  Share2,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import type { FullRateCardRecord } from "@/types/rate-card.types";
import { useVerticalSwipeGesture } from "@/hooks/use-vertical-swipe-gesture";

interface RateCardDetailDrawerProps {
  card: FullRateCardRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (card: FullRateCardRecord) => void;
  onDelete: (id: string, name: string) => void;
}

export function RateCardDetailDrawer({
  card,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: RateCardDetailDrawerProps) {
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

  const { setElementRef, setHandleRef } = useVerticalSwipeGesture<HTMLDivElement>({
    onDismiss: onClose,
    enabled: isMobile && isOpen && Boolean(card),
    onDragProgress: handleDragProgress,
  });

  if (!isOpen || !card) return null;

  const forwarderName =
    card.forwarders?.company_name || card.forwarders?.contact_person || "Unassigned Forwarder";
  const forwarderCode = card.forwarders?.code;
  const forwarderBadge = card.forwarders?.badge || "Booking Agent";
  const pickupLocation = card.load_point || card.origin || "Pickup Point";
  const rateVal = card.base_rate || card.rate || 0;
  const currency = card.currency || "USD";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-slate-900/55 dark:bg-black/75 animate-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={setElementRef}
        onClick={(e) => e.stopPropagation()}
        className="glass-card-strong relative z-10 flex max-h-[92dvh] sm:max-h-[92vh] w-full max-w-lg flex-col rounded-t-[28px] rounded-b-none sm:rounded-[28px] border-t sm:border border-white/90 dark:border-white/10 bg-white dark:bg-[#111318] p-0 shadow-2xl animate-sheet-mobile sm:animate-modal-card overflow-hidden overscroll-y-contain outline-none"
      >
        {/* Mobile Tactile Drag Handle */}
        <div
          ref={setHandleRef}
          data-swipe-handle="true"
          className="group mx-auto pt-2 pb-1 flex h-8 w-full cursor-grab touch-none items-center justify-center sm:hidden active:cursor-grabbing select-none shrink-0 bg-gradient-to-r from-slate-50/90 via-white to-[#E8F1F3]/40 dark:from-[#161922] dark:via-[#111318] dark:to-[#161922]"
          aria-label="Drag down to dismiss"
        >
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-white/25 transition-[width,background-color] duration-150 group-hover:bg-slate-400 group-active:w-14" />
        </div>

        {/* Header */}
        <div
          data-sheet-header="true"
          className="relative border-b border-slate-100/90 dark:border-white/[0.06] bg-gradient-to-r from-slate-50/90 via-white to-[#E8F1F3]/40 dark:from-[#161922] dark:via-[#111318] dark:to-[#161922]/80 p-5 pt-2 sm:p-6 pb-4 shrink-0"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[#6A80A9]/25 dark:border-[#6A80A9]/30 bg-white dark:bg-[#161922] text-[#6A80A9] dark:text-[#9CB0D4] shadow-sm">
                <Receipt className="size-6" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#6A80A9]/10 dark:bg-[#6A80A9]/20 px-2.5 py-0.5 text-[10.5px] font-bold text-[#6A80A9] dark:text-[#9CB0D4]">
                  RATE CARD DETAILS
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 mt-0.5">
                  {pickupLocation}
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                  {forwarderName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-full text-slate-400 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-800 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Content Body: 3 Core Highlights */}
        <div className="flex-1 overflow-y-auto overscroll-y-contain p-6 space-y-5 scrollbar-thin dark:bg-[#0D1017]">
          {/* Rate Banner */}
          <div className="rounded-2xl border border-[#6A80A9]/20 dark:border-[#6A80A9]/30 bg-[#E8F1F3]/40 dark:bg-[#161922] p-5 text-center shadow-2xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
              Agreed Freight Rate
            </span>
            <div className="mt-1 flex items-baseline justify-center gap-1.5">
              <span className="font-mono text-[34px] font-extrabold text-slate-900 dark:text-zinc-100">
                {currency === "USD"
                  ? "$"
                  : currency === "GBP"
                    ? "£"
                    : currency === "EUR"
                      ? "€"
                      : `${currency} `}
                {rateVal.toLocaleString()}
              </span>
              <span className="font-mono text-sm font-bold text-[#6A80A9] dark:text-[#9CB0D4]">
                {currency} / Container
              </span>
            </div>
          </div>

          {/* 1. Pickup Point Info */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#111318] p-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-[#6A80A9] dark:text-[#9CB0D4]" />
              <span className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                Pickup Point / Loading Point
              </span>
            </div>
            <p className="text-base font-bold text-slate-900 dark:text-zinc-100 pl-6">
              {pickupLocation}
            </p>
          </div>

          {/* 2. Forwarder Info */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#111318] p-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-[#6A80A9] dark:text-[#9CB0D4]" />
              <span className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                Freight Forwarder
              </span>
            </div>
            <div className="pl-6">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-slate-900 dark:text-zinc-100">
                  {forwarderName}
                </span>
                {forwarderCode && (
                  <span className="rounded bg-slate-200 dark:bg-[#161922] dark:border dark:border-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:text-zinc-300">
                    {forwarderCode}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{forwarderBadge}</p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-100 dark:border-white/[0.06] px-6 py-4 bg-slate-50/80 dark:bg-[#111318] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              onDelete(card.id, `${pickupLocation} - ${forwarderName}`);
              onClose();
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            <span>Delete Rate</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onEdit(card);
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] px-4 py-2 text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shadow-2xs cursor-pointer"
            >
              <Edit2 className="size-3.5" />
              <span>Edit</span>
            </button>

            <Link
              to="/new-booking"
              search={{ bookingAgentId: card.forwarder_id }}
              onClick={onClose}
              className="flex items-center gap-1.5 rounded-xl bg-black dark:bg-white px-4 py-2 text-xs font-bold text-white dark:text-slate-950 shadow-md hover:bg-slate-800 dark:hover:bg-zinc-200 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Use In Booking</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
