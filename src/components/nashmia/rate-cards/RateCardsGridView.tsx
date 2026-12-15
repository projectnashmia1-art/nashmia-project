import React from "react";
import {
  Building2,
  MapPin,
  DollarSign,
  Edit2,
  Trash2,
  Plus,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { FullRateCardRecord } from "@/types/rate-card.types";

interface RateCardsGridViewProps {
  rateCards: FullRateCardRecord[];
  onViewDetails: (card: FullRateCardRecord) => void;
  onEdit: (card: FullRateCardRecord) => void;
  onDelete: (id: string, name: string) => void;
  onAddRateCard: () => void;
}

export function RateCardsGridView({
  rateCards,
  onViewDetails,
  onEdit,
  onDelete,
  onAddRateCard,
}: RateCardsGridViewProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {/* Quick Add Card */}
      <button
        type="button"
        onClick={onAddRateCard}
        className="group relative flex min-h-[260px] w-full flex-col justify-between overflow-hidden rounded-[28px] border border-dashed border-[#6A80A9]/30 dark:border-white/15 bg-white/70 dark:bg-[#111318] p-6 text-left shadow-xs backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#6A80A9] dark:hover:border-white/30 hover:bg-white dark:hover:bg-[#161922] hover:shadow-[0_20px_45px_rgba(106,128,169,0.12)] cursor-pointer"
      >
        <div>
          <div className="flex size-12 items-center justify-center rounded-2xl bg-[#E8F1F3] dark:bg-[#161922] text-[#6A80A9] dark:text-[#9CB0D4] shadow-2xs group-hover:scale-105 transition-transform">
            <Plus className="size-6 stroke-[2.5]" />
          </div>
          <h3 className="mt-4 text-[18px] font-bold text-slate-900 dark:text-zinc-100 group-hover:text-[#6A80A9] dark:group-hover:text-[#9CB0D4] transition-colors">
            + Add Rate Card
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
            Register forwarder pricing for a pickup location or loading point.
          </p>
        </div>

        <div className="mt-4 rounded-xl bg-black dark:bg-white py-2.5 px-4 text-center text-xs font-bold text-white dark:text-slate-950 shadow-xs group-hover:bg-slate-800 dark:group-hover:bg-zinc-200 transition-colors">
          Create Rate Entry
        </div>
      </button>

      {/* Rate Card Items */}
      {rateCards.map((card) => {
        const forwarderName =
          card.forwarders?.company_name ||
          card.forwarders?.contact_person ||
          "Unassigned Forwarder";
        const forwarderCode = card.forwarders?.code;
        const forwarderBadge = card.forwarders?.badge || "Booking Agent";
        const pickupLocation = card.load_point || card.origin || "Pickup Point";
        const rateVal = card.base_rate || card.rate || 0;
        const currency = card.currency || "USD";

        return (
          <div
            key={card.id}
            onClick={() => onViewDetails(card)}
            className="group relative flex min-h-[260px] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border border-white/90 dark:border-white/10 bg-gradient-to-b from-white via-[#F8FAFC] to-[#EDF2F7] dark:from-[#161922] dark:via-[#111318] dark:to-[#0D1017] p-6 shadow-[0_12px_36px_rgba(15,23,42,0.04)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(106,128,169,0.15)] dark:hover:border-white/20"
          >
            {/* Top: Pickup Point & Actions */}
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="grid size-10 shrink-0 place-items-center rounded-2xl border border-[#6A80A9]/20 dark:border-[#6A80A9]/30 bg-[#E8F1F3] dark:bg-[#161922] text-[#6A80A9] dark:text-[#9CB0D4] shadow-2xs">
                    <MapPin className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
                      Pickup Point
                    </span>
                    <h3 className="text-[16px] font-bold text-slate-900 dark:text-zinc-100 truncate group-hover:text-[#6A80A9] dark:group-hover:text-[#9CB0D4] transition-colors">
                      {pickupLocation}
                    </h3>
                  </div>
                </div>

                {/* Edit & Delete */}
                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onEdit(card)}
                    className="grid size-7.5 place-items-center rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-black dark:hover:text-white transition-colors"
                    title="Edit rate"
                  >
                    <Edit2 className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(card.id, `${pickupLocation} - ${forwarderName}`)}
                    className="grid size-7.5 place-items-center rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:border-rose-200 dark:hover:border-rose-500/30 transition-colors"
                    title="Delete rate"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>

              {/* Forwarder Badge */}
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#161922] p-3 shadow-2xs">
                <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-slate-100 dark:bg-[#111318] text-[#6A80A9] dark:text-[#9CB0D4]">
                  <Building2 className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Forwarder Partner
                  </p>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-zinc-100 truncate">
                    {forwarderName}
                  </p>
                </div>
                {forwarderCode && (
                  <span className="rounded-md bg-slate-100 dark:bg-[#111318] px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:text-zinc-300 shrink-0">
                    {forwarderCode}
                  </span>
                )}
              </div>
            </div>

            {/* Bottom: Big Freight Rate */}
            <div className="mt-4 flex items-end justify-between border-t border-slate-200/60 dark:border-white/[0.06] pt-3">
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
                  Freight Rate
                </span>
                <span className="font-mono text-[22px] font-extrabold text-slate-900 dark:text-zinc-100 leading-tight">
                  {currency === "USD"
                    ? "$"
                    : currency === "GBP"
                      ? "£"
                      : currency === "EUR"
                        ? "€"
                        : `${currency} `}
                  {rateVal.toLocaleString()}
                </span>
              </div>

              <span className="rounded-full bg-[#E8F1F3] dark:bg-[#161922] px-2.5 py-1 text-[11px] font-bold text-[#6A80A9] dark:text-[#9CB0D4] border border-[#6A80A9]/20 dark:border-[#6A80A9]/30">
                {currency} / Container
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
