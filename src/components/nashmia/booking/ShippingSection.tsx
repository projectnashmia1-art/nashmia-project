import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  HelpCircle,
  Info,
  MessageSquareQuote,
  Receipt,
  Search,
  Send,
  X,
} from "lucide-react";
import {
  RATE_CARDS,
  type ShippingLine,
  type BookingAgent,
  type RateCard,
  type Port,
  type ContainerSize,
  type FreightRateMode,
} from "@/lib/booking-data";
import type { FullRateCardRecord } from "@/types/rate-card.types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useVerticalSwipeGesture } from "@/hooks/use-vertical-swipe-gesture";

interface ShippingSectionProps {
  shippingLine?: ShippingLine | null;
  onSelectShippingLine?: (line: ShippingLine) => void;
  bookingAgent: BookingAgent | null;
  onSelectBookingAgent: (agent: BookingAgent) => void;
  selectedBookingAgents?: BookingAgent[];
  onSelectBookingAgents?: (agents: BookingAgent[]) => void;
  pol: Port | null;
  pod: Port | null;
  containerSize: ContainerSize;
  matchedRate: RateCard | null;
  rateMode?: FreightRateMode;
  onChangeRateMode?: (mode: FreightRateMode) => void;
  onSelectRateMode?: (mode: FreightRateMode) => void;
  customRate?: number | null;
  onChangeCustomRate?: (rate: number | null) => void;
  currency?: string;
  onChangeCurrency?: (curr: string) => void;
  quantity?: number;
  availableShippingLines?: ShippingLine[];
  availableBookingAgents?: BookingAgent[];
  availableRateCards?: FullRateCardRecord[];
  errors?: {
    shippingLine?: string;
    bookingAgent?: string;
    rate?: string;
  };
}

