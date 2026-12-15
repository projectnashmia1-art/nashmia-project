import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPortCountryMeta } from "@/lib/port-flags";
import { CountryFlagSvg } from "@/components/nashmia/common/CountryFlagSvg";
import {
  Send,
  Ship,
  CheckCircle2,
  Users,
  Search,
  Check,
  AlertCircle,
  Eye,
  Mail,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Building2,
  Calendar,
  Layers,
  FileText,
} from "lucide-react";
import { showPillToast } from "@/lib/pill-toast";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import { useAuth } from "@/lib/auth-context";
import { useCachedForwarders } from "@/lib/cache";
import { sanitizeEmailHtml } from "@/lib/email-cleaning-service";
import {
  dispatchMultiForwarderRequests,
  generateForwarderEmailContent,
} from "@/lib/multi-forwarder-service";
import type { BookingRequestRecord, ForwarderQuoteRequestRecord } from "@/types/requests";
import type { ForwarderAccount } from "@/lib/forwarders-data";

interface MultiForwarderRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: BookingRequestRecord | null;
  allBookings?: BookingRequestRecord[];
  onDispatched?: (records: ForwarderQuoteRequestRecord[]) => void;
}

export function MultiForwarderRequestModal(props: MultiForwarderRequestModalProps) {
  if (!props.isOpen) return null;
  return <MultiForwarderRequestModalInner {...props} />;
}

