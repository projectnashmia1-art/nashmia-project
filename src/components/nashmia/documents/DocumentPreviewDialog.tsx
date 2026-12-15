import React from "react";
import { Download, ExternalLink, FileText, Share2, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { DriveFile } from "./documents-data";
import { FileThumbnailIcon } from "./FileThumbnailIcon";
import { getOriginalDocumentBlob, triggerBrowserFileDownload } from "@/lib/client-document-store";

interface DocumentPreviewDialogProps {
  file: DriveFile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShare?: () => void;
}

export function DocumentPreviewDialog({
  file,
  open,
  onOpenChange,
  onShare,
}: DocumentPreviewDialogProps) {
  if (!file) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[85vh] flex flex-col p-0 overflow-hidden sm:rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318]">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileThumbnailIcon file={file} size="sm" variant="minimal" />
            <div className="min-w-0">
              <DialogTitle className="text-sm font-bold text-slate-950 dark:text-zinc-100 truncate">
                {file.name}
              </DialogTitle>
              <div className="text-[11px] text-slate-400 dark:text-zinc-500 tabular-nums">
                {file.fileSize} &bull; Modified {file.lastModified}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const storagePath = file.metadata?.storagePath;
                const msgId = file.metadata?.gmailMessageId || file.metadata?.emailMessageId;
                const attId = (file.metadata as Record<string, unknown>)?.attachmentId as
                  string | undefined;

                let targetUrl = "";
                if (storagePath) {
                  targetUrl = `/api/documents/download?path=${encodeURIComponent(storagePath)}`;
                } else if (msgId && attId) {
                  const filename =
                    file.metadata?.originalFilename || file.metadata?.fileName || file.name;
                  targetUrl = `/api/gmail/attachment?messageId=${encodeURIComponent(msgId)}&attachmentId=${encodeURIComponent(attId)}&filename=${encodeURIComponent(filename)}`;
                } else if (
                  file.url &&
                  file.url !== "#" &&
                  !file.url.startsWith("https://drive.nashmia.com")
                ) {
                  targetUrl = file.url;
                } else if (
                  file.metadata?.fileUrl &&
                  file.metadata.fileUrl !== "#" &&
                  !file.metadata.fileUrl.startsWith("https://drive.nashmia.com")
                ) {
                  targetUrl = file.metadata.fileUrl;
                } else {
                  const mov =
                    file.metadata?.movementNumber ||
                    file.metadata?.movementReferenceNumber ||
                    "general";
                  targetUrl = `/api/documents/download?path=${encodeURIComponent(`movements/${mov}/${file.name}`)}`;
                }

                if (targetUrl) {
                  const a = document.createElement("a");
                  a.href = targetUrl;
                  a.target = "_blank";
                  a.rel = "noopener noreferrer";
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                }
              }}
              className="h-8.5 text-xs gap-1.5 rounded-lg border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <ExternalLink className="size-3.5" /> Open
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onShare}
              className="h-8.5 text-xs gap-1.5 rounded-lg border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <Share2 className="size-3.5" /> Share
            </Button>
            <Button
              type="button"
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
                    // Fall back to server download
                  }
                }

                const storagePath = file.metadata?.storagePath;
                const msgId = file.metadata?.gmailMessageId || file.metadata?.emailMessageId;
                const attId = (file.metadata as Record<string, unknown>)?.attachmentId as
                  string | undefined;

                let downloadUrl = "";
                if (storagePath) {
                  downloadUrl = `/api/documents/download?path=${encodeURIComponent(storagePath)}`;
                } else if (msgId && attId) {
                  downloadUrl = `/api/gmail/attachment?messageId=${encodeURIComponent(msgId)}&attachmentId=${encodeURIComponent(attId)}&filename=${encodeURIComponent(filename)}`;
                } else if (
                  file.url &&
                  file.url !== "#" &&
                  !file.url.startsWith("https://drive.nashmia.com")
                ) {
                  downloadUrl = file.url;
                } else if (
                  file.metadata?.fileUrl &&
                  file.metadata.fileUrl !== "#" &&
                  !file.metadata.fileUrl.startsWith("https://drive.nashmia.com")
                ) {
                  downloadUrl = file.metadata.fileUrl;
                } else {
                  const mov =
                    file.metadata?.movementNumber ||
                    file.metadata?.movementReferenceNumber ||
                    "general";
                  downloadUrl = `/api/documents/download?path=${encodeURIComponent(`movements/${mov}/${file.name}`)}`;
                }

                if (downloadUrl) {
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
              className="h-8.5 bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-xs gap-1.5 rounded-lg cursor-pointer"
            >
              <Download className="size-3.5" /> Download
            </Button>
          </div>
        </div>

        {/* Content Viewer Body */}
        <div className="p-6 overflow-y-auto bg-white dark:bg-[#0D1017] flex-1 min-h-[320px] flex items-center justify-center">
          {file.type === "image" && (file.url || file.metadata?.fileUrl) ? (
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] max-w-full max-h-[420px] flex items-center justify-center p-3">
              <img
                src={file.url || file.metadata?.fileUrl || ""}
                alt={file.name}
                className="max-h-[380px] w-auto object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
          ) : (
            <div className="w-full max-w-lg bg-white dark:bg-[#111318] rounded-xl p-5 border border-slate-200/80 dark:border-white/10 text-center space-y-4">
              <div className="flex justify-center">
                <FileThumbnailIcon file={file} size="lg" showFormatTag />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-950 dark:text-zinc-100 break-all">
                  {file.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                  {file.metadata?.uploadStatus ||
                    (file.url ? "Stored in Supabase Storage" : "Metadata Record")}{" "}
                  &bull; {file.metadata?.source || "Incoming Forwarder Email"}
                </p>
              </div>

              {/* Complete Metadata Fields */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 text-left text-xs space-y-2.5 text-slate-700 dark:text-zinc-300">
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Document Name</span>
                  <span
                    className="font-semibold text-slate-950 dark:text-zinc-100 truncate max-w-[240px]"
                    title={file.name}
                  >
                    {file.name}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Movement Number</span>
                  <span className="font-semibold text-slate-950 dark:text-zinc-100 font-mono tabular-nums">
                    {file.metadata?.movementNumber ||
                      file.metadata?.movementReferenceNumber ||
                      "Not Linked"}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Document Type</span>
                  <span className="font-semibold text-slate-900 dark:text-zinc-200">
                    {file.metadata?.displayDocumentType ||
                      file.metadata?.documentType ||
                      file.metadata?.typeTag ||
                      file.metadata?.category ||
                      "Other"}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Original Filename</span>
                  <span
                    className="font-mono text-slate-800 dark:text-zinc-200 truncate max-w-[240px]"
                    title={file.metadata?.originalFilename || file.metadata?.fileName || file.name}
                  >
                    {file.metadata?.originalFilename || file.metadata?.fileName || file.name}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">File Format &amp; Size</span>
                  <span className="font-semibold text-slate-900 dark:text-zinc-200 tabular-nums">
                    {(file.metadata?.fileFormat || file.extension).toUpperCase()} &bull;{" "}
                    {file.fileSize}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Received Date</span>
                  <span className="font-semibold text-slate-900 dark:text-zinc-200 tabular-nums">
                    {file.metadata?.receivedDate || file.lastModified}
                    {file.metadata?.receivedTime ? ` (${file.metadata.receivedTime})` : ""}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Sender / Forwarder</span>
                  <span className="font-semibold text-slate-900 dark:text-zinc-200">
                    {file.metadata?.forwarder ||
                      file.metadata?.forwarderName ||
                      "Freight Forwarder"}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Source Email</span>
                  <span className="font-mono text-slate-800 dark:text-zinc-200 text-[11px] truncate max-w-[240px]">
                    {file.metadata?.sourceEmail ||
                      file.metadata?.senderEmail ||
                      file.metadata?.forwarderEmail ||
                      "Not Provided"}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-400 dark:text-zinc-500 font-medium">Upload / Source Status</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white dark:bg-[#111318] text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-white/10">
                    {file.metadata?.uploadStatus || file.metadata?.status || "Processed"}
                  </span>
                </div>
              </div>

              {/* Open Stored Document Quick Action Button */}
              {file.url || file.metadata?.fileUrl ? (
                <div className="pt-1">
                  <a
                    href={file.url || file.metadata?.fileUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full h-9.5 px-4 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 font-semibold text-xs transition-colors"
                  >
                    <ExternalLink className="size-3.5" /> Open Stored Document
                  </a>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
