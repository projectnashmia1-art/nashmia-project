import { useState, useEffect, useRef, useCallback } from "react";
import { useGmail } from "@/lib/use-gmail";
import { Button } from "@/components/ui/button";
import { showPillToast } from "@/lib/pill-toast";
import { useVerticalSwipeGesture } from "@/hooks/use-vertical-swipe-gesture";
import {
  Mail,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Clock,
  Radio,
  Calendar,
  Layers,
  FileText,
  Unlink,
} from "lucide-react";
import { cn } from "@/lib/utils";

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return "Never";
  const then = new Date(dateStr).getTime();
  if (isNaN(then)) return "Never";
  const now = Date.now();
  const diffSec = Math.max(0, Math.floor((now - then) / 1000));

  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec} seconds ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return "1 minute ago";
  if (diffMin < 60) return `${diffMin} minutes ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return "1 hour ago";
  if (diffHours < 24) return `${diffHours} hours ago`;
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function GmailIntegrationSection() {
  const {
    isConnected,
    isConnecting,
    googleEmail,
    displayName,
    avatarUrl,
    lastSyncAt,
    connect,
    disconnect,
    syncInboxToApp,
  } = useGmail();

  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [showDisconnectModal, setShowDisconnectModal] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [, setTick] = useState(0);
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

  const disconnectBackdropRef = useRef<HTMLDivElement>(null);
  const handleDisconnectDragProgress = useCallback((progress: number) => {
    const el = disconnectBackdropRef.current;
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

  const { setElementRef: setDisconnectSheetRef, setHandleRef: setDisconnectHandleRef } =
    useVerticalSwipeGesture<HTMLDivElement>({
      onDismiss: () => {
        if (!isDisconnecting) setShowDisconnectModal(false);
      },
      enabled: isMobileViewport && showDisconnectModal && !isDisconnecting,
      onDragProgress: handleDisconnectDragProgress,
    });

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSyncNow = async () => {
    setIsManualSyncing(true);
    try {
      const result = await syncInboxToApp();
      showPillToast.success(
        `Synchronized ${result.imported} new email message(s).`,
        "Inbox Up to Date",
      );
    } catch {
      showPillToast.error("Failed to perform immediate synchronization.", "Sync Notice");
    } finally {
      setIsManualSyncing(false);
    }
  };

  const handleConfirmDisconnect = async () => {
    setIsDisconnecting(true);
    try {
      await disconnect();
      setShowDisconnectModal(false);
    } catch {
      showPillToast.error("Failed to disconnect Gmail account.", "Notice");
    } finally {
      setIsDisconnecting(false);
    }
  };

  const initialLetter = (googleEmail ? googleEmail[0] : "G").toUpperCase();

  return (
    <div className="space-y-6">
      {/* Main Connection Card */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 dark:border-white/[0.08] pb-5">
          <div className="flex items-start gap-3.5">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName || "Gmail User"}
                className="size-12 rounded-xl border border-slate-200 dark:border-white/10 object-cover shrink-0"
              />
            ) : (
              <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-950 dark:bg-white text-base font-semibold text-white dark:text-slate-950">
                {isConnected ? initialLetter : <Mail className="size-5" />}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                  {isConnected
                    ? displayName || "Connected Gmail Account"
                    : "Google Workspace / Gmail"}
                </h3>

                {isConnected ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Connected · Real-Time Sync
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-zinc-500">
                    <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600" />
                    Not Connected
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                {isConnected && googleEmail ? (
                  <span className="font-mono text-slate-700 dark:text-zinc-300">{googleEmail}</span>
                ) : (
                  "Connect your business Gmail to sync booking notices, forwarder quotes, and cut-off alerts."
                )}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {isConnected ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSyncNow}
                  disabled={isManualSyncing}
                  className="h-9 gap-1.5 rounded-xl border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
                >
                  <RefreshCw className={cn("size-3.5", isManualSyncing && "animate-spin")} />
                  <span>{isManualSyncing ? "Syncing..." : "Sync Now"}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowDisconnectModal(true)}
                  className="h-9 gap-1.5 rounded-xl border-rose-200 dark:border-rose-500/30 bg-white dark:bg-rose-500/10 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/20 cursor-pointer"
                >
                  <Unlink className="size-3.5" />
                  <span>Disconnect</span>
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={() => void connect()}
                disabled={isConnecting}
                className="h-9 gap-2 rounded-xl bg-slate-950 dark:bg-white text-xs font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
              >
                {isConnecting ? (
                  <>
                    <RefreshCw className="size-3.5 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <Mail className="size-3.5" />
                    <span>Connect Gmail</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Sync Status & Metrics */}
        {isConnected ? (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-white/10 rounded-xl border border-slate-200/80 dark:border-white/10">
            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                <Clock className="size-3.5" />
                <span>Last Synchronized</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold tabular-nums text-slate-950 dark:text-zinc-100">
                {formatRelativeTime(lastSyncAt)}
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-slate-400 dark:text-zinc-500">
                {lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString() : "Pending first run"}
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                <Radio className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Background Sync</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                Real-Time (3s)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-500">
                Server push active
              </p>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400">
                <ShieldCheck className="size-3.5" />
                <span>Connection State</span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-950 dark:text-zinc-100">
                Persistent
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-500">
                Tokens auto-refreshed server-side
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/50 dark:bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  Background Synchronization
                </p>
                <p className="mt-0.5 text-amber-700 dark:text-amber-300/80 leading-relaxed">
                  Once linked, Gmail stays connected across sessions and streams booking threads and
                  PDF cut-off dates automatically.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Feature Highlights Grid */}
        <div className="mt-6 border-t border-slate-100 dark:border-white/[0.08] pt-5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Automated Logistics Features
          </h4>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                icon: Calendar,
                title: "Automatic Cut-Off Extraction",
                desc: "Parses Cargo/CY, SI, VGM, and documentation deadlines from emails and PDFs.",
              },
              {
                icon: CheckCircle2,
                title: "48-Hour Deadline Reminders",
                desc: "Dispatches alerts 48 hours prior to container cut-offs directly to your feed.",
              },
              {
                icon: Layers,
                title: "Movement Lifecycle Matching",
                desc: "Links booking references and updates movement statuses automatically.",
              },
              {
                icon: FileText,
                title: "Permanent Supabase Storage",
                desc: "Messages, threads, and attachments are archived in PostgreSQL.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] p-3.5"
                >
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200">
                    <Icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      {feat.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Disconnect Confirmation Sheet / Modal */}
      {showDisconnectModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => {
            if (!isDisconnecting) setShowDisconnectModal(false);
          }}
        >
          <div
            ref={disconnectBackdropRef}
            className="fixed inset-0 bg-slate-900/55 dark:bg-black/75 animate-modal-backdrop"
            aria-hidden="true"
          />
          <div
            ref={setDisconnectSheetRef}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-md rounded-t-[24px] rounded-b-none sm:rounded-2xl border-t sm:border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 shadow-xl animate-sheet-mobile sm:animate-modal-card overscroll-y-contain outline-none"
          >
            {/* Mobile Drag Handle */}
            <div
              ref={setDisconnectHandleRef}
              data-swipe-handle="true"
              className="group mx-auto mb-2 flex h-8 w-full cursor-grab touch-none items-center justify-center pt-1.5 pb-1 sm:hidden active:cursor-grabbing select-none"
              aria-label="Drag down to dismiss"
            >
              <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-zinc-600 transition-[width,background-color] duration-150 group-hover:bg-slate-400 group-active:w-14" />
            </div>

            <div data-sheet-header="true" className="flex items-start gap-3.5">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <AlertCircle className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                  Disconnect Gmail Account?
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Disconnecting will stop background email synchronization and automatic cut-off
                  detection for{" "}
                  <strong className="text-slate-900 dark:text-zinc-100">{googleEmail}</strong>.
                  Existing synced emails remain safely stored.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-white/[0.08] pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDisconnectModal(false)}
                disabled={isDisconnecting}
                className="h-9 rounded-xl border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-zinc-300"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmDisconnect}
                disabled={isDisconnecting}
                className="h-9 rounded-xl bg-rose-600 text-xs font-medium text-white hover:bg-rose-700"
              >
                {isDisconnecting ? "Disconnecting..." : "Yes, Disconnect"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
