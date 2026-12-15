import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { Mail, Plus, AlertCircle, Menu, RotateCcw } from "lucide-react";
import { useEmails, useRetryEmail } from "@/lib/use-emails";
import { EmailFolderSidebar } from "./EmailFolderSidebar";
import { EmailListPanel } from "./EmailListPanel";
import { EmailPreviewPanel } from "./EmailPreviewPanel";
import { GmailConnectionBanner } from "./GmailConnectionBanner";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import type { EmailFolderId, EmailMessageRecord } from "@/types/email.types";
import { cn } from "@/lib/utils";

import { scheduleIdlePreload } from "@/lib/preload-popups";

const loadComposeEmailModal = () =>
  import("./ComposeEmailModal").then((m) => ({ default: m.ComposeEmailModal }));

const ComposeEmailModal = lazy(loadComposeEmailModal);

interface EmailsManagementPageProps {
  onOpenMobileMenu?: () => void;
}

export function EmailsManagementPage({ onOpenMobileMenu }: EmailsManagementPageProps) {
  const [selectedFolder, setSelectedFolder] = useState<EmailFolderId>("all");
  const [activeFolderTag, setActiveFolderTag] = useState<string | null>(null);
  const [selectedEmail, setSelectedEmail] = useState<EmailMessageRecord | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "preview">("list");
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [draftToEdit, setDraftToEdit] = useState<EmailMessageRecord | null>(null);

  const { emails, allEmails, folderCounts, isLoading, isError, refetch } =
    useEmails(selectedFolder);

  const retryMutation = useRetryEmail();

  useEffect(() => {
    return scheduleIdlePreload("ComposeEmailModal", loadComposeEmailModal, 250);
  }, []);

  const displayedEmails = useMemo(() => {
    if (!activeFolderTag) return emails;
    const tag = activeFolderTag.toLowerCase();
    return emails.filter((e) => {
      const text =
        `${e.subject} ${e.body} ${e.snippet || ""} ${e.toName || ""} ${e.fromName || ""}`.toLowerCase();
      return text.includes(tag);
    });
  }, [emails, activeFolderTag]);

  useEffect(() => {
    if (typeof window === "undefined" || allEmails.length === 0) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const paramEmailId = params.get("emailId");
      const paramMovement = params.get("movement");
      const paramThreadId = params.get("threadId");

      if (paramEmailId) {
        const found = allEmails.find(
          (e) => e.id === paramEmailId || e.gmailMessageId === paramEmailId,
        );
        if (found) {
          setSelectedEmail(found);
          setMobileView("preview");
          return;
        }
      }

      if (paramThreadId) {
        const found = allEmails.find((e) => e.gmailThreadId === paramThreadId);
        if (found) {
          setSelectedEmail(found);
          setMobileView("preview");
          return;
        }
      }

      if (paramMovement) {
        const found = allEmails.find(
          (e) =>
            e.movementNumber?.toLowerCase() === paramMovement.toLowerCase() ||
            e.bookingReference?.toLowerCase() === paramMovement.toLowerCase(),
        );
        if (found) {
          setSelectedEmail(found);
          setMobileView("preview");
          return;
        }
      }
    } catch {
      // ignore
    }
  }, [allEmails]);

  useEffect(() => {
    if (displayedEmails.length === 0) {
      setSelectedEmail(null);
      return;
    }

    setSelectedEmail((prev) => {
      if (!prev) return displayedEmails[0] ?? null;
      const match = displayedEmails.find((e) => e.id === prev.id);
      return match || displayedEmails[0] || null;
    });
  }, [displayedEmails]);

  const handleOpenCompose = () => {
    setDraftToEdit(null);
    setIsComposeOpen(true);
  };

  const handleOpenDraft = (draft: EmailMessageRecord) => {
    setDraftToEdit(draft);
    setIsComposeOpen(true);
  };

  const handleRetryEmail = (email: EmailMessageRecord) => {
    retryMutation.mutate(email);
  };

  const handleSelectEmail = (email: EmailMessageRecord) => {
    setSelectedEmail(email);
    setMobileView("preview");
  };

  return (
    <div className="w-full space-y-5 pb-6 font-sans">
      {/* 1. Minimal Page Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3.5">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Toggle navigation menu"
              className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-200 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] lg:hidden cursor-pointer"
            >
              <Menu className="size-5" />
            </button>
          )}

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-200">
                <Mail className="size-3 text-slate-800 dark:text-zinc-300" />
                Communications
              </span>
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-slate-950 dark:text-zinc-100 leading-tight">
              Emails
            </h1>
            <p className="max-w-2xl text-[13.5px] text-slate-500 dark:text-zinc-400 font-normal">
              Manage booking requests, quotations, confirmations, and shipment updates in one place.
            </p>
          </div>
        </div>

        {/* Primary Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isLoading}
            className="inline-flex h-10 items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-200 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors shrink-0 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            title="Refresh Emails"
          >
            <RotateCcw className={cn("size-3.5", isLoading && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCompose}
            className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Plus className="size-4" />
            <span>Compose Email</span>
          </button>
        </div>
      </header>

      {/* 2. Minimal Gmail Connection Bar */}
      <GmailConnectionBanner onRefreshEmails={refetch} />

      {/* 3. Unified Three-Pane Workspace (Desktop) / Master-Detail (Mobile) */}
      {isError ? (
        <div className="p-10 rounded-2xl border border-red-200 dark:border-red-500/30 bg-white dark:bg-[#111318] text-center space-y-3">
          <AlertCircle className="size-7 text-red-600 dark:text-red-400 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Unable to load emails
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
            Could not reach the mailbox service. Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <RotateCcw className="size-3.5" />
            <span>Try Again</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row items-stretch gap-4 lg:gap-5 min-h-[600px] lg:h-[calc(100vh-230px)]">
          {/* Left Folder Navigation (Desktop) */}
          <div className="hidden lg:flex shrink-0 h-full">
            <EmailFolderSidebar
              selectedFolder={selectedFolder}
              onSelectFolder={(f) => {
                setActiveFolderTag(null);
                setSelectedFolder(f);
              }}
              folderCounts={folderCounts}
              onOpenCompose={handleOpenCompose}
              activeFolderTag={activeFolderTag}
              onSelectFolderTag={(tag) => setActiveFolderTag(tag)}
            />
          </div>

          {/* Mobile Folder Selector (Visible when viewing list on < lg) */}
          <div
            className={cn(
              "lg:hidden w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] gap-3",
              mobileView === "preview" && selectedEmail ? "hidden" : "flex",
            )}
          >
            <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300 shrink-0">
              Mailbox
            </span>
            <LifecycleDropdownSelect
              value={selectedFolder}
              onChange={(val) => {
                setActiveFolderTag(null);
                setSelectedFolder(val as EmailFolderId);
                setMobileView("list");
              }}
              options={[
                { value: "all", label: `All Mail (${folderCounts.all})` },
                { value: "inbox", label: `Inbox (${folderCounts.inbox})` },
                { value: "sent", label: `Sent (${folderCounts.sent})` },
                { value: "drafts", label: `Drafts (${folderCounts.drafts})` },
                { value: "pending", label: `Pending (${folderCounts.pending})` },
                { value: "failed", label: `Failed (${folderCounts.failed})` },
                { value: "booking", label: `Booking Emails (${folderCounts.booking})` },
              ]}
              placeholder="Select Mailbox"
              size="sm"
              activeColor="teal"
              className="flex-1 max-w-xs"
              triggerClassName="w-full"
            />
          </div>

          {/* Center Email List Panel */}
          <div
            className={cn(
              "w-full lg:w-[340px] xl:w-[375px] shrink-0 h-full flex-col",
              mobileView === "preview" && selectedEmail ? "hidden lg:flex" : "flex",
            )}
          >
            <EmailListPanel
              emails={displayedEmails}
              selectedEmailId={selectedEmail?.id || null}
              onSelectEmail={handleSelectEmail}
              isLoading={isLoading}
              onOpenComposeDraft={handleOpenDraft}
              onRetryEmail={handleRetryEmail}
            />
          </div>

          {/* Right Email Preview Panel */}
          <div
            className={cn(
              "w-full lg:flex-1 h-full flex-col",
              mobileView === "preview" && selectedEmail ? "flex" : "hidden lg:flex",
            )}
          >
            <EmailPreviewPanel
              email={selectedEmail}
              allEmails={allEmails}
              isLoading={isLoading}
              onSelectEmail={handleSelectEmail}
              onRetry={handleRetryEmail}
              onOpenDraftModal={handleOpenDraft}
              onMobileBack={() => setMobileView("list")}
              isRetrying={retryMutation.isPending}
            />
          </div>
        </div>
      )}

      {/* Compose & Edit Draft Modal */}
      {isComposeOpen && (
        <Suspense fallback={null}>
          <ComposeEmailModal
            isOpen={isComposeOpen}
            onClose={() => setIsComposeOpen(false)}
            initialDraft={draftToEdit}
          />
        </Suspense>
      )}
    </div>
  );
}
