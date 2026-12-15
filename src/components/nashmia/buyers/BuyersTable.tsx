import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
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

interface BuyersTableProps {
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

export function BuyersTable({
  buyers,
  onSelectBuyer,
  onEditBuyer,
  onToggleArchive,
}: BuyersTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    toast.success(`Copied ${label}`, {
      description: text,
      duration: 2000,
    });
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600 dark:text-zinc-300">
          {/* Table Header */}
          <thead className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            <tr>
              <th scope="col" className="py-3.5 pl-6 pr-4">
                Buyer & Account
              </th>
              <th scope="col" className="px-4 py-3.5">
                Company
              </th>
              <th scope="col" className="px-4 py-3.5">
                Country
              </th>
              <th scope="col" className="px-4 py-3.5">
                Contact Person
              </th>
              <th scope="col" className="px-4 py-3.5">
                Email
              </th>
              <th scope="col" className="px-4 py-3.5">
                Phone
              </th>
              <th scope="col" className="px-4 py-3.5 text-center">
                Active Containers
              </th>
              <th scope="col" className="px-4 py-3.5">
                Status
              </th>
              <th scope="col" className="py-3.5 pl-4 pr-6 text-right">
                Actions
              </th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
            {buyers.map((buyer) => {
              const initials = getAvatarInitials(buyer.name);
              const isArchived = buyer.status === "Archived";

              return (
                <tr
                  key={buyer.id}
                  onClick={() => onSelectBuyer(buyer)}
                  className={cn(
                    "group cursor-pointer transition-colors duration-150 hover:bg-slate-50/70 dark:hover:bg-white/[0.04]",
                    isArchived && "opacity-70",
                  )}
                >
                  {/* Buyer Avatar & Name */}
                  <td className="py-3.5 pl-6 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold tracking-tight text-white dark:text-zinc-100 transition-transform duration-200 group-hover:scale-105">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-950 dark:text-zinc-100 tracking-[-0.01em]">
                            {buyer.name}
                          </span>
                          <span className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-500 dark:text-zinc-400 tabular-nums">
                            {buyer.code}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-400 dark:text-zinc-500">
                          {buyer.company}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Company */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-[13px] text-slate-700 dark:text-zinc-300">
                      <Building2 className="size-3.5 text-slate-400 dark:text-zinc-500" />
                      <span className="max-w-[160px] truncate">{buyer.company}</span>
                    </div>
                  </td>

                  {/* Country */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-[13px] font-medium text-slate-800 dark:text-zinc-200">
                      <Globe className="size-3.5 text-slate-400 dark:text-zinc-500" />
                      <span>{buyer.country}</span>
                    </div>
                  </td>

                  {/* Contact Person */}
                  <td className="px-4 py-3.5">
                    <div className="text-[13px]">
                      <p className="font-medium text-slate-950 dark:text-zinc-100">
                        {buyer.contactPerson}
                      </p>
                      {buyer.contactRole && (
                        <p className="text-xs text-slate-400 dark:text-zinc-500">
                          {buyer.contactRole}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Email */}
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(buyer.email, "Email", e)}
                      title="Click to copy email"
                      className="group/email inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-600 dark:text-zinc-300 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white"
                    >
                      <Mail className="size-3.5 text-slate-400 dark:text-zinc-500 group-hover/email:text-slate-950 dark:group-hover/email:text-white" />
                      <span className="max-w-[150px] truncate">{buyer.email}</span>
                      {copiedId === buyer.email ? (
                        <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3 opacity-0 group-hover/email:opacity-100 transition-opacity" />
                      )}
                    </button>
                  </td>

                  {/* Phone */}
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(buyer.phone, "Phone", e)}
                      title="Click to copy phone"
                      className="group/phone inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs text-slate-600 dark:text-zinc-300 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white tabular-nums"
                    >
                      <Phone className="size-3 text-slate-400 dark:text-zinc-500 group-hover/phone:text-slate-950 dark:group-hover/phone:text-white" />
                      <span className="whitespace-nowrap">{buyer.phone}</span>
                      {copiedId === buyer.phone ? (
                        <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3 opacity-0 group-hover/phone:opacity-100 transition-opacity" />
                      )}
                    </button>
                  </td>

                  {/* Active Containers */}
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors",
                        buyer.activeContainers > 0
                          ? "border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-950 dark:text-zinc-100"
                          : "border border-transparent text-slate-400 dark:text-zinc-500",
                      )}
                    >
                      <Container
                        className={cn(
                          "size-3.5",
                          buyer.activeContainers > 0
                            ? "text-slate-950 dark:text-zinc-100"
                            : "text-slate-300 dark:text-zinc-600",
                        )}
                      />
                      <span>
                        {buyer.activeContainers} {buyer.activeContainers === 1 ? "unit" : "units"}
                      </span>
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5">
                    <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-1 text-xs font-medium">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          buyer.status === "Active"
                            ? "bg-emerald-500"
                            : "bg-slate-400 dark:bg-zinc-500",
                        )}
                      />
                      <span
                        className={
                          buyer.status === "Active"
                            ? "text-slate-950 dark:text-zinc-100 font-semibold"
                            : "text-slate-500 dark:text-zinc-400"
                        }
                      >
                        {buyer.status}
                      </span>
                    </div>
                  </td>

                  {/* Actions Dropdown */}
                  <td className="py-3.5 pl-4 pr-6 text-right">
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center justify-end"
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Actions for ${buyer.name}`}
                            className="grid size-8 place-items-center rounded-lg border border-transparent text-slate-400 dark:text-zinc-500 transition-colors hover:border-slate-200 dark:hover:border-white/10 hover:bg-white dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white focus:outline-none"
                          >
                            <MoreHorizontal className="size-4" />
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
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            <Eye className="size-4 text-slate-950 dark:text-zinc-200" />
                            <span>View Details</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => onEditBuyer(buyer)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                          >
                            <Edit2 className="size-4 text-slate-500 dark:text-zinc-400" />
                            <span>Edit Buyer</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem asChild>
                            <Link
                              to="/new-booking"
                              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                            >
                              <Plus className="size-4 text-slate-950 dark:text-zinc-200" />
                              <span>New Booking</span>
                            </Link>
                          </DropdownMenuItem>

                          <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />

                          <DropdownMenuItem
                            onClick={() => onToggleArchive(buyer.id)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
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
