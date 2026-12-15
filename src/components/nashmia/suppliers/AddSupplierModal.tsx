import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  ChevronDown,
  Globe2,
  Mail,
  MapPin,
  Phone,
  Plus,
  User,
  Warehouse,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SupplierAccountFull, SUPPLIER_COUNTRY_OPTIONS } from "@/lib/suppliers-data";
import { ResultSuccessView } from "@/components/nashmia/common/ResultSuccessView";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import { cn } from "@/lib/utils";

interface AddSupplierModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveSupplier: (data: Omit<SupplierAccountFull, "id" | "createdAt">, editId?: string) => void;
  editSupplier?: SupplierAccountFull | null;
}

export function AddSupplierModal({
  open,
  onOpenChange,
  onSaveSupplier,
  editSupplier,
}: AddSupplierModalProps) {
  const [name, setName] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [loadPoint, setLoadPoint] = useState("");
  const [loadPointType, setLoadPointType] =
    useState<SupplierAccountFull["loadPointType"]>("Warehouse");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);
  const [savedEntity, setSavedEntity] = useState<{ name: string; code: string } | null>(null);

  // Populate form when editing or opening
  useEffect(() => {
    if (editSupplier) {
      setName(editSupplier.name);
      setCountry(editSupplier.country);
      setLoadPoint(editSupplier.loadPoint);
      setLoadPointType(editSupplier.loadPointType);
      setContactPerson(editSupplier.contactPerson);
      setEmail(editSupplier.email);
      setPhone(editSupplier.phone);
      setStatus(editSupplier.status === "Inactive" ? "Inactive" : "Active");
      setIsSuccess(false);
      setSavedEntity(null);
    } else {
      setName("");
      setCountry("United Kingdom");
      setLoadPoint("");
      setLoadPointType("Warehouse");
      setContactPerson("");
      setEmail("");
      setPhone("");
      setStatus("Active");
      setIsSuccess(false);
      setSavedEntity(null);
    }
    setErrors({});
  }, [editSupplier, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = "Supplier name is required";
    if (!loadPoint.trim()) newErrors.loadPoint = "Load point or warehouse is required";
    if (!contactPerson.trim()) newErrors.contactPerson = "Contact person is required";
    if (!email.trim()) {
      newErrors.email = "Email address is required";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Enter a valid email address";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const countryCode =
      country === "United Kingdom"
        ? "GB"
        : country === "Spain"
          ? "ES"
          : country === "France"
            ? "FR"
            : country === "Germany"
              ? "DE"
              : country === "Italy"
                ? "IT"
                : country === "Netherlands"
                  ? "NL"
                  : country === "Pakistan"
                    ? "PK"
                    : "US";

    const code =
      editSupplier?.code || `SUP-${countryCode}-${Math.floor(1000 + Math.random() * 9000)}`;

    onSaveSupplier(
      {
        name: name.trim(),
        subtitle: "Pickup Vendor",
        companyName: editSupplier?.companyName || `${name.trim()} Ltd`,
        country,
        countryCode,
        loadPoint: loadPoint.trim(),
        loadPointCity: loadPoint.trim().split(" ")[0],
        loadPointType,
        contactPerson: contactPerson.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || "+44 20 7946 0000",
        status,
        code,
        address: editSupplier?.address || `${loadPoint.trim()}, ${country}`,
        city: editSupplier?.city || country,
        activeContainers: editSupplier ? editSupplier.activeContainers : 0,
        containersDelta: editSupplier ? editSupplier.containersDelta : "0 this month",
        totalContainersMoved: editSupplier ? editSupplier.totalContainersMoved : 0,
      },
      editSupplier?.id,
    );

    setSavedEntity({ name: name.trim(), code });
    setIsSuccess(true);
  };

  const handleDismiss = () => {
    onOpenChange(false);
    setTimeout(() => {
      setIsSuccess(false);
      setSavedEntity(null);
    }, 200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className={cn(
          "w-full sm:max-w-[560px] max-h-[92vh] flex flex-col p-0 overflow-hidden sm:rounded-2xl max-sm:!rounded-t-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] focus:outline-none",
          isSuccess && "sm:max-w-[420px]",
        )}
      >
        {isSuccess ? (
          <div className="p-4 sm:p-6 overflow-y-auto max-h-[88vh] bg-white dark:bg-[#111318]">
            <ResultSuccessView
              type="success"
              title="Success!"
              message={`Thank you for waiting. Your supplier data has been ${
                editSupplier ? "updated" : "approved"
              }.`}
              entityName={savedEntity?.name}
              entitySubtitle={savedEntity?.code}
              actionText="OKAY"
              onAction={handleDismiss}
              onClose={handleDismiss}
            />
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col h-full max-h-[90vh] overflow-hidden"
          >
            {/* Minimal Close Button */}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close"
              className="absolute top-4 right-4 z-20 flex size-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-zinc-100 active:scale-95 cursor-pointer"
            >
              <X className="size-4 stroke-[2]" />
            </button>

            {/* Clean Minimal Header (Non-shrinking) */}
            <DialogHeader className="p-5 sm:p-6 pb-3.5 sm:pb-4 border-b border-slate-200/80 dark:border-white/10 shrink-0 bg-white dark:bg-[#111318] space-y-1 text-left pr-12">
              <p className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-zinc-400">
                {editSupplier ? "Edit Supplier Profile" : "Origin Supplier"}
              </p>
              <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-100">
                {editSupplier ? "Update Supplier Profile" : "Add Supplier Profile"}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400">
                {editSupplier
                  ? "Modify vendor dispatch warehouse, facility type, and direct contact."
                  : "Configure dispatch location, contact person, and booking status."}
              </DialogDescription>
            </DialogHeader>

            {/* SCROLLABLE FORM INPUTS */}
            <div className="flex-1 overflow-y-auto bg-white dark:bg-[#0D1017] px-5 sm:px-6 py-4 space-y-4 [scrollbar-width:thin]">
              {/* Row 1: Name & Country */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Supplier Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                    }}
                    placeholder="e.g. Apex Global Logistics"
                    className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                  />
                  {errors.name && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.name}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <LifecycleDropdownSelect
                    label="Country"
                    value={country}
                    onChange={(val) => setCountry(val)}
                    options={SUPPLIER_COUNTRY_OPTIONS.filter((c) => c !== "All Countries").map(
                      (c) => ({
                        value: c,
                        label: c,
                      }),
                    )}
                    placeholder="Select Country"
                    activeColor="slate"
                    triggerClassName="h-10 w-full rounded-lg text-sm sm:text-[13px] bg-white dark:bg-[#161922] hover:border-slate-300 dark:hover:border-white/20"
                  />
                </div>
              </div>

              {/* Row 2: Load Point & Facility Type */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Primary Load Point / Facility <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={loadPoint}
                      onChange={(e) => {
                        setLoadPoint(e.target.value);
                        if (errors.loadPoint) setErrors((prev) => ({ ...prev, loadPoint: "" }));
                      }}
                      placeholder="e.g. Felixstowe Cargo Hub, Gate 4"
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                    />
                  </div>
                  {errors.loadPoint && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.loadPoint}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <LifecycleDropdownSelect
                    label="Facility Type"
                    value={loadPointType}
                    onChange={(val) =>
                      setLoadPointType(val as SupplierAccountFull["loadPointType"])
                    }
                    options={[
                      { value: "Warehouse", label: "Warehouse" },
                      { value: "Factory", label: "Factory" },
                      { value: "Terminal", label: "Terminal" },
                      { value: "Depot", label: "Depot" },
                    ]}
                    placeholder="Select Type"
                    activeColor="slate"
                    triggerClassName="h-10 w-full rounded-lg text-sm sm:text-[13px] bg-white dark:bg-[#161922] hover:border-slate-300 dark:hover:border-white/20"
                  />
                </div>
              </div>

              {/* Row 3: Contact Person */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                  Primary Contact Person <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => {
                    setContactPerson(e.target.value);
                    if (errors.contactPerson) setErrors((prev) => ({ ...prev, contactPerson: "" }));
                  }}
                  placeholder="e.g. David Sterling (Dispatch Lead)"
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                />
                {errors.contactPerson && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                    <AlertCircle className="size-3 shrink-0" />
                    <span>{errors.contactPerson}</span>
                  </p>
                )}
              </div>

              {/* Row 4: Email & Phone */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Direct Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                    }}
                    placeholder="dispatch@supplier.com"
                    className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                  />
                  {errors.email && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+44 20 7946 0912"
                    className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium tabular-nums text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 5: Status Switch */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5">
                <div>
                  <p className="text-[12px] font-semibold text-slate-900 dark:text-zinc-100">
                    Dispatch Status
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Active suppliers can be assigned immediately to ocean bookings
                  </p>
                </div>
                <div className="inline-flex items-center gap-0.5 bg-slate-100 dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 p-0.5 rounded-lg self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setStatus("Active")}
                    className={cn(
                      "rounded-md px-3 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer",
                      status === "Active"
                        ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus("Inactive")}
                    className={cn(
                      "rounded-md px-3 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer",
                      status === "Inactive"
                        ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    Inactive
                  </button>
                </div>
              </div>
            </div>

            {/* STICKY ACTION FOOTER */}
            <div className="px-5 sm:px-6 py-3.5 bg-white dark:bg-[#111318] border-t border-slate-200/80 dark:border-white/10 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-[13px] font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 px-4 sm:px-5 text-[13px] font-semibold text-white transition-colors active:scale-[0.98] cursor-pointer"
              >
                <Plus className="size-3.5 stroke-[2.25]" />
                <span>{editSupplier ? "Save Changes" : "Add Supplier"}</span>
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
