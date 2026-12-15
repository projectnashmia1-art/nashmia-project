import { AlertTriangle, RotateCw } from "lucide-react";

interface DataLoadingErrorStateProps {
  title?: string;
  message?: string;
  error?: unknown;
  onRetry: () => void;
  isRetrying?: boolean;
  className?: string;
}

export function DataLoadingErrorState({
  title = "Unable to load data",
  message = "The database request encountered a connection error or service timeout. Existing data could not be synchronized.",
  error,
  onRetry,
  isRetrying = false,
  className = "",
}: DataLoadingErrorStateProps) {
  const errorMessage =
    error instanceof Error ? error.message : typeof error === "string" ? error : null;

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-2xl border border-rose-200/80 dark:border-rose-500/30 bg-white dark:bg-[#111318] px-6 py-16 text-center shadow-2xs ${className}`}
    >
      <div className="grid size-16 place-items-center rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 shadow-2xs">
        <AlertTriangle className="size-8 stroke-[1.75]" />
      </div>
      <h3 className="mt-5 text-[20px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-[13.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
        {message}
      </p>

      {errorMessage && (
        <div className="mt-3.5 max-w-md rounded-xl border border-rose-100 dark:border-rose-500/20 bg-rose-50/60 dark:bg-rose-500/10 px-3.5 py-2 text-left">
          <p className="font-mono text-[12px] text-rose-700 dark:text-rose-300 break-words">
            {errorMessage}
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 disabled:opacity-60 px-6 text-[13.5px] font-semibold text-white dark:text-slate-950 shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
        >
          <RotateCw className={`size-4 ${isRetrying ? "animate-spin" : ""}`} />
          <span>{isRetrying ? "Retrying..." : "Retry Connection"}</span>
        </button>
      </div>
    </div>
  );
}
