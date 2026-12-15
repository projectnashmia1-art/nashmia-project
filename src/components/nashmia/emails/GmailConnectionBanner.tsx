import { useState } from "react";
import { RefreshCw, LogOut, ExternalLink } from "lucide-react";
import { useGmail } from "@/lib/use-gmail";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface GmailConnectionBannerProps {
  onRefreshEmails?: () => void;
  className?: string;
}

export function GmailConnectionBanner({ onRefreshEmails, className }: GmailConnectionBannerProps) {
  const {
    isConnected,
    isConnecting,
    googleEmail,
    displayName,
    lastSyncAt,
    connect,
    disconnect,
    syncInboxToApp,
  } = useGmail();

  const [isSyncing, setIsSyncing] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  const handleConnect = async () => {
    const success = await connect();
    if (success && onRefreshEmails) {
      onRefreshEmails();
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const result = await syncInboxToApp();
      toast.success("Inbox Synced", {
        description: `Retrieved latest emails from Gmail. ${result.imported} new messages recorded.`,
      });
      if (onRefreshEmails) onRefreshEmails();
    } catch (err) {
      toast.error("Sync Failed", {
        description: err instanceof Error ? err.message : "Failed to sync Gmail inbox",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    if (isDisconnecting) return;
    setIsDisconnecting(true);
    try {
      await disconnect();
      if (onRefreshEmails) {
        onRefreshEmails();
      }
    } catch (err) {
      toast.error("Disconnect Failed", {
        description: err instanceof Error ? err.message : "Failed to disconnect Gmail",
      });
    } finally {
      setIsDisconnecting(false);
    }
  };

  if (isConnected) {
    return (
      <div
        id="gmail-connected-banner"
        className={cn(
          "rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] px-4 py-3 sm:px-5",
          className,
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Account Profile & Unboxed Metadata */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-semibold text-xs">
              {(displayName?.[0] || googleEmail?.[0] || "G").toUpperCase()}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-slate-900 dark:text-zinc-100 truncate">
                <span className="truncate">{displayName || "Connected Account"}</span>
                <span className="text-slate-300 dark:text-zinc-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                  Gmail Connected
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400 flex-wrap">
                <span className="font-mono text-[11.5px] text-slate-600 dark:text-zinc-300 truncate">
                  {googleEmail}
                </span>
                {lastSyncAt && (
                  <>
                    <span className="text-slate-300 dark:text-zinc-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[11.5px] tabular-nums">
                      Synced{" "}
                      {new Date(lastSyncAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Clean Actions */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={cn(
                  "size-3.5 text-slate-500 dark:text-zinc-400",
                  isSyncing && "animate-spin text-slate-900 dark:text-zinc-100",
                )}
              />
              <span>{isSyncing ? "Syncing..." : "Sync"}</span>
            </button>

            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <ExternalLink className="size-3.5 text-slate-400 dark:text-zinc-500" />
              <span className="hidden sm:inline">Open Gmail</span>
            </a>

            <button
              type="button"
              onClick={handleDisconnect}
              disabled={isDisconnecting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 hover:border-rose-200 dark:hover:border-rose-500/30 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              title="Disconnect Gmail Account"
            >
              <LogOut className={cn("size-3.5", isDisconnecting && "animate-spin")} />
              <span>{isDisconnecting ? "Disconnecting..." : "Disconnect"}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id="gmail-connect-promo-banner"
      className={cn(
        "rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] px-4 py-3.5 sm:px-5",
        className,
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-50 dark:bg-[#161922] border border-slate-200/80 dark:border-white/10">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="size-4.5">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
              <path fill="none" d="M0 0h48v48H0z" />
            </svg>
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
              Connect Gmail for Dispatch & Sync
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 truncate sm:whitespace-normal">
              Send booking RFQs and sync forwarder confirmations directly with your Google account.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleConnect}
          disabled={isConnecting}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors disabled:opacity-60 cursor-pointer shrink-0 self-start sm:self-center whitespace-nowrap"
        >
          <span>{isConnecting ? "Connecting..." : "Connect Google"}</span>
        </button>
      </div>
    </div>
  );
}
