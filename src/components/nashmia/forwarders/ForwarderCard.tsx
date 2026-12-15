import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  DollarSign,
  Edit2,
  ExternalLink,
  MoreHorizontal,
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

interface ForwarderCardProps {
  forwarder: ForwarderAccount;
  index?: number;
  onSelectForwarder: (forwarder: ForwarderAccount) => void;
  onEditForwarder: (forwarder: ForwarderAccount) => void;
  onToggleArchive: (forwarderId: string) => void;
  onSendTestEmail: (forwarder: ForwarderAccount) => void;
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

export function ForwarderCard({
  forwarder,
  index = 0,
  onSelectForwarder,
  onEditForwarder,
  onToggleArchive,
  onSendTestEmail,
}: ForwarderCardProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const initials = getAvatarInitials(forwarder.name);
  const flag = getCountryFlag(forwarder.countryCode);
  const isInactive = forwarder.status === "Inactive" || forwarder.status === "Archived";

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!forwarder.email) return;
    navigator.clipboard.writeText(forwarder.email);
    setCopiedEmail(true);
    toast.success("Copied email", { description: forwarder.email, duration: 1800 });
    setTimeout(() => setCopiedEmail(false), 1800);
  };

  const handleManageRateCards = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectForwarder(forwarder);
    toast.info("Rate Cards Overview", {
      description: `Viewing ${forwarder.rateCards.length} agreed monthly rate cards for ${forwarder.name}.`,
    });
  };

  const carriersSummary =
    forwarder.shippingLines.length > 0
      ? `${forwarder.shippingLines.slice(0, 2).join(", ")}${
          forwarder.shippingLines.length > 2 ? ` +${forwarder.shippingLines.length - 2}` : ""
        }`
      : "—";

  return (
    <div
      onClick={() => onSelectForwarder(forwarder)}
      style={{
        animationDelay: `${index * 25}ms`,
      }}
      className={cn(
        "group relative flex h-full w-full cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-5 transition-all duration-150 hover:border-slate-300 dark:hover:border-white/20 hover:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)]",
        isInactive && "opacity-75",
      )}
    >
      <div>
        {/* Header: Monogram + Identity + Actions */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold tracking-tight text-white dark:text-zinc-100">
              {initials}
            </div>
            <div className="min-w-0">
              <h3 className="text-[15.5px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight truncate leading-snug">
                {forwarder.name}
              </h3>
              <p className="text-[12.5px] font-medium text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                {forwarder.badge} · {forwarder.contactPerson}
              </p>
            </div>
          </div>

          <div onClick={(e) => e.stopPropagation()} className="shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Actions for ${forwarder.name}`}
                  className="grid size-8 place-items-center rounded-lg text-slate-400 dark:text-zinc-500 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors focus:outline-none cursor-pointer"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
              >
                <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  {forwarder.name}
                </DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => onSelectForwarder(forwarder)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                >
                  <ExternalLink className="size-3.5 text-slate-400 dark:text-zinc-500" />
                  <span>View Details</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onEditForwarder(forwarder)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                >
                  <Edit2 className="size-3.5 text-slate-400 dark:text-zinc-500" />
                  <span>Edit Forwarder</span>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/new-booking"
                    search={{ bookingAgentId: forwarder.id }}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-slate-950 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                  >
                    <Plus className="size-3.5 text-slate-950 dark:text-zinc-100" />
                    <span>Create Booking</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onSendTestEmail(forwarder)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                >
                  <Send className="size-3.5 text-slate-400 dark:text-zinc-500" />
                  <span>Send Test Email</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleManageRateCards}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                >
                  <DollarSign className="size-3.5 text-slate-400 dark:text-zinc-500" />
                  <span>Manage Rate Cards</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />
                <DropdownMenuItem
                  onClick={() => onToggleArchive(forwarder.id)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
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
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Unboxed Metadata Line */}
        <div className="mt-3 flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-zinc-400 min-w-0">
          <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200 tabular-nums shrink-0">
            {forwarder.code}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
            ·
          </span>
          <span className="shrink-0">
            {flag} {forwarder.country}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
            ·
          </span>
          <span
            className={cn(
              "font-medium truncate",
              forwarder.status === "Active"
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-slate-400 dark:text-zinc-500",
            )}
          >
            {forwarder.status}
          </span>
        </div>

        {/* Clean Key-Value Details */}
        <div className="mt-4 space-y-2 border-t border-slate-100 dark:border-white/[0.06] pt-3.5 text-[12.5px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400 dark:text-zinc-500 shrink-0">Carriers</span>
            <span className="font-medium text-slate-900 dark:text-zinc-200 truncate text-right">
              {carriersSummary}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400 dark:text-zinc-500 shrink-0">Email</span>
            {forwarder.email ? (
              <button
                type="button"
                onClick={handleCopyEmail}
                title="Copy email"
                className="group/copy inline-flex items-center gap-1.5 min-w-0 font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                <span className="truncate">{forwarder.email}</span>
                {copiedEmail ? (
                  <Check className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Copy className="size-3 text-slate-300 dark:text-zinc-600 group-hover/copy:text-slate-700 dark:group-hover/copy:text-zinc-200 shrink-0 transition-colors" />
                )}
              </button>
            ) : (
              <span className="text-slate-400 dark:text-zinc-500">—</span>
            )}
          </div>
        </div>

        {/* 3 Real Operational Metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-white/[0.06] pt-3.5">
          <div>
            <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">Active</p>
            <p className="text-[15px] font-bold text-slate-950 dark:text-zinc-100 leading-tight mt-0.5 tabular-nums">
              {forwarder.activeBookings}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">Rate Cards</p>
            <p className="text-[15px] font-bold text-slate-950 dark:text-zinc-100 leading-tight mt-0.5 tabular-nums">
              {forwarder.rateCards.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">Lines</p>
            <p className="text-[15px] font-bold text-slate-950 dark:text-zinc-100 leading-tight mt-0.5 tabular-nums">
              {forwarder.shippingLines.length}
            </p>
          </div>
        </div>
      </div>

      {/* Minimal Action Footer */}
      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 dark:border-white/[0.06] pt-3.5">
        <button
          type="button"
          onClick={() => onSelectForwarder(forwarder)}
          className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:border-slate-300 dark:hover:border-white/20 text-slate-900 dark:text-zinc-200 font-semibold text-xs px-3 transition-colors text-center cursor-pointer whitespace-nowrap"
        >
          Profile &amp; Rates
        </button>

        <Link
          to="/new-booking"
          search={{ bookingAgentId: forwarder.id }}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 px-3.5 text-xs font-semibold text-white transition-colors shrink-0 whitespace-nowrap"
        >
          <Plus className="size-3.5" />
          <span>Book</span>
        </Link>
      </div>
    </div>
  );
}
