import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Container,
  Copy,
  Edit2,
  Eye,
  Mail,
  MapPin,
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
import { SupplierAccountFull } from "@/lib/suppliers-data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { SuppliersMobileCards } from "./SuppliersMobileCards";

interface SuppliersTableProps {
  suppliers: SupplierAccountFull[];
  onSelectSupplier: (supplier: SupplierAccountFull) => void;
  onEditSupplier: (supplier: SupplierAccountFull) => void;
  onToggleArchive: (supplierId: string) => void;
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
  };
  return flags[countryCode] || "🌐";
}

export function SuppliersTable({
  suppliers,
  onSelectSupplier,
  onEditSupplier,
  onToggleArchive,
}: SuppliersTableProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedField(`${label}-${text}`);
    toast.success(`Copied ${label}`, {
      description: text,
      duration: 2000,
    });
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div>
      {/* Mobile Cards (Visible below md) */}
      <div className="md:hidden">
        <SuppliersMobileCards
          suppliers={suppliers}
          onSelectSupplier={onSelectSupplier}
          onEditSupplier={onEditSupplier}
          onToggleArchive={onToggleArchive}
        />
      </div>

      {/* Desktop Table (Visible md and up) */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="py-3.5 pl-6 pr-4">Supplier Account</th>
                <th className="px-4 py-3.5">Country &amp; City</th>
                <th className="px-4 py-3.5">Pickup Loading Point</th>
                <th className="px-4 py-3.5">Primary Contact</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-4 py-3.5 text-center">Active Units</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {suppliers.map((supplier) => {
                const initials = getAvatarInitials(supplier.name);
                const flag = getCountryFlag(supplier.countryCode);
                const isInactive = supplier.status === "Inactive" || supplier.status === "Archived";
                const isEmailCopied = copiedField === `Email-${supplier.email}`;
                const isPhoneCopied = copiedField === `Phone-${supplier.phone}`;

                return (
                  <tr
                    key={supplier.id}
                    onClick={() => onSelectSupplier(supplier)}
                    className={cn(
                      "group cursor-pointer transition-colors duration-150 hover:bg-slate-50/70 dark:hover:bg-white/[0.04]",
                      isInactive && "opacity-70",
                    )}
                  >
                    {/* 1. Supplier Name & Avatar */}
                    <td className="py-3.5 pl-6 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold text-white dark:text-zinc-100 group-hover:scale-105 transition-transform">
                            {initials}
                          </div>
                          <span
                            className="absolute -bottom-1 -right-1 text-[10px]"
                            title={supplier.country}
                          >
                            {flag}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-[13.5px] text-slate-950 dark:text-zinc-100 truncate">
                              {supplier.name}
                            </p>
                            <span className="rounded bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 dark:text-zinc-400 tabular-nums">
                              {supplier.code}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                            {supplier.companyName || supplier.subtitle || "Pickup Vendor"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* 2. Country */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                        <span>{flag}</span>
                        <span>{supplier.country}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                        {supplier.city}
                      </p>
                    </td>

                    {/* 3. LOAD POINT */}
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 py-1.5">
                        <MapPin className="size-3.5 text-slate-950 dark:text-zinc-300 shrink-0" />
                        <div>
                          <div className="font-semibold text-slate-950 dark:text-zinc-100 text-[12.5px] leading-tight">
                            {supplier.loadPoint}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 font-medium">
                            {supplier.loadPointType} · {supplier.loadPointCity || supplier.city}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 4. Contact Person */}
                    <td className="px-4 py-3.5">
                      <p className="text-[13px] font-semibold text-slate-900 dark:text-zinc-200">
                        {supplier.contactPerson}
                      </p>
                      {supplier.contactRole && (
                        <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                          {supplier.contactRole}
                        </p>
                      )}
                    </td>

                    {/* 5. Email */}
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={(e) => copyToClipboard(supplier.email, "Email", e)}
                        title="Click to copy email"
                        className="group/btn inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                      >
                        <Mail className="size-3.5 text-slate-400 dark:text-zinc-500 group-hover/btn:text-slate-950 dark:group-hover/btn:text-zinc-100" />
                        <span className="max-w-[140px] truncate">{supplier.email}</span>
                        {isEmailCopied ? (
                          <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="size-3 opacity-0 group-hover/btn:opacity-100 text-slate-400 dark:text-zinc-500 transition-opacity" />
                        )}
                      </button>
                    </td>

                    {/* 6. Phone */}
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={(e) => copyToClipboard(supplier.phone, "Phone", e)}
                        title="Click to copy phone"
                        className="group/btn inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[12px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors tabular-nums"
                      >
                        <Phone className="size-3.5 text-slate-400 dark:text-zinc-500 group-hover/btn:text-slate-950 dark:group-hover/btn:text-zinc-100" />
                        <span className="whitespace-nowrap">{supplier.phone}</span>
                        {isPhoneCopied ? (
                          <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="size-3 opacity-0 group-hover/btn:opacity-100 text-slate-400 dark:text-zinc-500 transition-opacity" />
                        )}
                      </button>
                    </td>

                    {/* 7. Active Containers */}
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors",
                          supplier.activeContainers > 0
                            ? "bg-white dark:bg-[#161922] text-slate-950 dark:text-zinc-100 border border-slate-200 dark:border-white/10"
                            : "text-slate-400 dark:text-zinc-500",
                        )}
                      >
                        <Container
                          className={cn(
                            "size-3.5",
                            supplier.activeContainers > 0
                              ? "text-slate-950 dark:text-zinc-200"
                              : "text-slate-300 dark:text-zinc-600",
                          )}
                        />
                        <span>{supplier.activeContainers}</span>
                      </span>
                    </td>

                    {/* 8. Status */}
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border bg-white dark:bg-[#161922]",
                          supplier.status === "Active"
                            ? "border-slate-200 dark:border-white/10 text-slate-950 dark:text-zinc-100 font-semibold"
                            : "border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            supplier.status === "Active"
                              ? "bg-emerald-500"
                              : "bg-slate-400 dark:bg-zinc-500",
                          )}
                        />
                        {supplier.status}
                      </span>
                    </td>

                    {/* 9. Actions Dropdown */}
                    <td
                      onClick={(e) => e.stopPropagation()}
                      className="py-3.5 pl-4 pr-6 text-right"
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className="grid size-8 place-items-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
                          >
                            <MoreHorizontal className="size-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-48 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
                        >
                          <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                            {supplier.name}
                          </DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => onSelectSupplier(supplier)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                          >
                            <Eye className="size-3.5 text-slate-900 dark:text-zinc-200" />
                            <span>View Details</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onEditSupplier(supplier)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                          >
                            <Edit2 className="size-3.5 text-slate-500 dark:text-zinc-400" />
                            <span>Edit Supplier</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              to="/new-booking"
                              search={{ supplierId: supplier.id }}
                              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                            >
                              <Plus className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>New Booking</span>
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />
                          <DropdownMenuItem
                            onClick={() => onToggleArchive(supplier.id)}
                            className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                          >
                            {supplier.status === "Active" ? (
                              <>
                                <Archive className="size-3.5 text-amber-600 dark:text-amber-400" />
                                <span>Archive Supplier</span>
                              </>
                            ) : (
                              <>
                                <ArchiveRestore className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Restore Supplier</span>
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
    </div>
  );
}
