import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Mail,
  FolderPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Reply,
  Star,
  Paperclip,
  Download,
  Send,
  FileText,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  RefreshCw,
  FileCheck2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  FileEdit,
} from "lucide-react";
import type { EmailMessageRecord } from "@/types/email.types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { saveDriveDocument } from "@/components/nashmia/documents/documents-data";
import { updateLocalBooking, getLocalBookings } from "@/lib/supabase-services";
import { formatCardTimestamp } from "./EmailListPanel";
import { classifyConfirmationDeterministic } from "@/lib/forwarder-confirmation-detector";
import { type MovementConfirmationResult } from "@/lib/movement-confirmation-engine";
import { EmailPreviewSkeleton } from "@/components/nashmia/skeletons/EmailSkeletons";

const MovementLifecycleDrawer = lazy(() =>
  import("@/components/nashmia/movements/MovementLifecycleDrawer").then((m) => ({
    default: m.MovementLifecycleDrawer,
  })),
);

interface EmailPreviewPanelProps {
  email: EmailMessageRecord | null;
  allEmails?: EmailMessageRecord[];
  isLoading?: boolean;
  onSelectEmail?: (email: EmailMessageRecord) => void;
  onRetry?: (email: EmailMessageRecord) => void;
  onOpenDraftModal?: (email: EmailMessageRecord) => void;
  onMobileBack?: () => void;
  isRetrying?: boolean;
}

