import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Building2,
  Check,
  Container,
  Copy,
  Edit2,
  Eye,
  Globe,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
} from "lucide-react";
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

interface BuyersListViewProps {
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

export function BuyersListView({
  buyers,
  onSelectBuyer,
  onEditBuyer,
  onToggleArchive,
}: BuyersListViewProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedField(`${label}-${text}`);
    toast.success(`Copied ${label}`, { description: text, duration: 2000 });
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-2xs">
      {/* Mobile Cards (Visible below md) */}
      <div className="md:hidden divide-y divide-slate-100 dark:divide-white/[0.06]">
        {buyers.map((buyer) => {
          const initials = getAvatarInitials(buyer.name);
          const flag = getCountryFlag(buyer.countryCode);
          return (
            <div
              key={buyer.id}
              onClick={() => onSelectBuyer(buyer)}
              className="p-4 space-y-3 bg-white dark:bg-[#111318] hover:bg-slate-50/70 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 font-bold text-white dark:text-zinc-100 text-xs">
                    {initials}
                    <span
                      className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] text-[10px]"
                      title={buyer.country}
                    >
                      {flag}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-bold text-slate-950 dark:text-zinc-100 truncate">
                        {buyer.name}
                      </span>
                      <span className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-zinc-300 tabular-nums">
                        {buyer.code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                      {buyer.company}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold shrink-0",
                    buyer.status === "Active"
                      ? "bg-white dark:bg-[#161922] text-slate-950 dark:text-zinc-100 border-slate-200 dark:border-white/10"
                      : "bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 border-slate-200 dark:border-white/10",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      buyer.status === "Active"
                        ? "bg-emerald-500"
                        : "bg-slate-400 dark:bg-zinc-500",
                    )}
                  />
                  {buyer.status}
                </span>
              </div>

              {/* Quick details chips */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-zinc-300 pt-1">
                <div className="flex items-center gap-1.5 truncate">
                  <Globe className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                  <span className="truncate">{buyer.defaultPort || buyer.country}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate tabular-nums">
                  <Container className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                  <span>{buyer.activeShipmentsCount} active units</span>
                </div>
              </div>

              {/* Contact actions & Quick links */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06] gap-2">
                <div className="flex items-center gap-2">
                  {buyer.email && (
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(buyer.email, "Email", e)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-1 rounded-md"
                    >
                      <Mail className="size-3 text-slate-400 dark:text-zinc-500" />
                      <span className="max-w-[120px] truncate">{buyer.email}</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditBuyer(buyer);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white"
                    title="Edit Buyer"
                  >
                    <Edit2 className="size-3.5" />
                  </button>
                  <ArrowRight className="size-4 text-slate-400 dark:text-zinc-500" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table (Visible md and up) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <th className="py-3.5 pl-6 pr-4">Buyer Account</th>
              <th className="px-4 py-3.5">Company Entity</th>
              <th className="px-4 py-3.5">Country & Port</th>
              <th className="px-4 py-3.5">Primary Contact</th>
              <th className="px-4 py-3.5">Email</th>
              <th className="px-4 py-3.5">Phone / WhatsApp</th>
              <th className="px-4 py-3.5 text-center">Active Units</th>
              <th className="px-4 py-3.5 text-center">Status</th>
              <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {buyers.map((buyer) => {
              const initials = getAvatarInitials(buyer.name);
              const flag = getCountryFlag(buyer.countryCode);
              const isEmailCopied = copiedField === `Email-${buyer.email}`;
              const isPhoneCopied = copiedField === `Phone-${buyer.phone}`;

              return (
                <tr
                  key={buyer.id}
                  onClick={() => onSelectBuyer(buyer)}
                  className="group cursor-pointer transition-colors duration-150 hover:bg-slate-50/70 dark:hover:bg-white/[0.04]"
                >
                  {/* Buyer Avatar & Name */}
                  <td className="py-3.5 pl-6 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold text-white dark:text-zinc-100 transition-transform group-hover:scale-105">
                          {initials}
                        </div>
                        <span
                          className="absolute -bottom-1 -right-1 text-[10px]"
                          title={buyer.country}
                        >
                          {flag}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-[13.5px] text-slate-950 dark:text-zinc-100 transition-colors truncate">
                            {buyer.name}
                          </p>
                          <span className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.2 font-mono text-[10px] font-semibold text-slate-500 dark:text-zinc-400 tabular-nums">
                            {buyer.code}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                          {buyer.company}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Company */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                      <Building2 className="size-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />
                      <span className="truncate max-w-[160px]">{buyer.company}</span>
                    </div>
                    {buyer.taxId && (
                      <p className="font-mono text-[10.5px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                        {buyer.taxId}
                      </p>
                    )}
                  </td>

                  {/* Country */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                      <span>{flag}</span>
                      <span>{buyer.country}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                      {buyer.preferredPort || "Main Port"}
                    </p>
                  </td>

                  {/* Contact Person */}
                  <td className="px-4 py-3.5">
                    <p className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
                      {buyer.contactPerson}
                    </p>
                    {buyer.contactRole && (
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                        {buyer.contactRole}
                      </p>
                    )}
                  </td>

                  {/* Email */}
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(buyer.email, "Email", e)}
                      title="Click to copy email"
                      className="group/btn inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                      <Mail className="size-3.5 text-slate-400 dark:text-zinc-500 group-hover/btn:text-slate-950 dark:group-hover/btn:text-white" />
                      <span className="max-w-[140px] truncate">{buyer.email}</span>
                      {isEmailCopied ? (
                        <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3 opacity-0 group-hover/btn:opacity-100 text-slate-400 dark:text-zinc-500 transition-opacity" />
                      )}
                    </button>
                  </td>

                  {/* Phone */}
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(buyer.phone, "Phone", e)}
                      title="Click to copy phone"
                      className="group/btn inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[12px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                      <Phone className="size-3.5 text-slate-400 dark:text-zinc-500 group-hover/btn:text-slate-950 dark:group-hover/btn:text-white" />
                      <span className="whitespace-nowrap">{buyer.phone}</span>
                      {isPhoneCopied ? (
                        <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3 opacity-0 group-hover/btn:opacity-100 text-slate-400 dark:text-zinc-500 transition-opacity" />
                      )}
                    </button>
                  </td>

                  {/* Active Movements */}
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold tabular-nums transition-colors",
                        buyer.activeMovements > 0
                          ? "bg-white dark:bg-[#161922] text-slate-950 dark:text-zinc-100 border border-slate-200 dark:border-white/10"
                          : "text-slate-400 dark:text-zinc-500",
                      )}
                    >
                      <Container
                        className={cn(
                          "size-3.5",
                          buyer.activeMovements > 0
                            ? "text-slate-950 dark:text-zinc-100"
                            : "text-slate-300 dark:text-zinc-600",
                        )}
                      />
                      <span>{buyer.activeMovements}</span>
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-[11px] font-semibold border bg-white dark:bg-[#161922]",
                        buyer.status === "Active"
                          ? "border-slate-200 dark:border-white/10 text-slate-950 dark:text-zinc-100"
                          : "border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          buyer.status === "Active"
                            ? "bg-emerald-500"
                            : "bg-slate-400 dark:bg-zinc-500",
                        )}
                      />
                      {buyer.status}
                    </span>
                  </td>

                  {/* Actions Dropdown */}
                  <td onClick={(e) => e.stopPropagation()} className="py-3.5 pl-4 pr-6 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          className="grid size-8 place-items-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition-colors"
                        >
                          <MoreHorizontal className="size-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-48 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
                      >
                        <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                          {buyer.name}
                        </DropdownMenuLabel>
                        <DropdownMenuItem
                          onClick={() => onSelectBuyer(buyer)}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                        >
                          <Eye className="size-3.5 text-slate-900 dark:text-zinc-200" />
                          <span>View Details</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onEditBuyer(buyer)}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                        >
                          <Edit2 className="size-3.5 text-slate-500 dark:text-zinc-400" />
                          <span>Edit Buyer</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link
                            to="/new-booking"
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            <Plus className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>New Booking</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />
                        <DropdownMenuItem
                          onClick={() => onToggleArchive(buyer.id)}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                        >
                          {buyer.status === "Active" ? (
                            <>
                              <Archive className="size-3.5 text-amber-600 dark:text-amber-400" />
                              <span>Archive Buyer</span>
                            </>
                          ) : (
                            <>
                              <ArchiveRestore className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Restore Buyer</span>
                            </>
                          )}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
