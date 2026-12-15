import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  Loader2,
  Receipt,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type {
  BuyerAccount,
  SupplierVendor,
  Port,
  ShippingLine,
  BookingAgent,
  RateCard,
  ContainerSize,
} from "@/lib/booking-data";
import { cn } from "@/lib/utils";
import { useVerticalSwipeGesture } from "@/hooks/use-vertical-swipe-gesture";

interface SubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  reference: string;
  buyer: BuyerAccount | null;
  supplier: SupplierVendor | null;
  pol: Port | null;
  pod: Port | null;
  shippingLine: ShippingLine | null;
  bookingAgent: BookingAgent | null;
  containerSize: ContainerSize;
  quantity: number;
  loadingDate: string;
  matchedRate: RateCard | null;
  onReset: () => void;
  onViewMovement: () => void;
}

const STAGES = [
  "Creating Movement Record",
  "Generating Immutable Reference",
  "Matching Commercial Rate Card",
  "Preparing Booking Request EDI",
  "Booking Created Successfully",
];

export function SubmissionModal({
  isOpen,
  onClose,
  reference,
  buyer,
  supplier,
  pol,
  pod,
  shippingLine,
  bookingAgent,
  containerSize,
  quantity,
  loadingDate,
  matchedRate,
  onReset,
  onViewMovement,
}: SubmissionModalProps) {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStageIndex(0);
      setIsCompleted(false);
      return;
    }

    // Step through the processing stages
    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step < STAGES.length - 1) {
        setCurrentStageIndex(step);
      } else {
        setCurrentStageIndex(STAGES.length - 1);
        setIsCompleted(true);
        clearInterval(interval);
      }
    }, 450);

    return () => clearInterval(interval);
  }, [isOpen]);

  // Lock body scroll while modal is visible
  useEffect(() => {
    if (!isOpen) return;
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, [isOpen]);

  // Keyboard shortcut: Escape to close modal when completed
  useEffect(() => {
    if (!isOpen || !isCompleted) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, isCompleted, onClose]);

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

  const backdropRef = useRef<HTMLDivElement>(null);
  const handleDragProgress = useCallback((progress: number) => {
    const el = backdropRef.current;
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

  const { setElementRef, setHandleRef } = useVerticalSwipeGesture<HTMLDivElement>({
    onDismiss: onClose,
    enabled: isMobileViewport && isOpen && isCompleted,
    onDragProgress: handleDragProgress,
  });

  if (!isOpen) return null;
  if (typeof document === "undefined") return null;

  const handleCopyRef = () => {
    navigator.clipboard.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalFreight = matchedRate ? matchedRate.ratePerContainer * quantity : 0;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      {/* Clean Minimal Backdrop */}
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-black/50 dark:bg-black/75 animate-modal-backdrop"
        onClick={() => {
          if (isCompleted) onClose();
        }}
        aria-hidden="true"
      />
      <div
        ref={setElementRef}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative z-10 w-full max-w-lg bg-white dark:bg-[#111318] border-t sm:border border-slate-200/90 dark:border-white/10 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] transition-shadow overscroll-y-contain outline-none",
          // Mobile bottom sheet
          "max-h-[92dvh] rounded-t-[28px] rounded-b-none px-5 pt-2 pb-[max(1.75rem,env(safe-area-inset-bottom))] overflow-y-auto overflow-x-hidden animate-sheet-mobile",
          // Desktop & Tablet centered dialog
          "sm:animate-modal-card sm:rounded-2xl sm:p-7",
        )}
      >
        {/* Mobile Drag Handle */}
        <div
          ref={setHandleRef}
          data-swipe-handle={isCompleted ? "true" : undefined}
          className={cn(
            "mx-auto mb-2 flex h-7 w-full items-center justify-center pt-1.5 pb-1 sm:hidden shrink-0 select-none",
            isCompleted
              ? "cursor-grab active:cursor-grabbing touch-none"
              : "opacity-40 pointer-events-none",
          )}
          aria-hidden={!isCompleted}
        >
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-zinc-600" />
        </div>

        {/* Processing State */}
        {!isCompleted ? (
          <div className="space-y-5 text-center py-4">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922]">
              <Loader2 className="size-7 text-slate-950 dark:text-zinc-100 animate-spin" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold tracking-tight text-slate-950 dark:text-zinc-100">
                Processing Booking Request
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Registering container movement in Nashmia Logistics Platform
              </p>
            </div>

            {/* Stages Sequence */}
            <div className="space-y-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-4 text-left">
              {STAGES.slice(0, 4).map((stage, idx) => {
                const isPast = currentStageIndex > idx;
                const isCurrent = currentStageIndex === idx;

                return (
                  <div key={stage} className="flex items-center gap-3 text-xs">
                    <div
                      className={cn(
                        "flex size-5 items-center justify-center rounded-md text-[10px] font-semibold tabular-nums transition-colors",
                        isPast && "bg-slate-950 dark:bg-white text-white dark:text-slate-950",
                        isCurrent &&
                          "border-2 border-slate-950 dark:border-white bg-white dark:bg-[#111318] text-slate-950 dark:text-zinc-100",
                        !isPast &&
                          !isCurrent &&
                          "border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-400 dark:text-zinc-500",
                      )}
                    >
                      {isPast ? <Check className="size-3 stroke-[2.5]" /> : idx + 1}
                    </div>
                    <span
                      className={cn(
                        "transition-colors",
                        isPast && "text-slate-700 dark:text-zinc-300 font-medium",
                        isCurrent && "text-slate-950 dark:text-zinc-100 font-semibold",
                        !isPast && !isCurrent && "text-slate-400 dark:text-zinc-500",
                      )}
                    >
                      {stage}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Completed Success State */
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Header Badge */}
            <div className="text-center space-y-1.5">
              <div className="mx-auto flex size-13 items-center justify-center rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                <CheckCircle2 className="size-6 stroke-[2]" />
              </div>
              <h3 className="text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-100">
                Booking Created
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Movement successfully initialized and prepared for forwarder transmission.
              </p>
            </div>

            {/* Reference & Status Bar */}
            <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Generated Movement Ref
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-lg font-bold font-mono tabular-nums tracking-tight text-slate-950 dark:text-zinc-100">
                      {reference}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyRef}
                      className="rounded-md p-1 text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 block">
                    Status
                  </span>
                  <span className="mt-1 inline-flex items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-2.5 py-0.5 text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    Booking Requested
                  </span>
                </div>
              </div>
            </div>

            {/* Summary Highlights */}
            <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-4 text-xs space-y-2">
              <div className="flex justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                <span className="text-slate-500 dark:text-zinc-400">Buyer</span>
                <span className="font-semibold text-slate-950 dark:text-zinc-100">
                  {buyer?.name || buyer?.company || "Direct Buyer"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                <span className="text-slate-500 dark:text-zinc-400">Pickup Supplier</span>
                <span className="font-semibold text-slate-950 dark:text-zinc-100">
                  {supplier?.name || "Direct Supplier"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                <span className="text-slate-500 dark:text-zinc-400">Load Point</span>
                <span className="font-semibold text-slate-950 dark:text-zinc-100">
                  {supplier?.loadPoint || supplier?.city || "Supplier Hub"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                <span className="text-slate-500 dark:text-zinc-400">Route &amp; Carrier</span>
                <span className="font-semibold text-slate-950 dark:text-zinc-100">
                  {pol?.code || "POL"} → {pod?.code || "POD"} ·{" "}
                  {shippingLine?.name || "Ocean Carrier"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 dark:border-white/[0.06] pb-1.5">
                <span className="text-slate-500 dark:text-zinc-400">Equipment</span>
                <span className="font-semibold tabular-nums text-slate-950 dark:text-zinc-100">
                  {containerSize} × {quantity}
                </span>
              </div>
              <div className="flex justify-between pt-0.5">
                <span className="text-slate-500 dark:text-zinc-400">Agreed Rate</span>
                <span className="font-bold tabular-nums text-slate-950 dark:text-zinc-100">
                  {totalFreight > 0 ? `$${totalFreight.toLocaleString()} USD` : "Pending Quote"}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onViewMovement}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 dark:bg-white text-[13px] font-semibold text-white dark:text-slate-950 transition-colors hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                <span>View Movement</span>
                <ArrowRight className="size-4" />
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onReset}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Create Another</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <FileCheck2 className="size-3.5" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