export function EmailPreviewPanel({
  email,
  allEmails = [],
  isLoading = false,
  onSelectEmail,
  onRetry,
  onOpenDraftModal,
  onMobileBack,
  isRetrying = false,
}: EmailPreviewPanelProps) {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [isStarred, setIsStarred] = useState(false);
  const [quickReplyText, setQuickReplyText] = useState("");
  const [isSendingQuickReply, setIsSendingQuickReply] = useState(false);
  const [isSystemDetailsOpen, setIsSystemDetailsOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isConfirmingMovement, setIsConfirmingMovement] = useState(false);
  const [step5Result, setStep5Result] = useState<MovementConfirmationResult | null>(null);
  const [localConfirmation, setLocalConfirmation] = useState<{
    status: "CONFIRMED" | "NOT_CONFIRMED" | "NEEDS_REVIEW" | "REJECTED";
    confidence: number;
    reason: string;
    detectedBy: string;
  } | null>(null);

  const threadMessages = useMemo(() => {
    if (!email) return [];
    if (allEmails.length === 0) return [email];

    const matchThreadId = email.gmailThreadId;
    const matchBookingId = email.bookingId;
    const matchMovementNumber = email.movementNumber;
    const matchBookingRef = email.bookingReference;

    const related = allEmails.filter((item) => {
      if (item.id === email.id) return true;
      if (matchThreadId && item.gmailThreadId && item.gmailThreadId === matchThreadId) return true;
      if (matchBookingId && item.bookingId && item.bookingId === matchBookingId) return true;
      if (
        matchMovementNumber &&
        (item.movementNumber === matchMovementNumber ||
          item.bookingReference === matchMovementNumber)
      ) {
        return true;
      }
      if (
        matchBookingRef &&
        (item.bookingReference === matchBookingRef || item.movementNumber === matchBookingRef)
      ) {
        return true;
      }
      return false;
    });

    return related.sort((a, b) => {
      const timeA = new Date(a.sentAt || a.createdAt).getTime();
      const timeB = new Date(b.sentAt || b.createdAt).getTime();
      return timeA - timeB;
    });
  }, [allEmails, email]);

  const currentIndex = useMemo(() => {
    if (!email || allEmails.length === 0) return 0;
    const idx = allEmails.findIndex((e) => e.id === email.id);
    return idx >= 0 ? idx : 0;
  }, [allEmails, email]);

  const totalCount = allEmails.length > 0 ? allEmails.length : 1;

  const handlePrev = () => {
    const prevEmail = allEmails[currentIndex - 1];
    if (currentIndex > 0 && prevEmail && onSelectEmail) {
      onSelectEmail(prevEmail);
    }
  };

  const handleNext = () => {
    const nextEmail = allEmails[currentIndex + 1];
    if (currentIndex < allEmails.length - 1 && nextEmail && onSelectEmail) {
      onSelectEmail(nextEmail);
    }
  };

  const attachments = useMemo(
    () => (email?.attachments && email.attachments.length > 0 ? email.attachments : []),
    [email?.attachments],
  );

  const [savingAttMap, setSavingAttMap] = useState<Record<string, boolean>>({});
  const [savedAttMap, setSavedAttMap] = useState<Record<string, boolean>>({});

  const handleSaveAttachmentToDocuments = useCallback(
    async (att: Record<string, unknown>, notify = true) => {
      if (!email) return;
      const rawName = String(att.filename || att.name || "Attachment.pdf").trim();
      const key = `${rawName}-${att.size}`;
      setSavingAttMap((prev) => ({ ...prev, [key]: true }));

      try {
        const resolvedAttId = att.attachmentId || att.id;
        const resolvedGmailMsgId =
          att.gmailMessageId ||
          email.gmailMessageId ||
          (email.id.startsWith("gmail-") ? email.id.replace(/^gmail-/, "") : undefined);

        const res = await fetch("/api/documents/auto-save-attachment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: rawName,
            name: rawName,
            size: att.size,
            mimeType: att.mimeType,
            data: att.data,
            url: att.url,
            attachmentId: resolvedAttId,
            gmailMessageId: resolvedGmailMsgId,
            gmailThreadId: email.threadId,
            emailMessageId: email.id,
            subject: email.subject,
            senderEmail: email.senderEmail || email.fromEmail,
            senderName: email.senderName || email.fromName,
            movementNumber: email.movementNumber,
            bookingId: email.bookingId,
          }),
        });

        if (res.ok) {
          const resData = await res.json();
          if (resData.document) {
            saveDriveDocument(resData.document);
          }
          setSavedAttMap((prev) => ({ ...prev, [key]: true }));
          window.dispatchEvent(
            new CustomEvent("nashmia_documents_updated", { detail: { updated: true } }),
          );
          window.dispatchEvent(
            new CustomEvent("nashmia:document-saved", { detail: resData.document }),
          );
          if (notify) {
            toast.success(`Saved "${rawName}" to Documents repository.`);
          }
        } else if (notify) {
          toast.error(`Could not save "${rawName}". Please try again.`);
        }
      } catch (err) {
        console.error("Error saving attachment to documents:", err);
        if (notify) {
          toast.error(`Failed to save "${rawName}" to Documents.`);
        }
      } finally {
        setSavingAttMap((prev) => ({ ...prev, [key]: false }));
      }
    },
    [email],
  );

  useEffect(() => {
    if (!email || attachments.length === 0) return;
    attachments.forEach((att) => {
      const rawName = String(att.filename || att.name || "Attachment.pdf").trim();
      const key = `${rawName}-${att.size}`;
      if (!savedAttMap[key]) {
        void handleSaveAttachmentToDocuments(att as Record<string, unknown>, false);
      }
    });
  }, [email, attachments, handleSaveAttachmentToDocuments, savedAttMap]);

  if (!email) {
    if (isLoading) {
      return <EmailPreviewSkeleton />;
    }

    return (
      <div className="hidden lg:flex flex-1 items-center justify-center bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-12 text-center">
        <div className="max-w-xs space-y-2.5">
          <div className="size-11 rounded-full bg-slate-100 dark:bg-[#161922] text-slate-400 dark:text-zinc-500 grid place-items-center mx-auto">
            <Mail className="size-5" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Select an email to read
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
            Choose any conversation from the list to view its details, attachments, and booking
            updates.
          </p>
        </div>
      </div>
    );
  }

  const senderName =
    email.direction === "outbound"
      ? email.toName || email.forwarderName || "Recipient"
      : email.fromName ||
        email.forwarderName ||
        (email.fromEmail
          ? email.fromEmail.split("@")[0]?.replace(/[._-]/g, " ") || "Freight Forwarder"
          : "Freight Forwarder");
  const senderEmail =
    email.direction === "outbound" ? email.toEmail : email.fromEmail || "operations@forwarder.com";

  const currentUserName =
    profile?.full_name || profile?.name || user?.email?.split("@")[0] || "You";
  const currentUserInitial = (currentUserName[0] || "Y").toUpperCase();
  const formattedTime = formatCardTimestamp(email.sentAt || email.createdAt);

  const activeConfStatus = localConfirmation?.status || email.confirmationStatus || "NEEDS_REVIEW";
  const activeConfidence = localConfirmation
    ? localConfirmation.confidence
    : (email.confirmationConfidence ?? 0.9);
  const activeReason =
    localConfirmation?.reason ||
    email.confirmationReason ||
    "Classification evaluated based on email body patterns.";
  const activeDetectedBy =
    localConfirmation?.detectedBy || email.confirmationDetectedBy || "DETERMINISTIC";

  const cond1ValidBooking = Boolean(
    email.bookingId || email.bookingReference || email.movementNumber,
  );
  const cond2ExactMatch =
    email.matchStatus === "MATCHED" ||
    email.matchStatus === "NEEDS_REVIEW" ||
    Boolean(email.movementNumber);
  const cond3ForwarderValid = Boolean(email.forwarderId || email.forwarderName);
  const cond4GenuineReply = email.direction === "inbound";
  const cond5DetectorConfirmed = activeConfStatus === "CONFIRMED";

  const allStep5ConditionsMet =
    cond1ValidBooking &&
    cond2ExactMatch &&
    cond3ForwarderValid &&
    cond4GenuineReply &&
    cond5DetectorConfirmed;

  const isMovementAlreadyAutoConfirmed =
    step5Result?.actionTaken === "AUTO_CONFIRMED" ||
    step5Result?.actionTaken === "SKIPPED_IDEMPOTENT" ||
    (allStep5ConditionsMet && email.matchStatus === "MATCHED" && activeConfStatus === "CONFIRMED");

  const movementRef =
    email.movementNumber ||
    email.bookingReference ||
    `${email.subject} ${email.body} ${email.snippet || ""}`.match(
      /\b(MOV-\d{4}-\d{3,6}|BK-[A-Z0-9-]+|REQ-[A-Z0-9-]+|REF-[A-Z0-9-]+|NASH-[A-Z0-9-]+)\b/i,
    )?.[0];

  const detResult = classifyConfirmationDeterministic(
    email.subject || "",
    email.body || email.snippet || "",
    email.snippet,
  );

  const isLinkedBookingConfirmed = Boolean(
    movementRef &&
    getLocalBookings().some((b) => {
      const refUpper = movementRef.trim().toUpperCase();
      const s = (b.status || "").toUpperCase();
      const c = (b.confirmation_status || "").toUpperCase();
      const isConf =
        s.includes("CONFIRM") || c === "CONFIRMED" || s === "LOADED" || s === "IN TRANSIT";
      if (!isConf) return false;
      return (
        b.booking_reference?.trim().toUpperCase() === refUpper ||
        b.movement_number?.trim().toUpperCase() === refUpper ||
        b.reference?.trim().toUpperCase() === refUpper ||
        b.id?.trim().toUpperCase() === refUpper
      );
    }),
  );

  const textLower = `${email.subject} ${email.body} ${email.snippet || ""}`.toLowerCase();
  const hasConfirmKeyword =
    textLower.includes("booking confirmed") ||
    textLower.includes("space confirmed") ||
    textLower.includes("booking is confirmed") ||
    textLower.includes("space is confirmed") ||
    textLower.includes("booking has been confirmed") ||
    textLower.includes("we confirm") ||
    textLower.includes("pleased to confirm") ||
    textLower.includes("happy to confirm") ||
    textLower.includes("allocation confirmed") ||
    textLower.includes("booking approved") ||
    textLower.includes("booking accepted") ||
    textLower.includes("space secured") ||
    textLower.includes("confirmed as booked") ||
    textLower.includes("confirmed for sailing") ||
    textLower.includes("confirmed on vessel") ||
    textLower.includes("confirmed with carrier");

  const isConfirmed =
    email.confirmationStatus === "CONFIRMED" ||
    email.emailType === "BOOKING_CONFIRMATION" ||
    activeConfStatus === "CONFIRMED" ||
    isMovementAlreadyAutoConfirmed ||
    detResult?.status === "CONFIRMED" ||
    isLinkedBookingConfirmed ||
    hasConfirmKeyword;

  const handleReevaluateConfirmation = async () => {
    setIsDetecting(true);
    try {
      const res = await fetch("/api/emails/detect-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailMessageId: email.id,
          subject: email.subject,
          body: email.body,
          snippet: email.snippet,
          senderEmail: email.fromEmail,
          senderName: email.fromName,
          movementNumber: email.movementNumber,
          forwarderName: email.forwarderName,
          matchStatus: email.matchStatus,
        }),
      });
      const data = await res.json();
      if (data.success && data.detection) {
        setLocalConfirmation({
          status: data.detection.confirmationStatus,
          confidence: data.detection.confidence,
          reason: data.detection.reason,
          detectedBy: data.detection.detectedBy,
        });
        toast.success(`Classification: ${data.detection.confirmationStatus}`);
      } else {
        toast.error("Could not run confirmation detector");
      }
    } catch {
      toast.error("Failed to connect to confirmation detection engine");
    } finally {
      setIsDetecting(false);
    }
  };

  const handleExecuteStep5Confirmation = async () => {
    setIsConfirmingMovement(true);
    try {
      const ref = email.movementNumber || email.bookingReference;
      const res = await fetch("/api/movements/auto-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: email.bookingId,
          movementNumber: ref,
          forwarderId: email.forwarderId,
          forwarderName: email.forwarderName,
          emailMessageId: email.id,
          gmailMessageId: email.gmailMessageId,
          gmailThreadId: email.gmailThreadId,
          senderEmail: email.fromEmail,
          senderName: email.fromName,
          direction: email.direction || "inbound",
          matchStatus: email.matchStatus || "MATCHED",
          matchedBy: email.matchedBy || "MOVEMENT_NUMBER",
          isForwarderValidated: Boolean(email.forwarderId || email.forwarderName),
          confirmationStatus: activeConfStatus,
          confidence: activeConfidence,
          reason: activeReason,
          detectedBy: activeDetectedBy,
        }),
      });
      const result = await res.json();
      if (result) {
        setStep5Result(result);

        const targetRef = email.movementNumber || email.bookingReference || result.movementNumber;
        const targetId = email.bookingId || result.bookingId || targetRef;

        if (targetId) {
          updateLocalBooking(targetId, {
            status: "Booking Confirmed",
            confirmation_status: "CONFIRMED",
            confirmed_at: new Date().toISOString(),
            confirmed_by: email.forwarderName || "Forwarder Confirmation Engine",
            confirmation_email_id: email.id,
          });
        }
        if (targetRef && targetRef !== targetId) {
          updateLocalBooking(targetRef, {
            status: "Booking Confirmed",
            confirmation_status: "CONFIRMED",
            confirmed_at: new Date().toISOString(),
            confirmed_by: email.forwarderName || "Forwarder Confirmation Engine",
            confirmation_email_id: email.id,
          });
        }

        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("nashmia_booking_confirmed", {
              detail: {
                bookingId: targetId,
                movementNumber: targetRef,
                bookingReference: targetRef,
                status: "Booking Confirmed",
                confirmedBy: email.forwarderName || "Forwarder",
              },
            }),
          );
          window.dispatchEvent(
            new CustomEvent("nashmia_booking_status_updated", {
              detail: {
                bookingId: targetId,
                movementNumber: targetRef,
                bookingReference: targetRef,
                status: "Booking Confirmed",
              },
            }),
          );
          window.dispatchEvent(
            new CustomEvent("supabase_realtime_bookings_change", {
              detail: { updated: true, movementNumber: targetRef },
            }),
          );
          window.dispatchEvent(
            new CustomEvent("nashmia_bookings_updated", {
              detail: { updated: true, movementNumber: targetRef },
            }),
          );
        }

        void queryClient.invalidateQueries({ queryKey: ["booking-requests"] });
        void queryClient.invalidateQueries({ queryKey: ["bookings"] });
        void queryClient.invalidateQueries({ queryKey: ["movements"] });

        toast.success(
          targetRef ? `Movement ${targetRef} confirmed!` : "Booking confirmation step updated",
        );
      }
    } catch {
      toast.error("Confirmation update failed");
    } finally {
      setIsConfirmingMovement(false);
    }
  };

  const handleSendQuickReply = async () => {
    if (!quickReplyText.trim()) return;
    setIsSendingQuickReply(true);
    try {
      const res = await fetch("/api/emails/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: senderEmail,
          subject: email.subject.startsWith("Re:") ? email.subject : `Re: ${email.subject}`,
          body: quickReplyText,
          threadId: email.gmailThreadId || email.threadId,
          gmailThreadId: email.gmailThreadId,
          bookingId: email.bookingId,
          movementNumber: email.movementNumber || email.bookingReference,
          bookingReference: email.bookingReference,
          forwarderId: email.forwarderId,
          emailType:
            email.emailType && email.emailType !== "GENERAL" && email.emailType !== "SYSTEM"
              ? email.emailType
              : "BOOKING_UPDATE",
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Reply dispatched");
        setQuickReplyText("");
      } else {
        toast.error(data.error || "Failed to send reply");
      }
    } catch {
      toast.error("Network error sending reply");
    } finally {
      setIsSendingQuickReply(false);
    }
  };

  const senderInitials =
    senderName
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "EM";

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden select-none">
      {/* 1. Minimal Action Toolbar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-100 dark:border-white/[0.06] shrink-0">
        <div className="flex items-center gap-1.5">
          {onMobileBack && (
            <button
              type="button"
              onClick={onMobileBack}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer mr-1"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back</span>
            </button>
          )}

          {onOpenDraftModal && (
            <button
              type="button"
              onClick={() => onOpenDraftModal(email)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              {email.status === "DRAFT" ? (
                <>
                  <FileEdit className="size-3.5" />
                  <span>Edit Draft</span>
                </>
              ) : (
                <>
                  <Reply className="size-3.5" />
                  <span>Reply</span>
                </>
              )}
            </button>
          )}

          {email.status === "FAILED" && onRetry && (
            <button
              type="button"
              onClick={() => onRetry(email)}
              disabled={isRetrying}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={cn("size-3.5", isRetrying && "animate-spin")} />
              <span>{isRetrying ? "Retrying..." : "Retry"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsStarred((v) => !v)}
            title="Star message"
            aria-label="Star message"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-400 dark:text-zinc-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            <Star
              className={cn(
                "size-4",
                isStarred && "fill-amber-400 text-amber-400 stroke-amber-400",
              )}
            />
          </button>
        </div>

        {/* Right Pagination */}
        <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-zinc-500 tabular-nums">
          <span>
            {currentIndex + 1} of {totalCount}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIndex <= 0}
              title="Previous email"
              aria-label="Previous email"
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-zinc-300 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex >= totalCount - 1}
              title="Next email"
              aria-label="Next email"
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-zinc-300 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Subject & Sender Header */}
      <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 dark:border-white/[0.06] space-y-4 shrink-0">
        <h2 className="text-lg sm:text-xl font-bold text-slate-950 dark:text-zinc-100 tracking-tight leading-snug">
          {email.subject}
        </h2>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-full grid place-items-center bg-slate-100 dark:bg-[#161922] text-slate-700 dark:text-zinc-200 font-semibold text-xs shrink-0">
              {senderInitials}
            </div>
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-slate-900 dark:text-zinc-100 truncate leading-tight">
                {senderName}
              </p>
              <p className="text-xs text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                {senderEmail}
              </p>
            </div>
          </div>

          <span className="text-xs text-slate-400 dark:text-zinc-500 font-medium whitespace-nowrap shrink-0 tabular-nums">
            {formattedTime}
          </span>
        </div>

        {/* Clean Single Confirmation Strip */}
        {isConfirmed && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/[0.08] border border-emerald-200/80 dark:border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                  Booking Confirmed
                </span>
                {movementRef && (
                  <>
                    <span className="text-emerald-400 dark:text-emerald-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                      {movementRef}
                    </span>
                  </>
                )}
                <span className="text-emerald-400 dark:text-emerald-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-emerald-800/90 dark:text-emerald-300/90 truncate">
                  {email.forwarderName ? `${email.forwarderName} confirmed space` : "Space secured"}
                </span>
              </div>
            </div>

            {movementRef && (
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors shrink-0 self-start sm:self-center cursor-pointer"
              >
                <span>View Movement</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. Scrollable Body, Attachments & Lifecycle */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6 select-text scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-white/10">
        <div className="text-[14px] text-slate-700 dark:text-zinc-300 leading-[1.7] font-normal whitespace-pre-wrap">
          {email.body || email.snippet || "(No message body content provided)"}
        </div>

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Paperclip className="size-3.5 text-slate-500 dark:text-zinc-400" />
                <span className="tabular-nums">{attachments.length} Attachments</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  attachments.forEach((att) => {
                    const filename = att.filename || att.name || "attachment";
                    if (att.data) {
                      try {
                        const cleanBase64 = att.data.replace(/-/g, "+").replace(/_/g, "/");
                        const binary = atob(cleanBase64);
                        const bytes = new Uint8Array(binary.length);
                        for (let i = 0; i < binary.length; i++) {
                          bytes[i] = binary.charCodeAt(i);
                        }
                        const blob = new Blob([bytes], {
                          type: att.mimeType || "application/octet-stream",
                        });
                        const blobUrl = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = blobUrl;
                        a.download = filename;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(blobUrl);
                        return;
                      } catch {
                        // ignore
                      }
                    }
                    if (att.url && att.url !== "#") {
                      const a = document.createElement("a");
                      a.href = att.url;
                      a.download = filename;
                      a.target = "_blank";
                      a.rel = "noopener noreferrer";
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      return;
                    }
                    const msgId = att.gmailMessageId || email.gmailMessageId;
                    if (att.attachmentId && msgId) {
                      const downloadEndpoint = `/api/gmail/attachment?messageId=${encodeURIComponent(msgId)}&attachmentId=${encodeURIComponent(att.attachmentId)}&filename=${encodeURIComponent(filename)}&mimeType=${encodeURIComponent(att.mimeType || "application/octet-stream")}`;
                      const a = document.createElement("a");
                      a.href = downloadEndpoint;
                      a.download = filename;
                      a.target = "_blank";
                      a.rel = "noopener noreferrer";
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }
                  });
                  toast.success(`Downloading ${attachments.length} attachment(s)...`);
                }}
                className="text-xs font-medium text-slate-600 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:underline cursor-pointer"
              >
                Download All
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {attachments.map((att, idx) => {
                const rawName = String(att.filename || att.name || "Attachment.pdf").trim();
                const key = `${rawName}-${att.size}`;
                const isSaving = Boolean(savingAttMap[key]);
                const isSaved = Boolean(savedAttMap[key]);

                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="size-8 rounded-lg bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/10 grid place-items-center shrink-0">
                        <FileText className="size-4 text-slate-600 dark:text-zinc-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-xs font-medium text-slate-800 dark:text-zinc-100 truncate"
                          title={rawName}
                        >
                          {rawName}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-zinc-500">{att.size}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveAttachmentToDocuments(att as Record<string, unknown>, true)
                        }
                        disabled={isSaving}
                        className={cn(
                          "px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer",
                          isSaved
                            ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06]",
                        )}
                      >
                        {isSaving ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : isSaved ? (
                          <Check className="size-3" />
                        ) : (
                          <FolderPlus className="size-3" />
                        )}
                        <span>{isSaved ? "Saved" : isSaving ? "Saving" : "Save"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const filename = att.filename || att.name || "attachment";
                          if (att.data) {
                            try {
                              const cleanBase64 = att.data.replace(/-/g, "+").replace(/_/g, "/");
                              const binary = atob(cleanBase64);
                              const bytes = new Uint8Array(binary.length);
                              for (let i = 0; i < binary.length; i++) {
                                bytes[i] = binary.charCodeAt(i);
                              }
                              const blob = new Blob([bytes], {
                                type: att.mimeType || "application/octet-stream",
                              });
                              const blobUrl = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = blobUrl;
                              a.download = filename;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              URL.revokeObjectURL(blobUrl);
                              toast.success(`Downloaded ${filename}`);
                              return;
                            } catch {
                              // ignore
                            }
                          }
                          if (att.url && att.url !== "#") {
                            const a = document.createElement("a");
                            a.href = att.url;
                            a.download = filename;
                            a.target = "_blank";
                            a.rel = "noopener noreferrer";
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            toast.success(`Downloading ${filename}...`);
                            return;
                          }
                          const msgId = att.gmailMessageId || email.gmailMessageId;
                          if (att.attachmentId && msgId) {
                            const downloadEndpoint = `/api/gmail/attachment?messageId=${encodeURIComponent(msgId)}&attachmentId=${encodeURIComponent(att.attachmentId)}&filename=${encodeURIComponent(filename)}&mimeType=${encodeURIComponent(att.mimeType || "application/octet-stream")}`;
                            const a = document.createElement("a");
                            a.href = downloadEndpoint;
                            a.download = filename;
                            a.target = "_blank";
                            a.rel = "noopener noreferrer";
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            toast.success(`Downloading ${filename}...`);
                            return;
                          }
                          toast.info(`Attachment "${filename}" is syncing from Gmail.`);
                        }}
                        title={`Download ${rawName}`}
                        aria-label={`Download ${rawName}`}
                        className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-white dark:hover:bg-[#111318] transition-colors cursor-pointer"
                      >
                        <Download className="size-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Booking Lifecycle & Thread Details */}
        {(email.bookingReference || email.direction === "inbound" || email.status === "FAILED") && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setIsSystemDetailsOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="size-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                <span className="truncate">
                  Booking Lifecycle {email.bookingReference ? `· ${email.bookingReference}` : ""}
                </span>
                {isMovementAlreadyAutoConfirmed && (
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                    · Confirmed
                  </span>
                )}
              </div>
              {isSystemDetailsOpen ? (
                <ChevronUp className="size-4 text-slate-400 dark:text-zinc-500 shrink-0" />
              ) : (
                <ChevronDown className="size-4 text-slate-400 dark:text-zinc-500 shrink-0" />
              )}
            </button>

            {isSystemDetailsOpen && (
              <div className="mt-2 p-4 rounded-xl bg-white dark:bg-[#161922]/70 border border-slate-200/80 dark:border-white/10 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-semibold text-slate-900 dark:text-zinc-100">
                    Validation: {activeConfStatus}
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={isDetecting}
                      onClick={handleReevaluateConfirmation}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-700 dark:text-zinc-200 font-medium cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={cn("size-3", isDetecting && "animate-spin")} />
                      <span>Re-scan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDrawerOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-700 dark:text-zinc-200 font-medium cursor-pointer"
                    >
                      <FileCheck2 className="size-3.5" />
                      <span>View Lifecycle</span>
                    </button>
                    <button
                      type="button"
                      disabled={isConfirmingMovement}
                      onClick={handleExecuteStep5Confirmation}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 font-medium cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={cn("size-3", isConfirmingMovement && "animate-spin")} />
                      <span>Confirm Movement</span>
                    </button>
                  </div>
                </div>

                <p className="text-slate-500 dark:text-zinc-400 text-xs leading-relaxed">
                  {activeReason}
                </p>

                {threadMessages.length > 1 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                    <span className="font-semibold text-slate-800 dark:text-zinc-100 block">
                      Thread ({threadMessages.length} messages)
                    </span>
                    <div className="space-y-1.5">
                      {threadMessages.map((msg, i) => (
                        <div
                          key={msg.id}
                          onClick={() => onSelectEmail?.(msg)}
                          className={cn(
                            "p-2 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-2",
                            msg.id === email.id
                              ? "bg-slate-100 dark:bg-white/[0.08] border-slate-300 dark:border-white/20 font-semibold text-slate-950 dark:text-white"
                              : "bg-slate-50 dark:bg-[#111318] border-slate-200/80 dark:border-white/10 hover:bg-slate-100/70 dark:hover:bg-white/[0.06] text-slate-700 dark:text-zinc-300",
                          )}
                        >
                          <span className="truncate">
                            {i + 1}. {msg.fromName || msg.fromEmail} — {msg.subject}
                          </span>
                          <span className="text-[11px] text-slate-400 dark:text-zinc-500 whitespace-nowrap tabular-nums">
                            {formatCardTimestamp(msg.sentAt || msg.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Minimal Quick Reply Bar */}
      <div className="px-4 sm:px-6 py-3.5 border-t border-slate-100 dark:border-white/[0.06] bg-white dark:bg-[#111318] shrink-0">
        <div className="flex items-center gap-2.5 bg-slate-50/80 dark:bg-[#161922] rounded-xl border border-slate-200/80 dark:border-white/10 px-3.5 py-2 focus-within:bg-white dark:focus-within:bg-[#161922] focus-within:border-slate-400 dark:focus-within:border-white/25 transition-colors">
          <div className="size-7 rounded-full grid place-items-center bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-semibold text-[11px] shrink-0">
            {currentUserInitial}
          </div>
          <input
            type="text"
            value={quickReplyText}
            onChange={(e) => setQuickReplyText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendQuickReply()}
            placeholder={`Reply to ${senderName}...`}
            className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSendQuickReply}
            disabled={isSendingQuickReply || !quickReplyText.trim()}
            aria-label="Send quick reply"
            className="size-8 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 grid place-items-center transition-colors disabled:opacity-35 cursor-pointer shrink-0"
          >
            <Send className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Connected Movement Drawer */}
      {isDrawerOpen && (
        <Suspense fallback={null}>
          <MovementLifecycleDrawer
            isOpen={isDrawerOpen}
            onClose={() => setIsDrawerOpen(false)}
            bookingId={email.bookingId}
            initialReference={email.movementNumber || email.bookingReference}
          />
        </Suspense>
      )}
    </div>
  );
}
