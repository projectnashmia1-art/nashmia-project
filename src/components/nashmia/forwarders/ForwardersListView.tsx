import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Check,
  Copy,
  Edit2,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Send,
  Ship,
  User,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ForwarderAccount } from "@/lib/forwarders-data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";

interface ForwardersListViewProps {
  forwarders: ForwarderAccount[];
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

export function ForwardersListView({
  forwarders,
  onSelectForwarder,
  onEditForwarder,
  onToggleArchive,
  onSendTestEmail,
}: ForwardersListViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (e: React.MouseEvent, text: string, id: string, label: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(`Copied ${label}`, {
      description: text,
      duration: 2000,
    });
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-2xs">
      {/* Mobile Cards (Visible below md) */}
      <div className="md:hidden divide-y divide-slate-100 dark:divide-white/[0.06]">
        {forwarders.map((fwd) => {
          const initials = getAvatarInitials(fwd.name);
          const isInactive = fwd.status === "Inactive" || fwd.status === "Archived";

          return (
            <div
              key={fwd.id}
              onClick={() => onSelectForwarder(fwd)}
              className={cn(
                "p-4 space-y-3 bg-white dark:bg-[#111318] cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.04] active:bg-slate-50 dark:active:bg-white/[0.06]",
                isInactive && "opacity-75",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold text-white dark:text-zinc-100">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-950 dark:text-zinc-100 truncate">
                      {fwd.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 truncate flex items-center gap-1">
                      <User className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                      <span>{fwd.contactPerson}</span>
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[10px] font-semibold shrink-0",
                    fwd.status === "Active"
                      ? "text-slate-950 dark:text-zinc-100"
                      : "text-slate-500 dark:text-zinc-400",
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      fwd.status === "Active" ? "bg-emerald-500" : "bg-slate-400 dark:bg-zinc-500",
                    )}
                  />
                  {fwd.status}
                </span>
              </div>

              {/* Shipping lines chips & Bookings count */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                  <Ship className="size-3 text-slate-400 dark:text-zinc-500 shrink-0" />
                  {fwd.shippingLines.slice(0, 3).map((sl) => (
                    <span
                      key={sl}
                      className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:text-zinc-300 truncate"
                    >
                      {sl}
                    </span>
                  ))}
                  {fwd.shippingLines.length > 3 && (
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium tabular-nums">
                      +{fwd.shippingLines.length - 3}
                    </span>
                  )}
                </div>
                <span className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[11px] font-semibold text-slate-950 dark:text-zinc-100 shrink-0 tabular-nums">
                  {fwd.activeBookingsCount} bookings
                </span>
              </div>

              {/* Contact actions */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/[0.06] gap-2">
                <div className="flex items-center gap-2">
                  {fwd.email && (
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(e, fwd.email, `m-email-${fwd.id}`, "Email")}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-zinc-100 border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-1 rounded-md"
                    >
                      <Mail className="size-3 text-slate-400 dark:text-zinc-500" />
                      <span className="max-w-[120px] truncate">{fwd.email}</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditForwarder(fwd);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100"
                    title="Edit Forwarder"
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
        <table className="w-full text-left border-collapse min-w-[980px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <th className="py-3.5 pl-6 pr-4">Forwarder</th>
              <th className="py-3.5 px-4">Contact Person</th>
              <th className="py-3.5 px-4">Email</th>
              <th className="py-3.5 px-4">WhatsApp</th>
              <th className="py-3.5 px-4">Shipping Lines</th>
              <th className="py-3.5 px-4 text-center">Active Bookings</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-[13px]">
            {forwarders.map((fwd) => {
              const initials = getAvatarInitials(fwd.name);
              const isInactive = fwd.status === "Inactive" || fwd.status === "Archived";

              return (
                <tr
                  key={fwd.id}
                  onClick={() => onSelectForwarder(fwd)}
                  className={cn(
                    "group cursor-pointer transition-colors duration-150 hover:bg-slate-50/70 dark:hover:bg-white/[0.04]",
                    isInactive && "opacity-70",
                  )}
                >
                  {/* Column 1: Forwarder */}
                  <td className="py-3.5 pl-6 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold text-white dark:text-zinc-100 transition-transform group-hover:scale-105">
                        {initials}
                      </div>

                      <div className="min-w-0">
                        <span className="font-bold text-slate-950 dark:text-zinc-100 text-[13.5px] transition-colors truncate">
                          {fwd.name}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="inline-block rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.2 text-[10px] font-semibold text-slate-600 dark:text-zinc-300">
                            {fwd.badge}
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-zinc-600">·</span>
                          <span className="text-[11.5px] text-slate-500 dark:text-zinc-400 font-mono">
                            {fwd.country}
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Column 2: Contact Person */}
                  <td className="py-3.5 px-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-zinc-100">
                        {fwd.contactPerson}
                      </p>
                      {fwd.contactRole && (
                        <p className="text-[11.5px] text-slate-400 dark:text-zinc-500 truncate">
                          {fwd.contactRole}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Column 3: Email */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="max-w-[190px] truncate font-medium text-slate-700 dark:text-zinc-300">
                        {fwd.email}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => copyToClipboard(e, fwd.email, `email-${fwd.id}`, "Email")}
                        className="grid size-7 place-items-center rounded-md border border-transparent text-slate-400 dark:text-zinc-500 opacity-0 group-hover:opacity-100 hover:border-slate-200 dark:hover:border-white/10 hover:bg-white dark:hover:bg-[#161922] hover:text-slate-950 dark:hover:text-zinc-100 transition-all"
                        title="Copy email"
                      >
                        {copiedId === `email-${fwd.id}` ? (
                          <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    </div>
                  </td>

                  {/* Column 4: WhatsApp */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[12px] text-slate-700 dark:text-zinc-300 tabular-nums">
                        <MessageCircle className="size-3 text-emerald-600 dark:text-emerald-400" />
                        <span>{fwd.whatsapp}</span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) =>
                          copyToClipboard(e, fwd.whatsapp, `wa-${fwd.id}`, "WhatsApp")
                        }
                        className="grid size-7 place-items-center rounded-md border border-transparent text-slate-400 dark:text-zinc-500 opacity-0 group-hover:opacity-100 hover:border-slate-200 dark:hover:border-white/10 hover:bg-white dark:hover:bg-[#161922] hover:text-slate-950 dark:hover:text-zinc-100 transition-all"
                        title="Copy WhatsApp"
                      >
                        {copiedId === `wa-${fwd.id}` ? (
                          <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    </div>
                  </td>

                  {/* Column 5: Shipping Lines */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap items-center gap-1 max-w-[220px]">
                      {fwd.shippingLines.map((sl) => (
                        <span
                          key={sl}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[11px] font-semibold text-slate-800 dark:text-zinc-200"
                        >
                          <Ship className="size-2.5 text-slate-500 dark:text-zinc-400" />
                          <span>{sl}</span>
                        </span>
                      ))}
                    </div>
                  </td>

                  {/* Column 6: Active Bookings */}
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center justify-center rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-0.5 font-mono text-[12px] font-bold text-slate-950 dark:text-zinc-100 tabular-nums">
                      {fwd.activeBookings} active
                    </span>
                  </td>

                  {/* Column 7: Status */}
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-0.5 text-[11px] font-semibold tracking-tight",
                        fwd.status === "Active"
                          ? "text-slate-950 dark:text-zinc-100"
                          : "text-slate-500 dark:text-zinc-400",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          fwd.status === "Active"
                            ? "bg-emerald-500"
                            : "bg-slate-400 dark:bg-zinc-500",
                        )}
                      />
                      <span>{fwd.status}</span>
                    </span>
                  </td>

                  {/* Column 8: Actions */}
                  <td className="py-3.5 pl-4 pr-6 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to="/new-booking"
                        search={{ bookingAgentId: fwd.id }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-white px-3 text-[12px] font-semibold text-white dark:text-slate-950 transition-colors hover:bg-slate-800 dark:hover:bg-zinc-200"
                      >
                        <Plus className="size-3" />
                        <span>Book</span>
                      </Link>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label="More actions"
                            className="grid size-8 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors"
                          >
                            <MoreHorizontal className="size-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-48 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
                        >
                          <DropdownMenuItem
                            onClick={() => onSelectForwarder(fwd)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            <User className="size-3.5 text-slate-900 dark:text-zinc-100" />
                            <span>View Profile</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => onEditForwarder(fwd)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            <Edit2 className="size-3.5 text-slate-500 dark:text-zinc-400" />
                            <span>Edit Forwarder</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => onSendTestEmail(fwd)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            <Send className="size-3.5 text-slate-900 dark:text-zinc-100" />
                            <span>Send Test Email</span>
                          </DropdownMenuItem>

                          <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />

                          <DropdownMenuItem
                            onClick={() => onToggleArchive(fwd.id)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                          >
                            {fwd.status === "Active" ? (
                              <>
                                <Archive className="size-3.5" />
                                <span>Archive Forwarder</span>
                              </>
                            ) : (
                              <>
                                <ArchiveRestore className="size-3.5" />
                                <span>Activate Forwarder</span>
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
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
