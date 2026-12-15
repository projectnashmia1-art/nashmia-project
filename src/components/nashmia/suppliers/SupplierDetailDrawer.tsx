import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Check,
  Clock,
  Container,
  Copy,
  Edit2,
  MapPin,
  Plus,
  Warehouse,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SupplierAccountFull, SupplierMovementRecord } from "@/lib/suppliers-data";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";

interface SupplierDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier: SupplierAccountFull | null;
  movements: SupplierMovementRecord[];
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

export function SupplierDetailDrawer({
  open,
  onOpenChange,
  supplier,
  movements,
  onEditSupplier,
  onToggleArchive,
}: SupplierDetailDrawerProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "movements" | "logistics">("overview");

  if (!supplier) return null;

  const initials = getAvatarInitials(supplier.name);
  const flag = getCountryFlag(supplier.countryCode);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(`${label}-${text}`);
    toast.success(`Copied ${label}`, {
      description: text,
      duration: 2000,
    });
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-[760px] lg:max-w-[820px] p-0 overflow-hidden sm:rounded-2xl max-sm:!rounded-t-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] max-h-[92vh] flex flex-col">
        {/* TOP HEADER SECTION */}
        <div className="relative border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-5 sm:p-6 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <div className="grid size-14 sm:size-16 place-items-center rounded-2xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-[19px] font-bold text-white dark:text-zinc-100">
                  {initials}
                </div>
                <span
                  className="absolute -bottom-1 -right-1 text-base bg-white dark:bg-[#161922] rounded-full p-0.5 border border-slate-200 dark:border-white/10"
                  title={supplier.country}
                >
                  {flag}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl sm:text-2xl font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
                    {supplier.name}
                  </DialogTitle>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold border bg-white dark:bg-[#161922]",
                      supplier.status === "Active"
                        ? "border-slate-200 dark:border-white/10 text-slate-950 dark:text-zinc-100"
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
                    <span>{supplier.status}</span>
                  </span>
                </div>

                <DialogDescription className="text-[13px] text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">
                  {supplier.companyName || supplier.subtitle || "Pickup Vendor & Manufacturer"}
                </DialogDescription>

                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="rounded-md bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:text-zinc-300 tabular-nums">
                    {supplier.code}
                  </span>
                  <span className="text-[11.5px] text-slate-400 dark:text-zinc-500">
                    {supplier.city}, {supplier.country}
                  </span>
                  <span className="text-slate-300 dark:text-zinc-600">•</span>
                  <span className="text-[11.5px] text-slate-400 dark:text-zinc-500">
                    Created {supplier.createdAt}
                  </span>
                </div>
              </div>
            </div>

            {/* HEADER ACTIONS */}
            <div className="flex items-center gap-2 self-stretch sm:self-auto shrink-0 pr-8">
              <Link
                to="/new-booking"
                search={{ supplierId: supplier.id }}
                onClick={() => onOpenChange(false)}
                className="flex-1 sm:flex-none inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 px-4 text-xs font-semibold text-white transition-colors"
              >
                <Plus className="size-3.5" />
                <span>Create Booking</span>
              </Link>

              <button
                type="button"
                onClick={() => onEditSupplier(supplier)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                title="Edit Supplier"
              >
                <Edit2 className="size-3.5 text-slate-500 dark:text-zinc-400" />
                <span className="hidden sm:inline">Edit</span>
              </button>
            </div>
          </div>

          {/* NAVIGATION TABS */}
          <div className="flex items-center gap-2 mt-5 -mb-4">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={cn(
                "pb-2.5 text-xs font-semibold px-3 border-b-2 transition-colors cursor-pointer",
                activeTab === "overview"
                  ? "border-slate-950 dark:border-white text-slate-950 dark:text-zinc-100"
                  : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-200",
              )}
            >
              Overview &amp; Contact
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("logistics")}
              className={cn(
                "pb-2.5 text-xs font-semibold px-3 border-b-2 transition-colors cursor-pointer",
                activeTab === "logistics"
                  ? "border-slate-950 dark:border-white text-slate-950 dark:text-zinc-100"
                  : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-200",
              )}
            >
              Loading Facility &amp; Logistics
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("movements")}
              className={cn(
                "pb-2.5 text-xs font-semibold px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer",
                activeTab === "movements"
                  ? "border-slate-950 dark:border-white text-slate-950 dark:text-zinc-100"
                  : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-200",
              )}
            >
              <span>Movements</span>
              <span className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.2 text-[10px] font-bold text-slate-700 dark:text-zinc-300 tabular-nums">
                {movements.length}
              </span>
            </button>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-[#0D1017] p-5 sm:p-6 space-y-6">
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* STATS STRIP */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Active Shipments
                  </span>
                  <p className="mt-1 text-[22px] font-bold text-slate-950 dark:text-zinc-100 leading-tight tabular-nums">
                    {supplier.activeContainers || 0}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Total Movements
                  </span>
                  <p className="mt-1 text-[22px] font-bold text-slate-950 dark:text-zinc-100 leading-tight tabular-nums">
                    {movements.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Load Point Type
                  </span>
                  <p className="mt-1 text-[13.5px] font-bold text-slate-950 dark:text-zinc-100 truncate leading-snug">
                    {supplier.loadPointType}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                  <span className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                    Account Status
                  </span>
                  <p className="mt-1 text-[13.5px] font-bold text-emerald-700 dark:text-emerald-400 truncate leading-snug">
                    {supplier.status}
                  </p>
                </div>
              </div>

              {/* CONTACT DETAILS */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Primary Contact &amp; Communications
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-1">
                    <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                      Contact Person
                    </p>
                    <p className="font-bold text-slate-950 dark:text-zinc-100 text-[14.5px]">
                      {supplier.contactPerson}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                      {supplier.contactRole || "Lead Cargo Representative"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-1">
                    <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                      Facility Location
                    </p>
                    <p className="font-bold text-slate-950 dark:text-zinc-100 text-[14.5px] flex items-center gap-1.5">
                      <span>{flag}</span>
                      <span>
                        {supplier.city}, {supplier.country}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono tabular-nums">
                      Code: {supplier.code}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 sm:col-span-2 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                        Email Address
                      </p>
                      <p className="font-semibold text-slate-950 dark:text-zinc-100 text-[14px] truncate mt-0.5">
                        {supplier.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(supplier.email, "Email")}
                      className="grid size-8 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedField === `Email-${supplier.email}` ? (
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 sm:col-span-2 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                        Phone / WhatsApp
                      </p>
                      <p className="font-mono font-semibold text-slate-950 dark:text-zinc-100 text-[14px] mt-0.5 tabular-nums">
                        {supplier.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(supplier.phone, "Phone")}
                      className="grid size-8 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedField === `Phone-${supplier.phone}` ? (
                        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "logistics" && (
            <div className="space-y-5">
              {/* PRIMARY LOADING POINT */}
              <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-zinc-100">
                    <MapPin className="size-4" />
                    <span>Primary Loading Point</span>
                  </span>
                  <span className="rounded-md bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    {supplier.loadPointType}
                  </span>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-white dark:bg-[#161922] text-slate-950 dark:text-zinc-100 border border-slate-200 dark:border-white/10">
                    <Warehouse className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[17px] font-bold text-slate-950 dark:text-zinc-100 leading-tight">
                      {supplier.loadPoint}
                    </h4>
                    <p className="text-[13px] text-slate-600 dark:text-zinc-300 mt-1">
                      {supplier.address}
                    </p>
                    {supplier.operatingHours && (
                      <p className="text-[12px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-2">
                        <Clock className="size-3.5 text-slate-400 dark:text-zinc-500" />
                        <span>
                          Operating Hours:{" "}
                          <strong className="dark:text-zinc-200">{supplier.operatingHours}</strong>
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {supplier.pickupInstructions && (
                  <div className="rounded-xl bg-white dark:bg-[#161922] p-3.5 text-[12.5px] text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-white/10">
                    <span className="font-bold text-slate-950 dark:text-zinc-100">
                      Dispatch &amp; Loading Instructions:{" "}
                    </span>
                    {supplier.pickupInstructions}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "movements" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-[14px] font-bold text-slate-900 dark:text-zinc-100">
                    Active &amp; Recorded Shipments
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Live movement history linked to this supplier
                  </p>
                </div>
                <Link
                  to="/new-booking"
                  search={{ supplierId: supplier.id }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-zinc-200 hover:underline"
                >
                  <span>New Booking</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              {movements.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-8 text-center">
                  <Container className="mx-auto size-8 text-slate-300 dark:text-zinc-600" />
                  <p className="mt-2 text-[13.5px] font-bold text-slate-950 dark:text-zinc-100">
                    No movements recorded yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Bookings created with this pickup vendor will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {movements.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-2 hover:border-slate-300 dark:hover:border-white/20 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[13.5px] text-slate-950 dark:text-zinc-100 tabular-nums">
                            {m.ref}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                            → {m.buyerName}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "rounded-md px-2.5 py-0.5 text-[11px] font-semibold border",
                            m.status === "In Transit"
                              ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
                              : m.status === "Delivered"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                                : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
                          )}
                        >
                          ● {m.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-zinc-300 pt-1 border-t border-slate-100 dark:border-white/[0.06]">
                        <div>
                          <span className="font-semibold text-slate-950 dark:text-zinc-100">
                            {m.polName}
                          </span>
                          {" → "}
                          <span className="font-semibold text-slate-950 dark:text-zinc-100">
                            {m.podName}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-slate-950 dark:text-zinc-100 font-bold tabular-nums">
                          {m.containerSize} × {m.containersCount}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11.5px] text-slate-500 dark:text-zinc-400 pt-2 border-t border-slate-100 dark:border-white/[0.06] tabular-nums">
                        <span>
                          ETD: <strong className="text-slate-900 dark:text-zinc-200">{m.etd}</strong>
                        </span>
                        <span>
                          ETA: <strong className="text-slate-900 dark:text-zinc-200">{m.eta}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-4 px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onToggleArchive(supplier.id)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            {supplier.status === "Active" ? (
              <>
                <Archive className="size-3.5 text-amber-600 dark:text-amber-400" />
                <span>Archive Supplier</span>
              </>
            ) : (
              <>
                <ArchiveRestore className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Activate Supplier</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
