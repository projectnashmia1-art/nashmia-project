import { useState } from "react";
import { Archive, ArchiveRestore, Check, Copy, Edit2, Eye, MoreVertical, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BuyerAccountFull } from "@/lib/buyers-data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";

interface BuyersMobileCardsProps {
  buyers: BuyerAccountFull[];
  onSelectBuyer: (buyer: BuyerAccountFull) => void;
  onEditBuyer: (buyer: BuyerAccountFull) => void;
  onToggleArchive: (buyerId: string) => void;
}

function getAvatarInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getCountryFlag(countryCode: string): string {
  const flags: Record<string, string> = {
    GB: "🇬🇧",
    PK: "🇵🇰",
    ES: "🇪🇸",
    DE: "🇩🇪",
    IT: "🇮🇹",
    FR: "🇫🇷",
    SE: "🇸🇪",
    US: "🇺🇸",
    AE: "🇦🇪",
    CN: "🇨🇳",
  };
  return flags[countryCode] || "🌐";
}

export function BuyersMobileCards({
  buyers,
  onSelectBuyer,
  onEditBuyer,
  onToggleArchive,
}: BuyersMobileCardsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyEmail = (buyer: BuyerAccountFull, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!buyer.email) return;
    navigator.clipboard.writeText(buyer.email);
    setCopiedId(buyer.id);
    toast.success("Copied email", { description: buyer.email, duration: 1800 });
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
      {buyers.map((buyer) => {
        const initials = getAvatarInitials(buyer.name);
        const isInactive = buyer.status === "Inactive" || buyer.status === "Archived";
        const flag = getCountryFlag(buyer.countryCode);

        return (
          <div
            key={buyer.id}
            onClick={() => onSelectBuyer(buyer)}
            className={cn(
              "group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-5 transition-all active:scale-[0.99]",
              isInactive && "opacity-75",
            )}
          >
            <div>
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold text-white dark:text-zinc-100">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight truncate leading-snug">
                      {buyer.name}
                    </h3>
                    <p className="text-[12.5px] font-medium text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                      {buyer.company}
                    </p>
                  </div>
                </div>

                <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Actions for ${buyer.name}`}
                        className="grid size-8 place-items-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white"
                      >
                        <MoreVertical className="size-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-48 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
                    >
                      <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        {buyer.name}
                      </DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() => onSelectBuyer(buyer)}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        <Eye className="size-4 text-slate-950 dark:text-zinc-200" />
                        <span>View Details</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onEditBuyer(buyer)}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        <Edit2 className="size-4 text-slate-500 dark:text-zinc-400" />
                        <span>Edit Buyer</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link
                          to="/new-booking"
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                        >
                          <Plus className="size-4 text-slate-950 dark:text-zinc-200" />
                          <span>New Booking</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />
                      <DropdownMenuItem
                        onClick={() => onToggleArchive(buyer.id)}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        {buyer.status === "Active" ? (
                          <>
                            <Archive className="size-4 text-amber-600 dark:text-amber-400" />
                            <span>Archive Buyer</span>
                          </>
                        ) : (
                          <>
                            <ArchiveRestore className="size-4 text-emerald-600 dark:text-emerald-400" />
                            <span>Restore Buyer</span>
                          </>
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Unboxed Metadata */}
              <div className="mt-3 flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-zinc-400 min-w-0">
                <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200 tabular-nums shrink-0">
                  {buyer.code}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                  ·
                </span>
                <span className="shrink-0">
                  {flag} {buyer.country}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                  ·
                </span>
                <span className="truncate">{buyer.preferredPort || buyer.city || "Direct"}</span>
              </div>

              {/* Details */}
              <div className="mt-3.5 space-y-2 border-t border-slate-100 dark:border-white/[0.06] pt-3 text-[12.5px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400 dark:text-zinc-500 shrink-0">Contact</span>
                  <span className="font-medium text-slate-900 dark:text-zinc-200 truncate text-right">
                    {buyer.contactPerson || "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400 dark:text-zinc-500 shrink-0">Email</span>
                  {buyer.email ? (
                    <button
                      type="button"
                      onClick={(e) => handleCopyEmail(buyer, e)}
                      className="inline-flex items-center gap-1.5 min-w-0 font-medium text-slate-700 dark:text-zinc-300"
                    >
                      <span className="truncate">{buyer.email}</span>
                      {copiedId === buyer.id ? (
                        <Check className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Copy className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                      )}
                    </button>
                  ) : (
                    <span className="text-slate-400 dark:text-zinc-500">—</span>
                  )}
                </div>
              </div>

              {/* 3 Real Metric Columns */}
              <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-white/[0.06] pt-3">
                <div>
                  <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                    Active
                  </p>
                  <p className="text-[14px] font-bold text-slate-950 dark:text-zinc-100 leading-tight mt-0.5 tabular-nums">
                    {buyer.activeMovements}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                    Shipments
                  </p>
                  <p className="text-[14px] font-bold text-slate-950 dark:text-zinc-100 leading-tight mt-0.5 tabular-nums">
                    {buyer.totalMovements}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                    Status
                  </p>
                  <p
                    className={cn(
                      "text-[12.5px] font-semibold leading-tight mt-0.5",
                      buyer.status === "Active"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-slate-400 dark:text-zinc-500",
                    )}
                  >
                    {buyer.status}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 dark:border-white/[0.06] pt-3">
              <button
                type="button"
                onClick={() => onSelectBuyer(buyer)}
                className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-900 dark:text-zinc-100 font-semibold text-xs px-3 text-center"
              >
                View Profile
              </button>
              <Link
                to="/new-booking"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 dark:bg-white px-3.5 text-xs font-semibold text-white dark:text-slate-950 shrink-0"
              >
                <Plus className="size-3.5" />
                <span>Book</span>
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
