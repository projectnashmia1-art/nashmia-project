import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import {
  fetchEmailsFromSupabase,
  calculateEmailStatistics,
  calculateFolderCounts,
  saveDraftEmailInSupabase,
  sendEmailThroughBackend,
  retrySendEmailInSupabase,
  invalidateLiveGmailCache,
} from "./email-services";
import { subscribeRealtimeEmails } from "./email-realtime-client";
import type {
  EmailMessageRecord,
  EmailStatistics,
  EmailFolderCount,
  EmailFolderId,
  ComposeEmailFormValues,
} from "@/types/email.types";
import { useAuth } from "./auth-context";
import { showPillToast } from "./pill-toast";

export const EMAILS_QUERY_KEY = ["emails"];
let lastGmailCatchupSyncTs = 0;

/**
 * Real-time Supabase hook for Emails page
 */
export function useEmails(selectedFolder: EmailFolderId = "all") {
  const { userId } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...EMAILS_QUERY_KEY, userId],
    queryFn: () => fetchEmailsFromSupabase(userId),
    staleTime: 1000 * 30, // 30s freshness; SSE & GlobalRealtimeHub push instant <50ms updates
    refetchInterval: 30000, // Fallback sync every 30s instead of hammering every 3s
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });

  // Throttled catch-up sync (at most once every 30s) when Emails mounts or window regains focus
  useEffect(() => {
    let active = true;
    const runCatchup = async () => {
      const now = Date.now();
      if (now - lastGmailCatchupSyncTs < 30000) return;
      lastGmailCatchupSyncTs = now;

      try {
        const res = await fetch("/api/gmail/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, maxResults: 25 }),
        });
        if (active && res.ok) {
          const result = await res.json();
          if (result && (result.newMessages || 0) > 0) {
            void queryClient.invalidateQueries({ queryKey: EMAILS_QUERY_KEY });
          }
        }
      } catch {
        // Silent catch-up
      }
    };

    void runCatchup();

    const handleFocus = () => {
      void runCatchup();
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
    };
  }, [userId, queryClient]);

  // Real-time synchronization with window events and storage
  useEffect(() => {
    const handleUpdate = () => {
      void queryClient.invalidateQueries({ queryKey: EMAILS_QUERY_KEY });
    };

    window.addEventListener("nashmia_booking_confirmed", handleUpdate);
    window.addEventListener("nashmia_booking_status_updated", handleUpdate);
    window.addEventListener("supabase_realtime_bookings_change", handleUpdate);
    window.addEventListener("nashmia_bookings_updated", handleUpdate);
    window.addEventListener("nashmia_emails_updated", handleUpdate);
    window.addEventListener("nashmia:email-sent", handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener("nashmia_booking_confirmed", handleUpdate);
      window.removeEventListener("nashmia_booking_status_updated", handleUpdate);
      window.removeEventListener("supabase_realtime_bookings_change", handleUpdate);
      window.removeEventListener("nashmia_bookings_updated", handleUpdate);
      window.removeEventListener("nashmia_emails_updated", handleUpdate);
      window.removeEventListener("nashmia:email-sent", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [queryClient]);

  // Instant Server-Sent Events (SSE) push listener — updates UI in <50ms without waiting for poll
  useEffect(() => {
    const unsubscribe = subscribeRealtimeEmails((payload) => {
      if ((payload.event === "email:new" || payload.event === "email:sent") && payload.email) {
        const pushed = payload.email;
        invalidateLiveGmailCache();

        const incomingRecord: EmailMessageRecord = {
          id: pushed.id,
          threadId: pushed.threadId,
          userId: pushed.userId,
          fromEmail: pushed.fromEmail,
          fromName: pushed.fromName ?? null,
          toEmail: pushed.toEmail,
          toName: pushed.toName ?? null,
          subject: pushed.subject,
          body: pushed.body,
          bodyHtml: pushed.bodyHtml ?? null,
          snippet: pushed.snippet ?? null,
          emailType: (pushed.emailType as EmailMessageRecord["emailType"]) || "BOOKING_UPDATE",
          status: (pushed.status as EmailMessageRecord["status"]) || "SENT",
          direction: pushed.direction || "inbound",
          gmailMessageId: pushed.gmailMessageId ?? null,
          gmailThreadId: pushed.gmailThreadId ?? null,
          bookingId: pushed.bookingId ?? null,
          bookingReference: pushed.bookingReference ?? null,
          movementNumber: pushed.movementNumber ?? null,
          forwarderId: pushed.forwarderId ?? null,
          createdAt: pushed.createdAt,
          updatedAt: pushed.updatedAt,
          sentAt: pushed.sentAt ?? null,
          attachments: (pushed.attachments || []).map((a) => ({
            name: a.name || a.filename || "Attachment",
            filename: a.filename || a.name,
            size: a.size !== undefined ? String(a.size) : "—",
            mimeType: a.mimeType,
            attachmentId: a.attachmentId,
            gmailMessageId: pushed.gmailMessageId || undefined,
          })),
          confirmationStatus:
            (pushed.confirmationStatus as EmailMessageRecord["confirmationStatus"]) ?? null,
          confirmationConfidence: pushed.confirmationConfidence,
          confirmationReason: pushed.confirmationReason ?? null,
          confirmationDetectedBy:
            pushed.confirmationDetectedBy as EmailMessageRecord["confirmationDetectedBy"],
        };

        // Immediately inject/upsert into React Query cache so UI displays the email right away
        queryClient.setQueriesData<EmailMessageRecord[]>({ queryKey: EMAILS_QUERY_KEY }, (prev) => {
          const current = Array.isArray(prev) ? prev : [];
          const idx = current.findIndex(
            (item) =>
              item.id === incomingRecord.id ||
              (incomingRecord.gmailMessageId &&
                item.gmailMessageId === incomingRecord.gmailMessageId),
          );
          if (idx >= 0) {
            const updated = [...current];
            updated[idx] = { ...current[idx], ...incomingRecord };
            return updated;
          }
          return [incomingRecord, ...current];
        });

        // Background reconciliation with Supabase for full relational metadata
        void queryClient.invalidateQueries({ queryKey: EMAILS_QUERY_KEY });

        if (
          typeof window !== "undefined" &&
          (payload.confirmationStatus === "CONFIRMED" || payload.actionTaken === "AUTO_CONFIRMED")
        ) {
          window.dispatchEvent(
            new CustomEvent("nashmia_booking_confirmed", {
              detail: {
                bookingId: payload.bookingId,
                movementNumber: payload.movementNumber,
                bookingReference: payload.movementNumber,
                status: "Booking Confirmed",
              },
            }),
          );
        }
      } else if (payload.event === "email:sync" && (payload.newMessages || 0) > 0) {
        invalidateLiveGmailCache();
        void queryClient.invalidateQueries({ queryKey: EMAILS_QUERY_KEY });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [queryClient]);

  // Supabase email_messages / email_threads realtime updates are multiplexed
  // through GlobalRealtimeProvider (one WebSocket channel across the session).

  const allEmails = useMemo(() => query.data || [], [query.data]);

  // Filter emails based on the active folder
  const filteredEmails = useMemo(() => {
    return allEmails.filter((email) => {
      switch (selectedFolder) {
        case "inbox":
          return email.direction === "inbound";
        case "sent":
          return email.status === "SENT";
        case "drafts":
          return email.status === "DRAFT";
        case "pending":
          return email.status === "PENDING" || email.status === "SENDING";
        case "failed":
          return email.status === "FAILED" || email.status === "CANCELLED";
        case "booking":
          return email.emailType.startsWith("BOOKING_") || Boolean(email.bookingId);
        case "system":
          return email.emailType === "SYSTEM";
        case "all":
        default:
          return true;
      }
    });
  }, [allEmails, selectedFolder]);

  const statistics: EmailStatistics = useMemo(
    () => calculateEmailStatistics(allEmails),
    [allEmails],
  );
  const folderCounts: EmailFolderCount = useMemo(
    () => calculateFolderCounts(allEmails),
    [allEmails],
  );

  return {
    ...query,
    allEmails,
    emails: filteredEmails,
    statistics,
    folderCounts,
  };
}

/**
 * Mutation for sending an email
 */
export function useSendEmail() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  return useMutation({
    mutationFn: (values: ComposeEmailFormValues) => sendEmailThroughBackend(userId, values),
    onSuccess: (result, values) => {
      queryClient.invalidateQueries({ queryKey: EMAILS_QUERY_KEY });
      if (result.success) {
        // Dispatch custom event for real-time notification integration
        if (typeof window !== "undefined") {
          const match = `${values.subject} ${values.body}`.match(
            /\b(BK-[A-Z0-9-]+|REQ-[A-Z0-9-]+|REF-[A-Z0-9-]+|GD-[A-Z0-9-]+)\b/i,
          );
          const bookingRef = match ? match[0].toUpperCase() : undefined;

          window.dispatchEvent(
            new CustomEvent("nashmia:email-sent", {
              detail: {
                id: result.emailId || result.gmailMessageId,
                toEmail: values.toEmail,
                toName: values.toName,
                subject: values.subject,
                snippet: values.body ? values.body.slice(0, 100) : values.subject,
                bookingReference: bookingRef,
              },
            }),
          );
        }
      } else {
        const isQuota =
          result.errorMessage?.includes("Quota") ||
          result.errorMessage?.includes("rateLimit") ||
          result.errorMessage?.includes("Units per minute");

        if (isQuota) {
          showPillToast.info(
            "Gmail per-minute user limit reached on Google Cloud. Your message is recorded and queued.",
            "Email Queued (Quota Cooldown)",
          );
        } else {
          showPillToast.error(
            result.errorMessage || "Unable to complete Gmail API delivery.",
            "Email Transmission Failed",
          );
        }
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      const isQuota =
        msg.includes("Quota") || msg.includes("rateLimit") || msg.includes("Units per minute");

      if (isQuota) {
        showPillToast.info(
          "Google Cloud per-minute user limit reached. Please wait ~60s before sending again.",
          "Google API Quota Window Active",
        );
      } else {
        showPillToast.error(msg, "Failed to Send Email");
      }
    },
  });
}

/**
 * Mutation for saving draft
 */
export function useSaveDraft() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  return useMutation({
    mutationFn: (values: ComposeEmailFormValues) => saveDraftEmailInSupabase(userId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EMAILS_QUERY_KEY });
      showPillToast.build("Your message has been safely saved to drafts.", "Draft Saved");
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Could not save draft to database.";
      showPillToast.error(msg, "Failed to Save Draft");
    },
  });
}

/**
 * Mutation for retrying failed email
 */
export function useRetryEmail() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (email: EmailMessageRecord) => retrySendEmailInSupabase(email),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: EMAILS_QUERY_KEY });
      if (res.success) {
        showPillToast.build(
          "Transmission completed via backend.",
          "Email Retried & Sent Successfully",
        );
      } else {
        showPillToast.error(res.errorMessage || "Could not send email.", "Retry Attempt Failed");
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Failed to contact email dispatch service.";
      showPillToast.error(msg, "Retry Failed");
    },
  });
}