export function ShippingSection({
  bookingAgent,
  onSelectBookingAgent,
  selectedBookingAgents,
  onSelectBookingAgents,
  pol,
  pod,
  containerSize,
  matchedRate,
  rateMode = "AGREED_RATE",
  onChangeRateMode,
  onSelectRateMode,
  customRate = null,
  onChangeCustomRate,
  currency = "USD",
  onChangeCurrency,
  quantity = 1,
  availableBookingAgents = [],
  availableRateCards = [],
  errors,
}: ShippingSectionProps) {
  const [agentOpen, setAgentOpen] = useState(false);
  const [agentSearch, setAgentSearch] = useState("");
  const [rateDirectoryOpen, setRateDirectoryOpen] = useState(false);
  const [isEditingCustomRate, setIsEditingCustomRate] = useState(false);
  const [customRateInput, setCustomRateInput] = useState<string>(
    customRate ? String(customRate) : "",
  );

  const effectiveRate =
    customRate !== null && customRate !== undefined
      ? customRate
      : matchedRate?.ratePerContainer || 0;

  const totalCalculatedFreight = effectiveRate * quantity;

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const rateBackdropRef = useRef<HTMLDivElement>(null);
  const handleRateDragProgress = useCallback((progress: number) => {
    const el = rateBackdropRef.current;
    if (!el) return;
    if (progress <= 0) {
      el.style.transition = "opacity 220ms ease-out";
      el.style.opacity = "";
    } else if (progress >= 1) {
      el.style.transition = "opacity 180ms ease-out";
      el.style.opacity = "0";
    } else {
      el.style.transition = "none";
      el.style.opacity = String(Math.max(0.08, 1 - progress * 0.92));
    }
  }, []);

  const { setElementRef: setRateSheetRef, setHandleRef: setRateHandleRef } =
    useVerticalSwipeGesture<HTMLDivElement>({
      onDismiss: () => setRateDirectoryOpen(false),
      enabled: isMobileViewport && rateDirectoryOpen,
      onDragProgress: handleRateDragProgress,
    });

  const agentRef = useRef<HTMLDivElement>(null);

  const handleRateModeToggle = (mode: FreightRateMode) => {
    onChangeRateMode?.(mode);
    onSelectRateMode?.(mode);
  };

  const handleApplyCustomRate = () => {
    const parsed = parseFloat(customRateInput);
    if (!isNaN(parsed) && parsed >= 0) {
      onChangeCustomRate?.(parsed);
      setIsEditingCustomRate(false);
    } else if (customRateInput.trim() === "") {
      onChangeCustomRate?.(null);
      setIsEditingCustomRate(false);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (agentRef.current && !agentRef.current.contains(event.target as Node)) {
        setAgentOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const agentsList = availableBookingAgents;

  // Resolved list of selected agents
  const selectedAgents: BookingAgent[] = useMemo(() => {
    if (selectedBookingAgents && selectedBookingAgents.length > 0) {
      return selectedBookingAgents;
    }
    return bookingAgent ? [bookingAgent] : [];
  }, [selectedBookingAgents, bookingAgent]);

  const filteredAgents = agentsList.filter(
    (a) =>
      a.name.toLowerCase().includes(agentSearch.toLowerCase()) ||
      (a.code && a.code.toLowerCase().includes(agentSearch.toLowerCase())) ||
      (a.contractTier && a.contractTier.toLowerCase().includes(agentSearch.toLowerCase())) ||
      (a.email && a.email.toLowerCase().includes(agentSearch.toLowerCase())),
  );

  const handleToggleAgent = (agent: BookingAgent) => {
    const isSelected = selectedAgents.some((a) => a.id === agent.id);
    let next: BookingAgent[];
    if (isSelected) {
      next = selectedAgents.filter((a) => a.id !== agent.id);
    } else {
      next = [...selectedAgents, agent];
    }
    if (onSelectBookingAgents) {
      onSelectBookingAgents(next);
    }
    if (next.length > 0) {
      onSelectBookingAgent(next[0]);
    }
  };

  const handleRemoveAgent = (agentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = selectedAgents.filter((a) => a.id !== agentId);
    if (onSelectBookingAgents) {
      onSelectBookingAgents(next);
    }
    if (next.length > 0) {
      onSelectBookingAgent(next[0]);
    }
  };

  const handleSelectAllAgents = () => {
    if (onSelectBookingAgents) {
      onSelectBookingAgents(agentsList);
    }
    if (agentsList.length > 0) {
      onSelectBookingAgent(agentsList[0]);
    }
  };

  const handleClearAgents = () => {
    if (onSelectBookingAgents) {
      onSelectBookingAgents([]);
    }
  };

  return (
    <section
      id="section-shipping"
      className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-8 shadow-2xs transition-colors hover:border-slate-300/90 dark:hover:border-white/15"
    >
      {/* Section Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold text-white dark:text-zinc-100 tabular-nums">
              03
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-100 sm:text-2xl">
              Shipping Details
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
            Select the booking partner and forwarders for freight procurement.
          </p>
        </div>
        <span className="hidden rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400 sm:inline-block">
          Approved Rate Cards
        </span>
      </div>

      {/* Forwarder / Booking Agent */}
      <div className="space-y-6">
        {/* BOOKING AGENT / FORWARDER */}
        <div className="space-y-2" ref={agentRef}>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              Booking Agents / Forwarders{" "}
              <span className="text-rose-500 dark:text-rose-400">*</span>
            </label>
            {selectedAgents.length > 0 && (
              <span className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-zinc-300 tabular-nums">
                {selectedAgents.length === 1
                  ? selectedAgents[0].contractTier || "1 Forwarder"
                  : `${selectedAgents.length} Forwarders Selected`}
              </span>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAgentOpen((prev) => !prev);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl border bg-white dark:bg-[#161922] px-4 py-3.5 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 cursor-pointer",
                agentOpen
                  ? "border-slate-950 dark:border-white/30 ring-2 ring-slate-950/10 dark:ring-white/10"
                  : "border-slate-200/90 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20",
                errors?.bookingAgent &&
                  selectedAgents.length === 0 &&
                  "border-rose-400 dark:border-rose-500/60 bg-rose-50/30 dark:bg-rose-500/10",
              )}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-950 dark:text-zinc-100">
                  <Send className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  {selectedAgents.length === 0 ? (
                    <span className="text-slate-400 dark:text-zinc-500">
                      Select booking agents / forwarders...
                    </span>
                  ) : selectedAgents.length === 1 ? (
                    <div>
                      <p className="font-semibold text-slate-950 dark:text-zinc-100 truncate">
                        {selectedAgents[0].name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                        {selectedAgents[0].contractTier || "Booking Agent"}
                        {selectedAgents[0].code ? ` • ${selectedAgents[0].code}` : ""}
                        {selectedAgents[0].email ? ` • ${selectedAgents[0].email}` : ""}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-semibold text-slate-950 dark:text-zinc-100 truncate tabular-nums">
                        {selectedAgents.length} Forwarders Selected
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-zinc-400 truncate font-medium">
                        {selectedAgents.map((a) => a.name).join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-slate-400 dark:text-zinc-500 transition-transform duration-200 ml-2",
                  agentOpen && "rotate-180 text-slate-950 dark:text-zinc-100",
                )}
              />
            </button>

            {/* Selected chips row when multiple forwarders are selected */}
            {selectedAgents.length > 1 && (
              <div className="mt-2 flex flex-wrap gap-1.5 animate-in fade-in">
                {selectedAgents.map((agent) => (
                  <span
                    key={agent.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-slate-800 dark:text-zinc-200"
                  >
                    <span className="font-semibold text-slate-950 dark:text-zinc-100">
                      {agent.name}
                    </span>
                    {agent.email && (
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                        ({agent.email})
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleRemoveAgent(agent.id, e)}
                      className="ml-0.5 rounded-full p-0.5 text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                      title={`Remove ${agent.name}`}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {errors?.bookingAgent && selectedAgents.length === 0 && (
              <p className="mt-1 text-[11px] font-medium text-rose-500 dark:text-rose-400">
                {errors.bookingAgent}
              </p>
            )}

            {agentOpen && (
              <div className="absolute z-30 mt-2 max-h-80 w-full overflow-hidden rounded-2xl border border-slate-200/90 dark:border-white/12 bg-white dark:bg-[#14171F] p-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] animate-in fade-in zoom-in-95">
                {/* Search & Quick Multi-Select Actions */}
                <div className="mb-2 space-y-2 px-1">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-2.5 size-3.5 text-slate-400 dark:text-zinc-500" />
                    <input
                      type="text"
                      value={agentSearch}
                      onChange={(e) => setAgentSearch(e.target.value)}
                      placeholder="Search forwarder name, email, code..."
                      className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] py-2 pl-9 pr-3 text-xs text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none"
                      autoFocus
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 pt-0.5">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300 tabular-nums">
                      {selectedAgents.length} of {agentsList.length} forwarders selected
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSelectAllAgents}
                        className="text-slate-950 dark:text-zinc-100 hover:underline font-semibold cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-slate-300 dark:text-zinc-600">|</span>
                      <button
                        type="button"
                        onClick={handleClearAgents}
                        className="text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                  {filteredAgents.map((agent) => {
                    const isSelected = selectedAgents.some((a) => a.id === agent.id);
                    return (
                      <button
                        key={agent.id}
                        type="button"
                        onClick={() => handleToggleAgent(agent)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer",
                          isSelected
                            ? "bg-slate-50 dark:bg-white/[0.08] font-semibold text-slate-950 dark:text-white border border-slate-300 dark:border-white/25"
                            : "border border-transparent",
                        )}
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-950 dark:text-zinc-100 truncate">
                              {agent.name}
                            </span>
                            {agent.code && (
                              <span className="shrink-0 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-zinc-400 tabular-nums">
                                {agent.code}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                            <span className="truncate">{agent.contractTier}</span>
                            {agent.email && (
                              <>
                                <span>•</span>
                                <span className="truncate font-mono text-[10.5px] text-slate-500 dark:text-zinc-400">
                                  {agent.email}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Checkbox indicator */}
                        <div
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                            isSelected
                              ? "border-slate-950 dark:border-white bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                              : "border-slate-300 dark:border-white/20 bg-white dark:bg-[#161922]",
                          )}
                        >
                          {isSelected && <Check className="size-3.5 stroke-[2.5]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Dropdown Footer Done Button */}
                <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between px-1">
                  <span className="text-[10.5px] text-slate-400 dark:text-zinc-500">
                    Emails will be sent to all selected forwarders
                  </span>
                  <button
                    type="button"
                    onClick={() => setAgentOpen(false)}
                    className="rounded-lg bg-slate-950 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors tabular-nums cursor-pointer"
                  >
                    Done ({selectedAgents.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FREIGHT RATE PROCUREMENT SECTION & MODE SWITCH */}
      <div className="mt-8 border-t border-slate-100 dark:border-white/[0.06] pt-6">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                Freight Rate Mode
              </span>
              <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-zinc-300">
                {rateMode === "ASKING_RATE" ? "Asking Rate Mode" : "Agreed Commercial Rate"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              {rateMode === "ASKING_RATE"
                ? "Solicit live freight rate quotations directly from the selected forwarder(s)."
                : "Apply negotiated contractual rate card or specify agreed container freight."}
            </p>
          </div>

          {/* Minimal Segmented Toggle */}
          <div className="relative z-10 inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleRateModeToggle("ASKING_RATE")}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer select-none",
                rateMode === "ASKING_RATE"
                  ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
              )}
            >
              <HelpCircle className="size-3.5" />
              <span>Asking Rate</span>
            </button>
            <button
              type="button"
              onClick={() => handleRateModeToggle("AGREED_RATE")}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer select-none",
                rateMode === "AGREED_RATE"
                  ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
              )}
            >
              <Receipt className="size-3.5" />
              <span>Agreed Freight Rate</span>
            </button>
          </div>
        </div>

        {/* ASKING RATE MODE VIEW */}
        {rateMode === "ASKING_RATE" && (
          <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] p-5 shadow-2xs animate-in fade-in duration-200">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-white/[0.06] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100">
                  <MessageSquareQuote className="size-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-zinc-100">
                    Forwarder Quotation Request
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Direct Rate Inquiry & Space Verification
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                <span className="size-1.5 rounded-full bg-slate-950 dark:bg-white" />
                Asking Rate Mode
              </span>
            </div>

            {/* Small required message banner */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5 text-xs text-slate-700 dark:text-zinc-300">
              <Info className="size-4 shrink-0 text-slate-950 dark:text-zinc-100 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-950 dark:text-zinc-100">
                  The freight forwarder will be asked to provide the freight rate.
                </p>
                <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Agreed freight rate input fields are hidden. When this booking request is sent, an
                  email will automatically be generated asking the forwarder for their best freight
                  quotation along with schedule and space confirmation.
                </p>
              </div>
            </div>

            {/* Relevant booking inquiry details summary */}
            <div className="mt-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-2.5">
                Quotation Requirements Requested in Forwarder Email:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-2.5">
                  <CheckCircle2 className="size-4 text-slate-950 dark:text-zinc-200 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-950 dark:text-zinc-100">
                      Freight Rate
                    </span>
                    <p className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                      Per-container ocean freight
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-2.5">
                  <CheckCircle2 className="size-4 text-slate-950 dark:text-zinc-200 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-950 dark:text-zinc-100">
                      Currency
                    </span>
                    <p className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                      USD, EUR, GBP quotation
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-2.5">
                  <CheckCircle2 className="size-4 text-slate-950 dark:text-zinc-200 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-950 dark:text-zinc-100">
                      Space Availability
                    </span>
                    <p className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                      Carrier slot allocation
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-2.5">
                  <CheckCircle2 className="size-4 text-slate-950 dark:text-zinc-200 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-950 dark:text-zinc-100">
                      ETD & ETA Schedule
                    </span>
                    <p className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                      Departure & arrival dates
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-2.5">
                  <CheckCircle2 className="size-4 text-slate-950 dark:text-zinc-200 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-950 dark:text-zinc-100">
                      Transit Time
                    </span>
                    <p className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                      Estimated transit duration
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-2.5">
                  <CheckCircle2 className="size-4 text-slate-950 dark:text-zinc-200 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-950 dark:text-zinc-100">
                      Additional Charges & Validity
                    </span>
                    <p className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                      THC, surcharges & validity
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* AGREED FREIGHT RATE MODE VIEW */}
        {rateMode === "AGREED_RATE" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {matchedRate ? (
              <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#161922] p-5 shadow-2xs transition-colors">
                {/* Top Bar with Status Tag */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-white/[0.06] pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100">
                      <Receipt className="size-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-zinc-100">
                        Agreed Freight Rate
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Commercial Rate Card Agreement
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2.5 py-1 text-[11px] font-semibold text-slate-950 dark:text-zinc-100">
                      <span className="size-1.5 rounded-full bg-slate-950 dark:bg-emerald-400" />
                      Rate matched
                    </span>
                    <span className="text-xs text-slate-400 dark:text-zinc-500 tabular-nums">
                      Valid to {matchedRate.validUntil}
                    </span>
                  </div>
                </div>

                {/* Rate Value & Details */}
                <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tracking-tight text-slate-950 dark:text-zinc-100 sm:text-4xl tabular-nums">
                        ${(customRate ?? matchedRate.ratePerContainer).toLocaleString()}
                      </span>
                      <span className="text-xs font-medium uppercase text-slate-500 dark:text-zinc-400">
                        {currency} / container
                      </span>
                      {quantity > 1 && (
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300 tabular-nums">
                          (Total: ${totalCalculatedFreight.toLocaleString()} {currency})
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-600 dark:text-zinc-300">
                      {matchedRate.agentName} • {pol?.name ?? matchedRate.polCode} →{" "}
                      {pod?.name ?? matchedRate.podCode} • {containerSize}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                      Card: {matchedRate.cardName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-end">
                    {/* Currency selection */}
                    <div className="flex items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] p-1">
                      {["USD", "EUR", "GBP"].map((curr) => (
                        <button
                          key={curr}
                          type="button"
                          onClick={() => onChangeCurrency?.(curr)}
                          className={cn(
                            "rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer",
                            currency === curr
                              ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                              : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                          )}
                        >
                          {curr}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setRateDirectoryOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white cursor-pointer"
                    >
                      <FileSpreadsheet className="size-3.5 text-slate-700 dark:text-zinc-300" />
                      <span>View Rate Schedule</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#161922] p-5 transition-colors">
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-950 dark:text-zinc-100">
                      <AlertCircle className="size-4.5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-950 dark:text-zinc-100 tabular-nums">
                        {customRate
                          ? `Agreed Rate: $${customRate} ${currency}/container`
                          : "No active rate card found"}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {customRate
                          ? `Custom agreed freight rate applied for ${containerSize} container.`
                          : bookingAgent && pol && pod
                            ? `No negotiated monthly rate for ${bookingAgent.name} on ${pol.code} → ${pod.code} (${containerSize}). You can specify a custom agreed rate or review cards.`
                            : "Select booking agent, origin, destination, and container size to match rate."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Enter Custom Agreed Rate */}
                    {isEditingCustomRate ? (
                      <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111318] p-1">
                        <span className="pl-2 text-xs font-bold text-slate-500 dark:text-zinc-400">
                          $
                        </span>
                        <input
                          type="number"
                          placeholder="Rate"
                          value={customRateInput}
                          onChange={(e) => setCustomRateInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleApplyCustomRate();
                            }
                          }}
                          className="w-20 rounded-md bg-white dark:bg-[#161922] px-2 py-1 text-xs font-semibold text-slate-950 dark:text-zinc-100 focus:outline-none tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCustomRate}
                          className="rounded-md bg-slate-950 dark:bg-white px-2.5 py-1 text-[11px] font-bold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
                        >
                          Set
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingCustomRate(false)}
                          className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsEditingCustomRate(true)}
                        className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white cursor-pointer"
                      >
                        {customRate ? "Edit Rate" : "Enter Agreed Rate"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setRateDirectoryOpen(true)}
                      className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-3.5 py-2 text-xs font-semibold text-slate-950 dark:text-zinc-100 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
                    >
                      Review Rate Cards
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RATE CARDS MODAL / DIRECTORY VIEWER */}
      {rateDirectoryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRateDirectoryOpen(false);
          }}
        >
          <div
            ref={rateBackdropRef}
            className="fixed inset-0 bg-black/50 dark:bg-black/75 animate-modal-backdrop"
            onClick={() => setRateDirectoryOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={setRateSheetRef}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-2xl max-h-[92dvh] sm:max-h-[90vh] rounded-t-[28px] rounded-b-none sm:rounded-2xl border-t sm:border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] px-5 pt-2 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] animate-sheet-mobile sm:animate-modal-card outline-none overflow-y-auto overscroll-y-contain"
          >
            {/* Mobile Tactile Drag Handle */}
            <div
              ref={setRateHandleRef}
              data-swipe-handle="true"
              className="group mx-auto mb-1.5 flex h-8 w-full cursor-grab touch-none items-center justify-center pt-1.5 pb-1 sm:hidden active:cursor-grabbing select-none"
              aria-label="Drag down to dismiss"
            >
              <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-zinc-600 transition-[width,background-color] duration-150 group-hover:bg-slate-400 group-active:w-14" />
            </div>

            <div
              data-sheet-header="true"
              className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-4"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100">
                  <Receipt className="size-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-zinc-100">
                    Active Monthly Rate Cards
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Approved contracts for Nashmia Industries freight procurement
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRateDirectoryOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="size-4.5" />
              </button>
            </div>

            <div className="mt-4 max-h-80 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
              {(availableRateCards.length > 0
                ? availableRateCards.filter((r) => r.status !== "Inactive")
                : RATE_CARDS
              ).length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] p-8 text-center">
                  <Receipt className="mx-auto size-8 text-slate-300 dark:text-zinc-600 mb-2" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                    No Rate Cards Configured
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1 max-w-sm mx-auto">
                    Live rates will be quoted directly by selected forwarders upon booking
                    submission.
                  </p>
                </div>
              ) : (
                (availableRateCards.length > 0
                  ? availableRateCards.filter((r) => r.status !== "Inactive")
                  : RATE_CARDS
                ).map((card, idx) => {
                  const isFull = "base_rate" in card || "load_point" in card;
                  const fwdName = isFull
                    ? (card as FullRateCardRecord).forwarders?.company_name ||
                      (card as FullRateCardRecord).forwarders?.contact_person ||
                      "Forwarder"
                    : (card as RateCard).agentName;
                  const pickupLoc = isFull
                    ? (card as FullRateCardRecord).load_point || (card as FullRateCardRecord).origin
                    : `${(card as RateCard).polCode} → ${(card as RateCard).podCode}`;
                  const rateVal = isFull
                    ? (card as FullRateCardRecord).base_rate ||
                      (card as FullRateCardRecord).rate ||
                      0
                    : (card as RateCard).ratePerContainer;
                  const cardCurr = isFull
                    ? (card as FullRateCardRecord).currency || "USD"
                    : (card as RateCard).currency || "USD";
                  const validDate = isFull
                    ? (card as FullRateCardRecord).valid_until
                    : (card as RateCard).validUntil;
                  const cSize = isFull
                    ? (card as FullRateCardRecord).container_size || "40HC"
                    : (card as RateCard).size;

                  const isMatched =
                    matchedRate &&
                    (matchedRate.ratePerContainer === rateVal || matchedRate.agentName === fwdName);

                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        onChangeCustomRate?.(rateVal);
                        onChangeCurrency?.(cardCurr);
                        setRateDirectoryOpen(false);
                        toast.success(
                          `Applied Rate Card: $${rateVal.toLocaleString()} (${fwdName})`,
                        );
                      }}
                      className={cn(
                        "flex items-center justify-between rounded-xl border p-3.5 text-xs transition-colors cursor-pointer",
                        isMatched
                          ? "border-slate-950 dark:border-white bg-slate-50/70 dark:bg-white/[0.08] ring-1 ring-slate-950 dark:ring-white/60 font-semibold"
                          : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:border-slate-300 dark:hover:border-white/25",
                      )}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-950 dark:text-zinc-100">
                            {fwdName}
                          </span>
                          <span className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-1.5 py-0.5 text-[10px] text-slate-700 dark:text-zinc-300 font-medium tabular-nums">
                            {cSize}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Pickup:{" "}
                          <strong className="text-slate-700 dark:text-zinc-200">{pickupLoc}</strong>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-bold text-slate-950 dark:text-zinc-100 tabular-nums">
                          {cardCurr === "USD" ? "$" : `${cardCurr} `}
                          {rateVal.toLocaleString()}
                        </span>
                        {validDate && (
                          <p className="text-[10px] text-slate-400 dark:text-zinc-500 tabular-nums">
                            Valid to {validDate}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 dark:border-white/[0.06] pt-4">
              <button
                type="button"
                onClick={() => setRateDirectoryOpen(false)}
                className="rounded-lg bg-slate-950 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 transition-colors hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                Close Rate Cards
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
