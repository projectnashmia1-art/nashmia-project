import { useEffect, useState } from "react";
import {
  Building2,
  ChevronDown,
  Globe2,
  Mail,
  Phone,
  Plus,
  User,
  X,
  AlertCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BuyerAccountFull, COUNTRY_FILTER_OPTIONS } from "@/lib/buyers-data";
import { ResultSuccessView } from "@/components/nashmia/common/ResultSuccessView";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import { cn } from "@/lib/utils";

interface AddBuyerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveBuyer: (data: Omit<BuyerAccountFull, "id" | "createdAt">, editId?: string) => void;
  editBuyer?: BuyerAccountFull | null;
}

export function AddBuyerModal({ open, onOpenChange, onSaveBuyer, editBuyer }: AddBuyerModalProps) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [savedEntity, setSavedEntity] = useState<{ name: string; code: string } | null>(null);

  // Sync edit buyer into form state
  useEffect(() => {
    if (editBuyer) {
      setName(editBuyer.name);
      setCompany(editBuyer.company);
      setCountry(editBuyer.country);
      setContactPerson(editBuyer.contactPerson);
      setEmail(editBuyer.email);
      setPhone(editBuyer.phone);
      setErrors({});
      setShowSuccessScreen(false);
      setSavedEntity(null);
    } else {
      setName("");
      setCompany("");
      setCountry("United Kingdom");
      setContactPerson("");
      setEmail("");
      setPhone("");
      setErrors({});
      setShowSuccessScreen(false);
      setSavedEntity(null);
    }
  }, [editBuyer, open]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Buyer name is required";
    if (!company.trim()) newErrors.company = "Company entity is required";
    if (!contactPerson.trim()) newErrors.contactPerson = "Contact person is required";
    if (!email.trim()) {
      newErrors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email";
    }
    if (!phone.trim()) newErrors.phone = "Phone number is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const countryCode =
      country === "United Kingdom"
        ? "GB"
        : country === "Pakistan"
          ? "PK"
          : country === "Spain"
            ? "ES"
            : country === "Germany"
              ? "DE"
              : country === "Italy"
                ? "IT"
                : country === "France"
                  ? "FR"
                  : country === "Sweden"
                    ? "SE"
                    : "US";

    const code = editBuyer?.code || `BUY-${countryCode}-${Math.floor(1000 + Math.random() * 9000)}`;

    const buyerData: Omit<BuyerAccountFull, "id" | "createdAt"> = {
      name: name.trim(),
      company: company.trim(),
      country,
      countryCode,
      contactPerson: contactPerson.trim(),
      email: email.trim(),
      phone: phone.trim(),
      activeMovements: editBuyer ? editBuyer.activeMovements : 0,
      deltaThisMonth: editBuyer ? editBuyer.deltaThisMonth : "+0 this month",
      progressPercent: editBuyer ? editBuyer.progressPercent : 0,
      totalMovements: editBuyer ? editBuyer.totalMovements : 0,
      deliveredMovements: editBuyer ? editBuyer.deliveredMovements : 0,
      inTransitMovements: editBuyer ? editBuyer.inTransitMovements : 0,
      status: editBuyer ? editBuyer.status : "Active",
      code,
      taxId:
        editBuyer?.taxId || `${countryCode}-${Math.floor(100000000 + Math.random() * 900000000)}`,
      address: editBuyer?.address || `Commercial Freight Corridor, ${country}`,
      city: editBuyer?.city || country,
      recentMovement: editBuyer?.recentMovement,
    };

    onSaveBuyer(buyerData, editBuyer?.id);
    setSavedEntity({ name: name.trim(), code });
    setShowSuccessScreen(true);
  };

  const handleDismiss = () => {
    onOpenChange(false);
    setTimeout(() => {
      setShowSuccessScreen(false);
      setSavedEntity(null);
    }, 200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className={cn(
          "w-full sm:max-w-[560px] max-h-[92vh] flex flex-col p-0 overflow-hidden sm:rounded-2xl max-sm:!rounded-t-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] focus:outline-none",
          showSuccessScreen && "sm:max-w-[420px]",
        )}
      >
        {showSuccessScreen ? (
          <div className="p-4 sm:p-6 overflow-y-auto max-h-[88vh] bg-white dark:bg-[#111318]">
            <ResultSuccessView
              type="success"
              title="Success!"
              message={`Thank you for waiting. Your buyer data has been ${
                editBuyer ? "updated" : "approved"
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
              className="absolute top-4 right-4 z-20 flex size-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white active:scale-95 cursor-pointer"
            >
              <X className="size-4 stroke-[2]" />
            </button>

            {/* Clean Minimal Header (Non-shrinking) */}
            <DialogHeader className="p-5 sm:p-6 pb-3.5 sm:pb-4 border-b border-slate-200/80 dark:border-white/10 shrink-0 bg-white dark:bg-[#111318] space-y-1 text-left pr-12">
              <p className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-zinc-400">
                {editBuyer ? "Edit Buyer Profile" : "New Consignee"}
              </p>
              <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-100">
                {editBuyer ? "Update Buyer Account" : "Add Buyer Account"}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400">
                {editBuyer
                  ? "Modify consignee contact details and delivery settings."
                  : "Fill in the details below to add a buyer to your active logistics network."}
              </DialogDescription>
            </DialogHeader>

            {/* SCROLLABLE FORM INPUTS */}
            <div className="flex-1 overflow-y-auto bg-white dark:bg-[#0D1017] px-5 sm:px-6 py-4 space-y-4 [scrollbar-width:thin]">
              {/* Row 1: Buyer Name & Company */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Buyer Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                      }}
                      placeholder="e.g. New Henna Ltd"
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                    />
                  </div>
                  {errors.name && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.name}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Legal Company <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => {
                        setCompany(e.target.value);
                        if (errors.company) setErrors((prev) => ({ ...prev, company: "" }));
                      }}
                      placeholder="e.g. Global Trading LLC"
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                    />
                  </div>
                  {errors.company && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.company}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Country & Contact Person */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <LifecycleDropdownSelect
                    label="Destination Country *"
                    value={country}
                    onChange={(val) => setCountry(val)}
                    options={COUNTRY_FILTER_OPTIONS.filter((c) => c !== "All Countries").map(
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

                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Contact Person <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => {
                        setContactPerson(e.target.value);
                        if (errors.contactPerson)
                          setErrors((prev) => ({ ...prev, contactPerson: "" }));
                      }}
                      placeholder="e.g. John Smith"
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                    />
                  </div>
                  {errors.contactPerson && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.contactPerson}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Row 3: Email & Phone */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Work Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                      }}
                      placeholder="buyer@enterprise.com"
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                    />
                  </div>
                  {errors.email && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-slate-700 dark:text-zinc-300">
                    Phone / WhatsApp <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                      }}
                      placeholder="+44 20 7946 0000"
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm sm:text-[13px] font-medium tabular-nums text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20 focus:border-slate-950 dark:focus:border-white/30 focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 focus:outline-none"
                    />
                  </div>
                  {errors.phone && (
                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 pt-0.5">
                      <AlertCircle className="size-3 shrink-0" />
                      <span>{errors.phone}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* STICKY ACTION FOOTER */}
            <div className="px-5 sm:px-6 py-3.5 bg-white dark:bg-[#111318] border-t border-slate-200/80 dark:border-white/10 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-[13px] font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 px-4 sm:px-5 text-[13px] font-semibold text-white dark:text-slate-950 transition-colors active:scale-[0.98] cursor-pointer"
              >
                <Plus className="size-3.5 stroke-[2.25]" />
                <span>{editBuyer ? "Save Changes" : "Add Buyer"}</span>
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
