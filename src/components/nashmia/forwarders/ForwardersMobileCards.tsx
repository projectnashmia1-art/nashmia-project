import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  Edit2,
  ExternalLink,
  MoreVertical,
  Plus,
  Send,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ForwarderAccount } from "@/lib/forwarders-data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";

interface ForwardersMobileCardsProps {
  forwarders: ForwarderAccount[];
  onSelectForwarder: (forwarder: ForwarderAccount) => void;
  onEditForwarder: (forwarder: ForwarderAccount) => void;
  onToggleArchive?: (forwarderId: string) => void;
  onSendTestEmail?: (forwarder: ForwarderAccount) => void;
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
    NL: "🇳🇱",
    US: "🇺🇸",
    AE: "🇦🇪",
    CN: "🇨🇳",
    SG: "🇸🇬",
  };
  return flags[countryCode] || "🌐";
}

export function ForwardersMobileCards({
  forwarders,
  onSelectForwarder,
  onEditForwarder,
  onToggleArchive,
  onSendTestEmail,
}: ForwardersMobileCardsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyEmail = (fwd: ForwarderAccount, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!fwd.email) return;
    navigator.clipboard.writeText(fwd.email);
    setCopiedId(fwd.id);
    toast.success("Copied email", { description: fwd.email, duration: 1800 });
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
      {forwarders.map((fwd) => {
        const initials = getAvatarInitials(fwd.name);
        const isInactive = fwd.status === "Inactive" || fwd.status === "Archived";
        const flag = getCountryFlag(fwd.countryCode);
        const carriersSummary =
          fwd.shippingLines.length > 0
            ? `${fwd.shippingLines.slice(0, 2).join(", ")}${
                fwd.shippingLines.length > 2 ? ` +${fwd.shippingLines.length - 2}` : ""
              }`
            : "—";

        return (
          <div
            key={fwd.id}
            onClick={() => onSelectForwarder(fwd)}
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
                      {fwd.name}
                    </h3>
                    <p className="text-[12.5px] font-medium text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                      {fwd.badge} · {fwd.contactPerson}
                    </p>
                  </div>
                </div>

                <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Actions for ${fwd.name}`}
                        className="grid size-8 place-items-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100"
                      >
                        <MoreVertical className="size-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-48 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
                    >
                      <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        {fwd.name}
                      </DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() => onSelectForwarder(fwd)}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        <ExternalLink className="size-4 text-slate-950 dark:text-zinc-100" />
                        <span>View Details</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onEditForwarder(fwd)}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        <Edit2 className="size-4 text-slate-500 dark:text-zinc-400" />
                        <span>Edit Forwarder</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link
                          to="/new-booking"
                          search={{ bookingAgentId: fwd.id }}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                        >
                          <Plus className="size-4 text-slate-950 dark:text-zinc-100" />
                          <span>New Booking</span>
                        </Link>
                      </DropdownMenuItem>
                      {onSendTestEmail && (
                        <DropdownMenuItem
                          onClick={() => onSendTestEmail(fwd)}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                        >
                          <Send className="size-4 text-slate-500 dark:text-zinc-400" />
                          <span>Send Test Email</span>
                        </DropdownMenuItem>
                      )}
                      {onToggleArchive && (
                        <>
                          <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />
                          <DropdownMenuItem
                            onClick={() => onToggleArchive(fwd.id)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            {fwd.status === "Active" ? (
                              <>
                                <Archive className="size-4 text-amber-600 dark:text-amber-400" />
                                <span>Archive Forwarder</span>
                              </>
                            ) : (
                              <>
                                <ArchiveRestore className="size-4 text-emerald-600 dark:text-emerald-400" />
                                <span>Restore Forwarder</span>
                              </>
                            )}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Unboxed Metadata */}
              <div className="mt-3 flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-zinc-400 min-w-0">
                <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200 tabular-nums shrink-0">
                  {fwd.code}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                  ·
                </span>
                <span className="shrink-0">
                  {flag} {fwd.country}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                  ·
                </span>
                <span
                  className={cn(
                    "font-medium truncate",
                    fwd.status === "Active"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-slate-400 dark:text-zinc-500",
                  )}
                >
                  {fwd.status}
                </span>
              </div>

              {/* Details */}
              <div className="mt-3.5 space-y-2 border-t border-slate-100 dark:border-white/[0.06] pt-3 text-[12.5px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400 dark:text-zinc-500 shrink-0">Carriers</span>
                  <span className="font-medium text-slate-900 dark:text-zinc-100 truncate text-right">
                    {carriersSummary}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400 dark:text-zinc-500 shrink-0">Email</span>
                  {fwd.email ? (
                    <button
                      type="button"
                      onClick={(e) => handleCopyEmail(fwd, e)}
                      className="inline-flex items-center gap-1.5 min-w-0 font-medium text-slate-700 dark:text-zinc-300"
                    >
                      <span className="truncate">{fwd.email}</span>
                      {copiedId === fwd.id ? (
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
                    {fwd.activeBookings}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                    Rate Cards
                  </p>
                  <p className="text-[14px] font-bold text-slate-950 dark:text-zinc-100 leading-tight mt-0.5 tabular-nums">
                    {fwd.rateCards.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">Lines</p>
                  <p className="text-[14px] font-bold text-slate-950 dark:text-zinc-100 leading-tight mt-0.5 tabular-nums">
                    {fwd.shippingLines.length}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 dark:border-white/[0.06] pt-3">
              <button
                type="button"
                onClick={() => onSelectForwarder(fwd)}
                className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-white/[0.06] font-semibold text-xs px-3 text-center transition-colors"
              >
                Profile &amp; Rates
              </button>
              <Link
                to="/new-booking"
                search={{ bookingAgentId: fwd.id }}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 dark:bg-white px-3.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 shrink-0 transition-colors"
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
