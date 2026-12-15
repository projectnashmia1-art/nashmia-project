import { memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  FileText,
  Download,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  X,
  FileSpreadsheet,
  FileImage,
  File,
  Loader2,
  Plus,
} from "lucide-react";
import { showPillToast } from "@/lib/pill-toast";
import type { BookingRequestRecord } from "@/types/requests";
import {
  useMovementDocuments,
  viewDocumentInNewTab,
  downloadDocumentFile,
  type MovementLinkedDocument,
} from "@/lib/movement-document-service";

interface BookingDocumentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: BookingRequestRecord | null;
  onDownloadPdf?: () => void;
}

export const BookingDocumentsModal = memo(function BookingDocumentsModal(
  props: BookingDocumentsModalProps,
) {
  if (!props.isOpen || !props.request) return null;
  return <BookingDocumentsModalInner {...props} />;
});

const BookingDocumentsModalInner = memo(function BookingDocumentsModalInner({
  isOpen,
  onClose,
  request,
  onDownloadPdf,
}: BookingDocumentsModalProps) {
  const movementNumber =
    request?.movementNumber ||
    request?.confirmationDetails?.movement_number ||
    request?.bookingReference ||
    request?.reference ||
    "NASH-BK";

  const bookingId = request?.id || null;

  const forwarderName =
    request?.confirmationDetails?.confirmed_forwarder_name ||
    request?.forwarderName ||
    "Contracted Freight Forwarder";

  // Real-time live documents from Supabase booking_documents
  const { documents, isLoading, refreshDocuments } = useMovementDocuments(
    movementNumber,
    bookingId,
  );

  if (!isOpen || !request) return null;

  const renderDocIcon = (ext: string) => {
    const e = ext.toLowerCase();
    if (["xlsx", "xls", "csv"].includes(e)) {
      return <FileSpreadsheet className="size-5 text-emerald-600" />;
    }
    if (["png", "jpg", "jpeg", "webp"].includes(e)) {
      return <FileImage className="size-5 text-indigo-600" />;
    }
    if (e === "pdf") {
      return <FileText className="size-5 text-red-500" />;
    }
    return <File className="size-5 text-[#009EE2]" />;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        hideCloseButton
        className="w-full sm:max-w-[560px] max-h-[90vh] flex flex-col p-0 overflow-hidden sm:rounded-[24px] bg-white dark:bg-[#111318] shadow-2xl focus:outline-none border-0 dark:border dark:border-white/10 text-slate-900 dark:text-zinc-100"
      >
        {/* Floating Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-20 flex size-8 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10 text-slate-400 dark:text-zinc-400 transition-all hover:bg-slate-200 dark:hover:bg-white/20 hover:text-slate-700 dark:hover:text-zinc-100 active:scale-95 cursor-pointer shadow-2xs"
        >
          <X className="size-4 stroke-[2.5]" />
        </button>

        {/* Header */}
        <DialogHeader className="p-5 sm:p-6 pb-3 sm:pb-4 border-b border-slate-100 dark:border-white/10 shrink-0 bg-white dark:bg-[#111318] space-y-1.5 text-left pr-10">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-white/[0.08] px-3 py-1 text-[11px] font-bold text-slate-900 dark:text-zinc-200 w-fit">
            <span className="size-1.5 rounded-full bg-slate-950 dark:bg-zinc-200" />
            Movement {movementNumber}
          </div>
          <DialogTitle className="text-xl font-extrabold tracking-tight text-[#0D1F3C] dark:text-zinc-100">
            Movement Verified Documents
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-[13px] font-medium text-slate-500 dark:text-zinc-400">
            Confirmed shipment documentation, cargo manifests, and official booking slips on file.
          </DialogDescription>
        </DialogHeader>

        {/* Document List */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3 [scrollbar-width:thin] dark:bg-[#0D1017]">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Booking confirmed with <strong>{forwarderName}</strong>
              </span>
            </div>
            <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300 font-bold bg-white dark:bg-emerald-500/20 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-500/30">
              CONFIRMED
            </span>
          </div>

          {/* Official Booking Confirmation Slip Card (if onDownloadPdf is present) */}
          {onDownloadPdf && (
            <div className="rounded-xl border border-blue-100 dark:border-blue-500/30 bg-blue-50/30 dark:bg-blue-500/10 p-3.5 shadow-2xs dark:shadow-none flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 grid place-items-center shrink-0 border border-blue-200/60 dark:border-blue-500/30">
                  <FileText className="size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100 truncate">
                    Booking Confirmation Receipt & Manifest
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 flex items-center gap-2">
                    <span>PDF Document</span>
                    <span>·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      Verified & Issued
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDownloadPdf}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#009EE2] hover:bg-[#0089c7] px-3 text-xs font-bold text-white shadow-xs cursor-pointer active:scale-95 transition-all shrink-0"
              >
                <Download className="size-3.5" />
                <span>Download</span>
              </button>
            </div>
          )}

          {/* Live Supabase Documents for this movement */}
          {isLoading ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400 dark:text-zinc-500">
              <Loader2 className="size-5 animate-spin text-blue-600 dark:text-blue-400" />
              <span className="text-xs">Loading movement documents...</span>
            </div>
          ) : documents.length === 0 && !onDownloadPdf ? (
            <div className="py-10 text-center px-4 rounded-xl border border-dashed border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#111318]">
              <FileText className="size-8 mx-auto text-slate-300 dark:text-zinc-600 mb-2" />
              <p className="text-xs font-bold text-slate-700 dark:text-zinc-200">
                No documents linked yet
              </p>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
                Documents uploaded and associated with Movement{" "}
                <strong className="dark:text-zinc-200">{movementNumber}</strong> will automatically
                synchronize and display here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {documents.map((doc: MovementLinkedDocument) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5 shadow-2xs dark:shadow-none hover:border-slate-900/40 dark:hover:border-white/25 transition-all flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-xl bg-slate-100 dark:bg-[#161922] text-slate-700 dark:text-zinc-300 grid place-items-center shrink-0 border border-slate-200/60 dark:border-white/10">
                      {renderDocIcon(doc.extension)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {doc.documentName}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 flex items-center gap-2">
                        <span className="font-semibold text-blue-700 dark:text-blue-400">
                          {doc.displayType}
                        </span>
                        <span>·</span>
                        <span>{doc.fileSizeFormatted}</span>
                        <span>·</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {doc.status}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {doc.viewUrl && (
                      <button
                        type="button"
                        onClick={() => viewDocumentInNewTab(doc)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] px-2.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 shadow-2xs dark:shadow-none cursor-pointer active:scale-95 transition-all"
                        title="View Document"
                      >
                        <ExternalLink className="size-3.5 text-slate-500 dark:text-zinc-400" />
                        <span className="hidden sm:inline">View</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadDocumentFile(doc)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#009EE2] hover:bg-[#0089c7] px-3 text-xs font-bold text-white shadow-xs cursor-pointer active:scale-95 transition-all"
                      title="Download File"
                    >
                      <Download className="size-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#111318] border-t border-slate-100 dark:border-white/10 flex items-center justify-between shrink-0">
          <span className="text-[11.5px] text-slate-500 dark:text-zinc-400">
            Movement:{" "}
            <strong className="font-mono text-slate-800 dark:text-zinc-200">{movementNumber}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-full text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
});
