import { useState, memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Send } from "lucide-react";
import type { BookingRequestRecord } from "@/types/requests";

interface RevisionRequestModalProps {
  request: BookingRequestRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (requestId: string, revisionNotes: string) => Promise<void>;
}

export const RevisionRequestModal = memo(function RevisionRequestModal({
  request,
  isOpen,
  onClose,
  onConfirm,
}: RevisionRequestModalProps) {
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!request) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) return;

    setIsSubmitting(true);
    try {
      await onConfirm(request.id, notes.trim());
      setNotes("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-full sm:max-w-md sm:rounded-2xl max-sm:!rounded-t-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-[0_24px_60px_rgba(0,0,0,0.14)] max-h-[92vh] overflow-y-auto p-6">
        <DialogHeader className="text-left pr-8">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-950 dark:text-zinc-100 tracking-tight">
                Request Shipment Revision
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Send feedback to {request.supplierName} regarding booking{" "}
                <span className="font-mono tabular-nums text-slate-700 dark:text-zinc-200">{request.reference}</span>.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-[13px]">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Revision Details &amp; Requirements
            </Label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Weight exceeds single container limit by 1.2 Tons. Please adjust cargo manifest or request a 2nd container."
              rows={4}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] p-3 text-[13px] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 hover:border-slate-300 dark:hover:border-white/25 focus:border-slate-950 dark:focus:border-white/40 focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/15 transition-colors"
            />
          </div>

          <DialogFooter className="gap-2 pt-3 border-t border-slate-200/80 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 rounded-lg border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.08] cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !notes.trim()}
              className="h-9 px-4 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-zinc-200 text-xs font-semibold text-white cursor-pointer"
            >
              <Send className="mr-1.5 size-3.5" />
              {isSubmitting ? "Sending..." : "Submit Revision Request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
});
