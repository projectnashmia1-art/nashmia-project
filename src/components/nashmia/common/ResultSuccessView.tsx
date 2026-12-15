import React from "react";
import { X } from "lucide-react";
import { ResultModalIllustration } from "./ResultModalIllustration";

export interface ResultSuccessViewProps {
  type?: "success" | "error";
  title?: string;
  message?: string;
  entityName?: string;
  entitySubtitle?: string;
  actionText?: string;
  onAction: () => void;
  onClose: () => void;
}

export function ResultSuccessView({
  type = "success",
  title,
  message,
  entityName,
  entitySubtitle,
  actionText,
  onAction,
  onClose,
}: ResultSuccessViewProps) {
  const isSuccess = type === "success";

  const defaultTitle = isSuccess ? "Success!" : "Sorry :(";
  const defaultMessage = isSuccess
    ? "Thank you for waiting. Your data has been approved."
    : "Your request couldn't be processed by the system.";
  const defaultActionText = isSuccess ? "OKAY" : "TRY AGAIN";

  return (
    <div className="relative w-full text-center px-4 py-3 sm:px-6 animate-in fade-in-50 zoom-in-95 duration-200">
      {/* Minimal Close Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialog"
        className="absolute -top-1 -right-1 sm:top-0 sm:right-0 z-20 flex size-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-500 dark:text-zinc-400 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-zinc-100 active:scale-95 cursor-pointer"
      >
        <X className="size-4 stroke-[2]" />
      </button>

      {/* Top Graphic Illustration */}
      <div className="flex justify-center pt-2 pb-1">
        <ResultModalIllustration type={type} className="w-36 h-36" />
      </div>

      {/* Title */}
      <h3
        className={`text-2xl font-bold tracking-tight leading-tight ${
          isSuccess
            ? "text-slate-950 dark:text-zinc-100"
            : "text-amber-700 dark:text-amber-400"
        }`}
      >
        {title || defaultTitle}
      </h3>

      {/* Description */}
      <p className="mx-auto mt-2 max-w-[280px] text-[13.5px] leading-relaxed text-slate-500 dark:text-zinc-400">
        {message || defaultMessage}
      </p>

      {/* Entity Summary (if provided) */}
      {entityName && (
        <div className="mt-3.5 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161922] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-zinc-200">
          <span className="truncate max-w-[200px]">{entityName}</span>
          {entitySubtitle && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">
                ·
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                {entitySubtitle}
              </span>
            </>
          )}
        </div>
      )}

      {/* Main Action Button */}
      <div className="mt-6 pt-1">
        <button
          type="button"
          onClick={onAction}
          className={`w-full h-10 px-5 rounded-lg font-semibold text-[13px] tracking-wide transition-colors duration-150 cursor-pointer active:scale-[0.99] ${
            isSuccess
              ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200"
              : "bg-amber-600 hover:bg-amber-700 text-white"
          }`}
        >
          {actionText || defaultActionText}
        </button>
      </div>
    </div>
  );
}