function MultiForwarderRequestModalInner({
  isOpen,
  onClose,
  booking: initialBooking,
  allBookings = [],
  onDispatched,
}: MultiForwarderRequestModalProps) {
  const { userId, userEmail } = useAuth();

  // Booking selection if opened generically or wanting to switch
  const [selectedBookingId, setSelectedBookingId] = useState<string>(initialBooking?.id || "");
  useEffect(() => {
    if (initialBooking?.id) {
      setSelectedBookingId(initialBooking.id);
    } else if (allBookings.length > 0 && !selectedBookingId) {
      setSelectedBookingId(allBookings[0].id);
    }
  }, [initialBooking, allBookings, selectedBookingId]);

  const activeBooking = useMemo(() => {
    if (initialBooking && initialBooking.id === selectedBookingId) return initialBooking;
    return allBookings.find((b) => b.id === selectedBookingId) || initialBooking || null;
  }, [initialBooking, selectedBookingId, allBookings]);

  // Fetch real forwarders from Supabase via unified client cache
  const { data: forwarders = [], isLoading: isLoadingForwarders } = useCachedForwarders(userId);

  // Selected forwarder IDs
  const [selectedForwarderIds, setSelectedForwarderIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [requiredSailingDate, setRequiredSailingDate] = useState("");
  const [deadline, setDeadline] = useState("Within 24 hours");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [activeTab, setActiveTab] = useState<"select" | "preview">("select");
  const [previewForwarderIndex, setPreviewForwarderIndex] = useState(0);

  // Sending state
  const [isSending, setIsSending] = useState(false);
  const [sendProgress, setSendProgress] = useState<{
    current: number;
    total: number;
    forwarderName: string;
  } | null>(null);
  const [dispatchSuccess, setDispatchSuccess] = useState<{
    total: number;
    records: ForwarderQuoteRequestRecord[];
  } | null>(null);

  // Reset form when booking changes or modal opens
  useEffect(() => {
    if (activeBooking) {
      setRequiredSailingDate(activeBooking.requestedEtd || "");
      setSpecialInstructions(activeBooking.specialInstructions || "");
      // Pre-select top 3 active forwarders by default
      if (forwarders.length > 0 && selectedForwarderIds.length === 0) {
        setSelectedForwarderIds(forwarders.slice(0, 3).map((f) => f.id));
      }
    }
    setDispatchSuccess(null);
    setSendProgress(null);
  }, [activeBooking, isOpen, forwarders, selectedForwarderIds.length]);

  // Filtered forwarders list
  const filteredForwarders = useMemo(() => {
    if (!searchQuery.trim()) return forwarders;
    const q = searchQuery.toLowerCase();
    return forwarders.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q) ||
        f.contactPerson?.toLowerCase().includes(q) ||
        f.shippingLines?.some((l) => l.toLowerCase().includes(q)),
    );
  }, [forwarders, searchQuery]);

  const selectedForwarders = useMemo(() => {
    return forwarders.filter((f) => selectedForwarderIds.includes(f.id));
  }, [forwarders, selectedForwarderIds]);

  const handleToggleForwarder = (id: string) => {
    setSelectedForwarderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleAll = () => {
    if (selectedForwarderIds.length === filteredForwarders.length) {
      setSelectedForwarderIds([]);
    } else {
      setSelectedForwarderIds(filteredForwarders.map((f) => f.id));
    }
  };

  // Preview generated email for selected forwarder
  const previewEmail = useMemo(() => {
    if (!activeBooking || selectedForwarders.length === 0) return null;
    const targetForwarder = selectedForwarders[previewForwarderIndex] || selectedForwarders[0];
    if (!targetForwarder) return null;

    return generateForwarderEmailContent(activeBooking, targetForwarder, {
      requiredSailingDate,
      deadline,
      specialInstructions,
    });
  }, [
    activeBooking,
    selectedForwarders,
    previewForwarderIndex,
    requiredSailingDate,
    deadline,
    specialInstructions,
  ]);

  const isSendingRef = useRef(false);

  // Dispatch handler
  const handleDispatch = async () => {
    if (isSending || isSendingRef.current) return;
    if (!activeBooking) {
      showPillToast.error("Please select a booking request first.", "Notice");
      return;
    }
    if (selectedForwarders.length === 0) {
      showPillToast.error("Please select at least one forwarder.", "Notice");
      return;
    }

    isSendingRef.current = true;
    setIsSending(true);
    setSendProgress({
      current: 0,
      total: selectedForwarders.length,
      forwarderName: "Initializing...",
    });

    try {
      const result = await dispatchMultiForwarderRequests({
        booking: activeBooking,
        forwarders: selectedForwarders,
        requiredSailingDate,
        deadline,
        specialInstructions,
        userId,
        userEmail,
        onProgress: (current, total, forwarderName) => {
          setSendProgress({ current, total, forwarderName });
        },
      });

      if (result.success) {
        setDispatchSuccess({
          total: result.totalDispatched,
          records: result.records,
        });

        showPillToast.build(
          `Dispatched independent requests to ${result.totalDispatched} forwarders with distinct Gmail threads.`,
          "Separate Request Emails Dispatched!",
          activeBooking.reference || activeBooking.movementNumber,
        );

        if (onDispatched) {
          onDispatched(result.records);
        }
      } else {
        showPillToast.error(
          result.errors[0]?.error || "Please check Gmail connection in Settings.",
          "Failed to dispatch forwarder requests",
        );
      }
    } catch (err: unknown) {
      console.error("[MultiForwarderModal] Error dispatching:", err);
      showPillToast.error(
        err instanceof Error ? err.message : "Failed to dispatch requests.",
        "Dispatch Error",
      );
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
      setSendProgress(null);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-full sm:max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden bg-white dark:bg-[#111318] dark:border-white/10 sm:rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 px-6 py-4 bg-slate-50/60 dark:bg-[#111318]">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl border border-slate-900/15 dark:border-white/15 bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-zinc-100">
              <Users className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-[17px] font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                Multi-Forwarder Quote Request Desk
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-slate-900 dark:text-zinc-200">
                  <Sparkles className="size-3" />
                  Independent Threads
                </span>
              </DialogTitle>
              <DialogDescription className="text-[12.5px] text-slate-500 dark:text-zinc-400">
                Send separate quotation emails to multiple forwarders. Each forwarder receives their
                own dedicated message, Gmail thread, and response tracking.
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Content Body */}
        {dispatchSuccess ? (
          /* Success Screen */
          <div className="p-8 text-center space-y-6 overflow-y-auto dark:bg-[#0D1017]">
            <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-xs">
              <CheckCircle2 className="size-8" />
            </div>

            <div>
              <h3 className="text-[19px] font-bold text-slate-900 dark:text-zinc-100">
                Successfully Dispatched to {dispatchSuccess.total} Forwarders
              </h3>
              <p className="mt-1 text-[13.5px] text-slate-600 dark:text-zinc-400 max-w-lg mx-auto">
                Each forwarder has been sent an isolated email with complete booking details. A
                dedicated record and distinct Gmail thread ID has been generated for each:
              </p>
            </div>

            {/* Dispatched Forwarders Card List */}
            <div className="max-w-xl mx-auto space-y-2.5 text-left">
              {dispatchSuccess.records.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#111318] p-3.5"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[13.5px] text-slate-900 dark:text-zinc-100">
                        {rec.forwarderName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 bg-white dark:bg-[#161922] px-2 py-0.5 rounded border border-slate-200 dark:border-white/10">
                        {rec.forwarderEmail}
                      </span>
                    </div>
                    <p className="text-[12px] text-slate-500 dark:text-zinc-400 font-mono">
                      Gmail Thread ID:{" "}
                      <span className="text-slate-900 dark:text-zinc-200 font-semibold">
                        {rec.gmailThreadId}
                      </span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-2.5 py-1 rounded-full">
                    <Check className="size-3" /> Dispatched
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex justify-center gap-3">
              <Button
                type="button"
                onClick={() => {
                  setDispatchSuccess(null);
                  onClose();
                }}
                className="bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 font-semibold px-6"
              >
                Done & View in Desk
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 dark:bg-[#0D1017]">
            {/* Top Booking Details Banner */}
            {activeBooking ? (
              <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-[#111318] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[14px] font-bold text-slate-900 dark:text-zinc-100 bg-white dark:bg-[#161922] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10">
                      {activeBooking.movementNumber || activeBooking.reference}
                    </span>
                    <span className="text-[12px] font-medium text-slate-500 dark:text-zinc-400">
                      Booking Ref:{" "}
                      <strong className="text-slate-800 dark:text-zinc-200">
                        {activeBooking.bookingReference || activeBooking.reference}
                      </strong>
                    </span>
                  </div>

                  {allBookings.length > 1 && (
                    <div className="flex items-center gap-2 text-[12px]">
                      <span className="text-slate-500 dark:text-zinc-400 font-medium">
                        Switch Booking:
                      </span>
                      <LifecycleDropdownSelect
                        value={selectedBookingId}
                        onChange={(val) => setSelectedBookingId(val)}
                        options={allBookings.map((b) => ({
                          value: b.id,
                          label: `${b.movementNumber || b.reference} — ${b.buyerName}`,
                        }))}
                        placeholder="Switch Booking"
                        size="sm"
                        activeColor="teal"
                        triggerClassName="h-8 min-w-[180px]"
                      />
                    </div>
                  )}
                </div>

                {/* Specs Grid */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-[12px] border-t border-slate-200/60 dark:border-white/10 pt-3">
                  <div>
                    <span className="text-slate-400 dark:text-zinc-500 font-medium">
                      Shipper & Origin:
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-zinc-200 line-clamp-1">
                      {activeBooking.supplierName}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300 flex items-center gap-1.5 font-mono">
                      <CountryFlagSvg
                        countryCode={
                          getPortCountryMeta(activeBooking.polCode, activeBooking.polName)
                            .countryCode
                        }
                        size="xs"
                        title={
                          getPortCountryMeta(activeBooking.polCode, activeBooking.polName)
                            .countryName
                        }
                      />
                      <span>{activeBooking.polCode}</span>
                      <span className="text-slate-400 dark:text-zinc-500 truncate">
                        ({activeBooking.polName})
                      </span>
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-zinc-500 font-medium">
                      Consignee & Dest:
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-zinc-200 line-clamp-1">
                      {activeBooking.buyerName}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300 flex items-center gap-1.5 font-mono">
                      <CountryFlagSvg
                        countryCode={
                          getPortCountryMeta(activeBooking.podCode, activeBooking.podName)
                            .countryCode
                        }
                        size="xs"
                        title={
                          getPortCountryMeta(activeBooking.podCode, activeBooking.podName)
                            .countryName
                        }
                      />
                      <span>{activeBooking.podCode}</span>
                      <span className="text-slate-400 dark:text-zinc-500 truncate">
                        ({activeBooking.podName})
                      </span>
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-zinc-500 font-medium">
                      Cargo & Equipment:
                    </span>
                    <p className="font-bold text-slate-900 dark:text-zinc-100">
                      {activeBooking.containerCount}x {activeBooking.containerSize} (
                      {activeBooking.containerType})
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-1">
                      {activeBooking.cargo.description}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400 dark:text-zinc-500 font-medium">
                      Target ETD:
                    </span>
                    <p className="font-semibold text-slate-800 dark:text-zinc-200">
                      {activeBooking.requestedEtd}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      ETA: {activeBooking.estimatedEta || "Standard"}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-4 text-center text-[13px] text-amber-800 dark:text-amber-300">
                Please select a booking to proceed with quotes.
              </div>
            )}

            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-2">
              <button
                type="button"
                onClick={() => setActiveTab("select")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === "select"
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-xs"
                    : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                }`}
              >
                <Users className="size-3.5" />
                Select Forwarders ({selectedForwarderIds.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                disabled={selectedForwarderIds.length === 0}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold rounded-lg transition-colors disabled:opacity-40 cursor-pointer ${
                  activeTab === "preview"
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-xs"
                    : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                }`}
              >
                <Eye className="size-3.5" />
                Preview Personalized Emails
              </button>
            </div>

            {/* TAB 1: Select Forwarders & Settings */}
            {activeTab === "select" && (
              <div className="space-y-4">
                {/* Search and Select-All Bar */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                    <Input
                      type="text"
                      placeholder="Search forwarder by name, email, shipping lines..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-9 pl-9 text-xs dark:bg-[#161922] dark:border-white/10 dark:text-zinc-100"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleToggleAll}
                      className="h-9 text-xs border-slate-200 dark:border-white/15 dark:bg-[#161922] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
                    >
                      {selectedForwarderIds.length === filteredForwarders.length
                        ? "Deselect All"
                        : "Select All Filtered"}
                    </Button>
                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                      Selected:{" "}
                      <strong className="dark:text-zinc-200">{selectedForwarderIds.length}</strong>{" "}
                      of {forwarders.length}
                    </span>
                  </div>
                </div>

                {/* Forwarders Grid / Cards */}
                {isLoadingForwarders ? (
                  <div className="py-8 text-center text-xs text-slate-500 dark:text-zinc-400">
                    Loading forwarder accounts...
                  </div>
                ) : filteredForwarders.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 p-8 text-center text-xs text-slate-500 dark:text-zinc-400">
                    No forwarders match search query.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 max-h-60 overflow-y-auto p-1">
                    {filteredForwarders.map((f) => {
                      const isSelected = selectedForwarderIds.includes(f.id);

                      return (
                        <div
                          key={f.id}
                          onClick={() => handleToggleForwarder(f.id)}
                          className={`cursor-pointer select-none rounded-xl border p-3 transition-all ${
                            isSelected
                              ? "border-slate-900 dark:border-white/50 bg-[#F0F9FA] dark:bg-white/[0.08] shadow-xs"
                              : "border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] hover:border-slate-300 dark:hover:border-white/20"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-bold text-[13px] text-slate-900 dark:text-zinc-100 truncate">
                                {f.name}
                              </h4>
                              <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 truncate">
                                {f.email}
                              </p>
                            </div>
                            <div
                              className={`grid size-5 shrink-0 place-items-center rounded-md border transition-colors ${
                                isSelected
                                  ? "border-slate-900 dark:border-white bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                                  : "border-slate-300 dark:border-white/20 bg-white dark:bg-[#161922]"
                              }`}
                            >
                              {isSelected && <Check className="size-3" />}
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-1 text-[10.5px]">
                            {f.badge && (
                              <span className="rounded bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 font-medium text-slate-600 dark:text-zinc-300">
                                {f.badge}
                              </span>
                            )}
                            {f.shippingLines && f.shippingLines.length > 0 && (
                              <span className="rounded bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 px-1.5 py-0.5 text-slate-600 dark:text-zinc-300 font-mono">
                                {f.shippingLines.slice(0, 2).join(", ")}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Additional Request Parameters */}
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-4 space-y-3">
                  <h4 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <FileText className="size-4 text-slate-900 dark:text-zinc-300" />
                    Quotation Request Parameters
                  </h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                    <div>
                      <Label
                        htmlFor="sailingDate"
                        className="text-xs font-medium text-slate-600 dark:text-zinc-300"
                      >
                        Required Sailing Date
                      </Label>
                      <Input
                        id="sailingDate"
                        type="date"
                        value={requiredSailingDate}
                        onChange={(e) => setRequiredSailingDate(e.target.value)}
                        className="mt-1 h-8.5 text-xs dark:bg-[#161922] dark:border-white/10 dark:text-zinc-100 dark:[color-scheme:dark]"
                      />
                    </div>

                    <div>
                      <LifecycleDropdownSelect
                        label="Quote Submission Deadline"
                        value={deadline}
                        onChange={(val) => setDeadline(val)}
                        options={[
                          { value: "Within 12 hours", label: "Within 12 hours (Urgent)" },
                          { value: "Within 24 hours", label: "Within 24 hours (Standard)" },
                          { value: "Within 48 hours", label: "Within 48 hours" },
                          { value: "End of Business Today", label: "End of Business Today" },
                        ]}
                        placeholder="Select Deadline"
                        size="sm"
                        activeColor="teal"
                        triggerClassName="h-9 w-full text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <Label
                      htmlFor="specialInstructions"
                      className="text-xs font-medium text-slate-600 dark:text-zinc-300"
                    >
                      Special Instructions / Remarks for Forwarders (Optional)
                    </Label>
                    <Input
                      id="specialInstructions"
                      type="text"
                      placeholder="e.g. Direct vessel preferred, 14 free days required, hazardous cert available..."
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      className="mt-1 h-8.5 text-xs dark:bg-[#161922] dark:border-white/10 dark:text-zinc-100"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Email Preview */}
            {activeTab === "preview" && previewEmail && (
              <div className="space-y-4">
                {/* Forwarder Selector for Preview */}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-[#111318] p-2.5 border border-slate-200 dark:border-white/10">
                  <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                    Previewing email for recipient:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedForwarders.map((f, idx) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPreviewForwarderIndex(idx)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          previewForwarderIndex === idx
                            ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-xs"
                            : "bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Email Mock Display */}
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] shadow-xs overflow-hidden">
                  <div className="border-b border-slate-100 dark:border-white/10 bg-slate-50/80 dark:bg-[#161922] p-3 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-400 dark:text-zinc-500 w-16">
                        To:
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-zinc-100">
                        {selectedForwarders[previewForwarderIndex]?.name} &lt;
                        {selectedForwarders[previewForwarderIndex]?.email}&gt;
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-400 dark:text-zinc-500 w-16">
                        Subject:
                      </span>
                      <span className="font-bold text-slate-800 dark:text-zinc-200">
                        {previewEmail.subject}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                      <span className="font-semibold text-slate-400 dark:text-zinc-500 w-16">
                        Mode:
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        ✓ Independent Gmail Message & Thread (No CC/BCC shared)
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-white dark:bg-[#0D1017]">
                    <div
                      className="border border-slate-100 dark:border-white/10 rounded-lg overflow-hidden bg-white text-slate-900"
                      dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(previewEmail.bodyHtml) }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Controls */}
        {!dispatchSuccess && (
          <DialogFooter className="border-t border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#111318] px-6 py-3.5 sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
              <Mail className="size-3.5 text-slate-900 dark:text-zinc-300" />
              <span>
                {selectedForwarders.length === 0
                  ? "Select forwarders to enable sending"
                  : `${selectedForwarders.length} separate email(s) will be generated`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={isSending}
                className="border-slate-200 dark:border-white/15 dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/[0.08]"
              >
                Cancel
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={handleDispatch}
                disabled={isSending || selectedForwarders.length === 0 || !activeBooking}
                className="bg-slate-950 font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 gap-1.5 shadow-xs"
              >
                <Send className={`size-3.5 ${isSending ? "animate-spin" : ""}`} />
                {isSending
                  ? sendProgress
                    ? `Sending (${sendProgress.current}/${sendProgress.total})...`
                    : "Dispatching Requests..."
                  : `Send to ${selectedForwarders.length} Forwarder${selectedForwarders.length === 1 ? "" : "s"}`}
              </Button>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
