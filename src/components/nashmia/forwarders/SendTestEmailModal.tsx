import { useState, useEffect, useRef, useCallback } from "react";
import { Mail, Send, X } from "lucide-react";
import { ForwarderAccount } from "@/lib/forwarders-data";
import { toast } from "sonner";
import { useSwipeToDismiss } from "@/hooks/use-swipe-to-dismiss";
import { cn } from "@/lib/utils";

interface SendTestEmailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  forwarder: ForwarderAccount | null;
}

export function SendTestEmailModal({ open, onOpenChange, forwarder }: SendTestEmailModalProps) {
  const [subject, setSubject] = useState(
    "[NASHMIA LOGISTICS] Booking Inquiry & Rate Verification - Nashmia Industries",
  );
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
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

  const { setElementRef, setHandleRef } = useSwipeToDismiss<HTMLDivElement>({
    direction: "down",
    onDismiss: () => onOpenChange(false),
    enabled: isMobile && open,
    onDragProgress: handleDragProgress,
  });

  useEffect(() => {
    if (forwarder) {
      setMessage(
        `Dear ${forwarder.contactPerson || "Booking Team"},\n\nThis is a test communication dispatch from the Nashmia Logistics Platform to verify operational email deliverability and active rate card sync for upcoming ocean container dispatches.\n\nCarrier Alliance: ${forwarder.shippingLines.join(", ")}\nAgent Code: ${forwarder.code}\n\nBest regards,\nNashmia Freight Operations`,
      );
    }
  }, [forwarder, open]);

  // Lock body scroll and handle Escape key when modal is open
  useEffect(() => {
    if (!open) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open || !forwarder) return null;

  const handleSend = () => {
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      onOpenChange(false);
      toast.success("Test Email Dispatched", {
        description: `Dispatched to ${forwarder.email} (${forwarder.name})`,
      });
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onOpenChange(false);
        }
      }}
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-slate-950/50 dark:bg-black/75 animate-modal-backdrop"
        aria-hidden="true"
      />
      <div
        ref={setElementRef}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative z-10 flex w-full max-w-xl flex-col bg-white dark:bg-[#111318] text-slate-950 dark:text-zinc-100 shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-shadow overflow-hidden overscroll-y-contain outline-none",
          // Mobile: Bottom sheet
          "max-h-[92dvh] rounded-t-[28px] rounded-b-none border-t border-slate-200/90 dark:border-white/10 p-0 pb-[max(1.5rem,env(safe-area-inset-bottom))] animate-sheet-mobile",
          // Desktop: Centered dialog
          "sm:border sm:rounded-2xl sm:max-h-[92vh] sm:pb-0 sm:animate-modal-card",
        )}
      >
        {/* Mobile Drag Handle */}
        <div
          ref={setHandleRef}
          data-swipe-handle="true"
          className="group mx-auto pt-2 pb-1 flex h-8 w-full cursor-grab touch-none items-center justify-center sm:hidden active:cursor-grabbing select-none bg-white dark:bg-[#111318] shrink-0"
          aria-label="Drag down to dismiss"
        >
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-zinc-600 transition-[width,background-color] duration-150 group-hover:bg-slate-400 dark:group-hover:bg-zinc-500 group-active:w-14 group-active:bg-slate-500 dark:group-active:bg-zinc-400" />
        </div>

        {/* Modal Header */}
        <div
          data-sheet-header="true"
          className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-6 py-4 bg-white dark:bg-[#111318] shrink-0"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100">
              <Mail className="size-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
                Send Operational Test Email
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Verify booking agent deliverability and communication workflow.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="grid size-8 place-items-center rounded-lg text-slate-400 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 overflow-y-auto bg-white dark:bg-[#0D1017] scrollbar-thin">
          <div className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5 space-y-2 text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400 font-medium">To Forwarder:</span>
              <span className="font-semibold text-slate-950 dark:text-zinc-100">
                {forwarder.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-400 font-medium">
                Recipient Address:
              </span>
              <span className="font-mono text-slate-800 dark:text-zinc-200 font-semibold">
                {forwarder.email}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3.5 text-xs sm:text-[13px] font-semibold text-slate-950 dark:text-zinc-100 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Message Body
            </label>
            <textarea
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] p-3.5 text-xs sm:text-[13px] font-medium text-slate-950 dark:text-zinc-100 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none transition-colors"
            />
          </div>

          <div className="rounded-xl bg-white dark:bg-[#111318] p-3 text-[11.5px] text-slate-600 dark:text-zinc-400 flex items-center gap-2 border border-slate-200/90 dark:border-white/10">
            <Mail className="size-4 text-slate-950 dark:text-zinc-200 shrink-0" />
            <span>
              Connected to Nashmia Email Engine. Real dispatch delivers live notification to
              forwarder inbox.
            </span>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-slate-200 dark:border-white/10 px-6 py-4 flex items-center justify-end gap-3 bg-white dark:bg-[#111318] shrink-0">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-9 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-4 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={isSending}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-950 dark:bg-white px-5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="size-3.5" />
            <span>{isSending ? "Dispatching..." : "Send Test Email"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
