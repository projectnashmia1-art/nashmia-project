import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  FileText,
  Calendar,
  HardDrive,
  Users,
  Download,
  Share2,
  Trash2,
  Folder,
  Star,
  ExternalLink,
  Clock,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DriveFile, DriveFolder } from "./documents-data";
import { FileThumbnailIcon } from "./FileThumbnailIcon";
import { getOriginalDocumentBlob, triggerBrowserFileDownload } from "@/lib/client-document-store";
import { useSwipeToDismiss } from "@/hooks/use-swipe-to-dismiss";

interface FileDetailsDrawerProps {
  file: DriveFile | null;
  folder: DriveFolder | null;
  open: boolean;
  onClose: () => void;
  onShare?: () => void;
  onDelete?: () => void;
  onReview?: (file: DriveFile) => void;
}

export function FileDetailsDrawer({
  file,
  folder,
  open,
  onClose,
  onShare,
  onDelete,
  onReview,
}: FileDetailsDrawerProps) {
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
    direction: isMobile ? "down" : "right",
    onDismiss: onClose,
    enabled: isMobile && open && Boolean(file || folder),
    onDragProgress: handleDragProgress,
  });

  if (!open || (!file && !folder)) return null;

  const isFolder = Boolean(folder && !file);
  const title = file?.name || folder?.name || "Item Details";
  const isNeedsReview = Boolean(
    file?.metadata?.needsReview || file?.metadata?.reviewStatus === "NEEDS_REVIEW",
  );
  const unconfidentFields = file?.metadata?.unconfidentFields || [];
  const reviewReason = file?.metadata?.reviewReason;

  const isCutOffDoc =
    file?.metadata?.category === "Cut-Off Notice" ||
    file?.metadata?.documentType === "CUT_OFF_NOTICE";
  const isBlDoc =
    file?.metadata?.category === "Bill of Lading" ||
    file?.metadata?.documentType === "BILL_OF_LADING";
  const cutOffDeadlines = file?.metadata?.cutOffDeadlines || file?.metadata?.cutOffDates?.deadlines;
  const movementNumber = file?.metadata?.movementNumber;
  const forwarderName = file?.metadata?.forwarderName;
  const documentType =
    file?.metadata?.documentType ||
    (isBlDoc ? "BILL_OF_LADING" : isCutOffDoc ? "CUT_OFF_NOTICE" : undefined);

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        ref={backdropRef}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/50 dark:bg-black/75 sm:hidden animate-modal-backdrop"
      />
      <div
        ref={setElementRef}
        className="fixed inset-x-0 bottom-0 top-auto sm:inset-y-0 sm:right-0 sm:top-0 sm:bottom-0 sm:left-auto z-50 w-full sm:w-96 max-h-[92dvh] sm:max-h-none rounded-t-[28px] sm:rounded-none bg-white dark:bg-[#111318] border-t sm:border-t-0 sm:border-l border-slate-200/90 dark:border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] px-5 pt-2 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:p-6 flex flex-col justify-between overflow-y-auto overscroll-y-contain animate-sheet-mobile sm:animate-drawer-right outline-none"
      >
        <div>
          {/* Mobile Tactile Drag Handle */}
          <div
            ref={setHandleRef}
            data-swipe-handle="true"
            className="group mx-auto mb-1 flex h-8 w-full cursor-grab touch-none items-center justify-center pt-1.5 pb-1 sm:hidden active:cursor-grabbing select-none shrink-0"
            aria-label="Drag down to dismiss"
          >
            <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-white/25 transition-[width,background-color] duration-150 group-hover:bg-slate-400 group-active:w-14" />
          </div>

          {/* Header */}
          <div
            data-sheet-header="true"
            className="flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-white/10"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {isFolder ? (
                <div className="p-2 rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100 shrink-0">
                  <Folder className="size-4.5" />
                </div>
              ) : (
                <div className="p-2 rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100 shrink-0">
                  <FileText className="size-4.5" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-950 dark:text-zinc-100 truncate">
                  {title}
                </h3>
                <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium">
                  {isFolder ? "Directory Folder" : `${file?.extension?.toUpperCase()} File`}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="size-8 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Thumbnail Preview Area */}
          <div className="my-5 rounded-xl bg-white dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 p-5 flex flex-col items-center justify-center text-center">
            {isFolder ? (
              <div className="size-14 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-900 dark:text-zinc-100 flex items-center justify-center mb-3">
                <Folder className="size-7" />
              </div>
            ) : file ? (
              <div className="mb-3">
                <FileThumbnailIcon file={file} size="lg" showFormatTag />
              </div>
            ) : (
              <div className="size-14 rounded-xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100 flex items-center justify-center mb-3">
                <FileText className="size-7" />
              </div>
            )}
            <span className="text-xs font-semibold text-slate-950 dark:text-zinc-100 truncate max-w-full px-2">
              {title}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5 font-medium tabular-nums">
              {file?.fileSize || folder?.totalSize}
            </span>
            {isNeedsReview ? (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30">
                <AlertTriangle className="size-3 text-amber-600 dark:text-amber-400" />
                Needs Review
              </span>
            ) : file?.metadata?.category ? (
              <span className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-white/10">
                {file.metadata.category}
              </span>
            ) : null}
          </div>

          {/* Needs Review Alert Banner */}
          {isNeedsReview && (
            <div className="mb-5 rounded-xl border border-amber-200/90 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/10 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold text-amber-900 dark:text-amber-200">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="size-3.5 text-amber-700 dark:text-amber-400" /> Manual
                  Review Required
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#111318] text-amber-900 dark:text-amber-300 font-semibold">
                  Stored Safely
                </span>
              </div>
              <p className="text-amber-800 dark:text-amber-300/90 text-[11px] leading-relaxed">
                {reviewReason ||
                  "Movement, document type, or cut-off schedule could not be identified with confidence. Stored safely for operator review."}
              </p>
              {unconfidentFields.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {unconfidentFields.map((f) => (
                    <span
                      key={f}
                      className="inline-block px-1.5 py-0.5 text-[10px] font-medium border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#111318] text-amber-900 dark:text-amber-300 rounded"
                    >
                      {f === "movement"
                        ? "Unidentified Movement"
                        : f === "document_type"
                          ? "Ambiguous Doc Type"
                          : "Unclear Cut-Off"}
                    </span>
                  ))}
                </div>
              )}
              {file && onReview && (
                <div className="pt-2">
                  <Button
                    size="sm"
                    onClick={() => onReview(file)}
                    className="w-full bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-xs font-semibold gap-1.5 h-8.5 rounded-lg"
                  >
                    <ShieldCheck className="size-3.5" />
                    Review &amp; Link to Movement
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Cut-Off Deadlines */}
          {isCutOffDoc && (
            <div className="mb-5 rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-white dark:bg-[#161922] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                  <Clock className="size-3.5 text-amber-600 dark:text-amber-400" /> Cut-Off
                  Deadlines
                </span>
                {movementNumber && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white dark:bg-[#111318] text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-white/10 tabular-nums">
                    {movementNumber}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {cutOffDeadlines && cutOffDeadlines.length > 0 ? (
                  cutOffDeadlines.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10"
                    >
                      <span className="font-semibold text-slate-700 dark:text-zinc-300">
                        {item.type}
                      </span>
                      <span
                        className={cn(
                          "font-medium text-right tabular-nums",
                          item.dateTime
                            ? "text-amber-800 dark:text-amber-300 font-semibold"
                            : "text-slate-400 dark:text-zinc-500 italic",
                        )}
                      >
                        {item.dateTime ? `→ ${item.dateTime}` : "Not Provided"}
                      </span>
                    </div>
                  ))
                ) : (
                  <>
                    {file?.metadata?.cutOffDates?.siCutoff && (
                      <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10">
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          SI Cut-Off
                        </span>
                        <span className="font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                          → {file.metadata.cutOffDates.siCutoff}
                        </span>
                      </div>
                    )}
                    {file?.metadata?.cutOffDates?.vgmCutoff && (
                      <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10">
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          VGM Cut-Off
                        </span>
                        <span className="font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                          → {file.metadata.cutOffDates.vgmCutoff}
                        </span>
                      </div>
                    )}
                    {file?.metadata?.cutOffDates?.gateCutoff && (
                      <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10">
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          CY Cut-Off
                        </span>
                        <span className="font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                          → {file.metadata.cutOffDates.gateCutoff}
                        </span>
                      </div>
                    )}
                    {file?.metadata?.cutOffDates?.portCutoff && (
                      <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10">
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          Port Cut-Off
                        </span>
                        <span className="font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                          → {file.metadata.cutOffDates.portCutoff}
                        </span>
                      </div>
                    )}
                    {file?.metadata?.cutOffDates?.closingDate && (
                      <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10">
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          Cargo Cut-Off
                        </span>
                        <span className="font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                          → {file.metadata.cutOffDates.closingDate}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Bill of Lading Details */}
          {isBlDoc && (
            <div className="mb-5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#161922] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-950 dark:text-zinc-100 flex items-center gap-1.5">
                  <FileText className="size-3.5 text-slate-700 dark:text-zinc-300" /> Bill of Lading
                  (B/L)
                </span>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100">
                  BILL_OF_LADING
                </span>
              </div>

              <div className="text-xs space-y-1.5 py-2 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-zinc-300">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 dark:text-zinc-500">Status</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Original Document Saved
                  </span>
                </div>
                {movementNumber && (
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06]">
                    <span className="text-slate-400 dark:text-zinc-500">Linked Movement</span>
                    <span className="font-mono font-bold text-slate-950 dark:text-zinc-100 tabular-nums">
                      {movementNumber}
                    </span>
                  </div>
                )}
                {forwarderName && (
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/[0.06]">
                    <span className="text-slate-400 dark:text-zinc-500">Forwarder / Carrier</span>
                    <span className="font-medium text-slate-900 dark:text-zinc-200">
                      {forwarderName}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Properties List */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
              Properties &amp; Metadata
            </div>

            <div className="space-y-2 text-xs">
              {file && (
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500">Document Name</span>
                  <span
                    className="font-semibold text-slate-950 dark:text-zinc-100 truncate max-w-[200px]"
                    title={file.name}
                  >
                    {file.name}
                  </span>
                </div>
              )}

              {movementNumber && (
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500">Movement Number</span>
                  <span className="font-mono font-semibold text-slate-950 dark:text-zinc-100 tabular-nums">
                    {movementNumber}
                  </span>
                </div>
              )}

              {documentType && (
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500">Document Type</span>
                  <span className="font-medium text-slate-900 dark:text-zinc-200 px-2 py-0.5 bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 rounded-md">
                    {file?.metadata?.displayDocumentType || documentType}
                  </span>
                </div>
              )}

              {file?.metadata?.originalFilename && (
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500">Original Filename</span>
                  <span
                    className="font-mono text-slate-800 dark:text-zinc-200 text-[11px] truncate max-w-[200px]"
                    title={file.metadata.originalFilename}
                  >
                    {file.metadata.originalFilename}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                <span className="flex items-center gap-2 text-slate-400 dark:text-zinc-500">
                  <HardDrive className="size-3.5" /> File Format &amp; Size
                </span>
                <span className="font-semibold text-slate-900 dark:text-zinc-200 tabular-nums">
                  {(file?.metadata?.fileFormat || file?.extension || "PDF").toUpperCase()} &bull;{" "}
                  {file?.fileSize || folder?.totalSize}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                <span className="flex items-center gap-2 text-slate-400 dark:text-zinc-500">
                  <Calendar className="size-3.5" /> Received Date
                </span>
                <span className="font-medium text-slate-900 dark:text-zinc-200 tabular-nums">
                  {file?.metadata?.receivedDate || file?.lastModified || "Just now"}
                  {file?.metadata?.receivedTime ? ` (${file.metadata.receivedTime})` : ""}
                </span>
              </div>

              {(forwarderName || file?.metadata?.forwarder) && (
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500">Sender / Forwarder</span>
                  <span className="font-semibold text-slate-900 dark:text-zinc-200 truncate max-w-[200px]">
                    {forwarderName || file?.metadata?.forwarder}
                  </span>
                </div>
              )}

              {(file?.metadata?.sourceEmail || file?.metadata?.senderEmail) && (
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500">Source Email</span>
                  <span
                    className="font-mono text-slate-700 dark:text-zinc-300 text-[11px] truncate max-w-[200px]"
                    title={file.metadata.sourceEmail || file.metadata.senderEmail || undefined}
                  >
                    {file.metadata.sourceEmail || file.metadata.senderEmail}
                  </span>
                </div>
              )}

              {file?.metadata?.uploadStatus || file?.metadata?.status ? (
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400 py-1.5 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500">Upload / Status</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-white dark:bg-[#161922] text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-white/10">
                    {file.metadata.uploadStatus || file.metadata.status}
                  </span>
                </div>
              ) : null}

              <div className="py-2">
                <div className="flex items-center gap-2 text-slate-400 dark:text-zinc-500 mb-2">
                  <Users className="size-3.5" /> People with Access
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(file?.owners || folder?.sharedWith || []).map((owner) => (
                    <div
                      key={owner.id}
                      className="flex items-center gap-1.5 bg-white dark:bg-[#161922] border border-slate-200 dark:border-white/10 rounded-md py-0.5 pl-1 pr-2 text-[11px]"
                    >
                      <div
                        className={cn(
                          "size-4 rounded flex items-center justify-center font-bold text-[8px]",
                          owner.avatarBg,
                        )}
                      >
                        {owner.avatarText}
                      </div>
                      <span className="font-medium text-slate-800 dark:text-zinc-200">
                        {owner.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Quick Actions */}
        <div className="pt-5 border-t border-slate-200/80 dark:border-white/10 flex flex-col gap-2 bg-white dark:bg-[#111318]">
          {file && (file.url || file.metadata?.fileUrl) ? (
            <a
              href={file.url || file.metadata?.fileUrl || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full h-9 px-3 rounded-lg bg-white dark:bg-[#161922] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-950 dark:text-zinc-100 font-semibold text-xs border border-slate-200 dark:border-white/10 transition-colors"
            >
              <ExternalLink className="size-3.5" /> Open Stored Document
            </a>
          ) : null}
          <div className="flex items-center gap-2">
            {file && (
              <Button
                size="sm"
                onClick={async () => {
                  const filename =
                    file.metadata?.originalFilename ||
                    file.metadata?.fileName ||
                    file.name ||
                    "document.pdf";
                  const keysToCheck = [
                    file.id,
                    file.metadata?.storagePath,
                    file.metadata?.originalFilename,
                    file.name,
                  ].filter(Boolean) as string[];

                  for (const key of keysToCheck) {
                    try {
                      const stored = await getOriginalDocumentBlob(key);
                      if (stored && stored.blob && stored.blob.size > 0) {
                        triggerBrowserFileDownload(stored.blob, stored.filename || filename);
                        return;
                      }
                    } catch {
                      // Fall back
                    }
                  }

                  const storagePath = file.metadata?.storagePath;
                  const downloadUrl = storagePath
                    ? `/api/documents/download?path=${encodeURIComponent(storagePath)}`
                    : file.url || file.metadata?.fileUrl || file.sharedLink;

                  if (downloadUrl && downloadUrl !== "#") {
                    const sep = downloadUrl.includes("?") ? "&" : "?";
                    const finalUrl = `${downloadUrl}${sep}download=true&filename=${encodeURIComponent(filename)}`;
                    const a = document.createElement("a");
                    a.href = finalUrl;
                    a.download = filename;
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                  }
                }}
                className="flex-1 bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-xs font-semibold gap-1.5 h-9 rounded-lg"
              >
                <Download className="size-3.5" /> Download
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={onShare}
              className="text-xs gap-1.5 h-9 rounded-lg border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
            >
              <Share2 className="size-3.5" /> Share
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs h-9 rounded-lg border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06]"
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
