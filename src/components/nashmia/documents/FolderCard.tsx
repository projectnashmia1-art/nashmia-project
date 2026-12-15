import React from "react";
import { cn } from "@/lib/utils";
import type { DriveFolder } from "./documents-data";

interface FolderCardProps {
  folder: DriveFolder;
  isActive?: boolean;
  onClick?: () => void;
}

export function FolderCard({ folder, isActive = false, onClick }: FolderCardProps) {
  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={cn(
        "group relative flex flex-col justify-between cursor-pointer select-none transition-all duration-200 outline-none",
        "h-[150px] w-full min-w-[200px] max-w-[270px] shrink-0",
      )}
    >
      {/* Tabbed Folder Silhouette Container */}
      <div className="absolute inset-0 z-0">
        {isActive ? (
          <svg
            className="w-full h-full drop-shadow-[0_10px_24px_rgba(15,23,42,0.18)] dark:drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
            viewBox="0 0 240 150"
            preserveAspectRatio="none"
            fill="none"
          >
            {/* Folder Silhouette with smooth top-left tab */}
            <path
              d="M0 20C0 8.95431 8.95431 0 20 0H80C90 0 97 6 103 14L109 20H220C231.046 20 240 28.9543 240 40V130C240 141.046 231.046 150 220 150H20C8.95431 150 0 141.046 0 130V20Z"
              className="fill-[#0B0D11] dark:fill-[#181C26]"
            />
          </svg>
        ) : (
          <svg
            className="w-full h-full transition-all duration-200 group-hover:drop-shadow-sm"
            viewBox="0 0 240 150"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M0 20C0 8.95431 8.95431 0 20 0H80C90 0 97 6 103 14L109 20H220C231.046 20 240 28.9543 240 40V130C240 141.046 231.046 150 220 150H20C8.95431 150 0 141.046 0 130V20Z"
              className="fill-white stroke-slate-200 dark:fill-[#111318] dark:stroke-white/10"
              strokeWidth="1.2"
            />
          </svg>
        )}
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col justify-between h-full p-4 pt-5 sm:p-5">
        {/* Top: Shared with Label & Avatar Stack */}
        <div>
          <div
            className={cn(
              "text-[10px] font-semibold tracking-wider uppercase mb-2",
              isActive ? "text-slate-400 dark:text-zinc-400" : "text-slate-400 dark:text-zinc-500",
            )}
          >
            SHARED WITH
          </div>

          <div className="flex items-center -space-x-1.5">
            {folder.sharedWith.slice(0, 5).map((owner, idx) => (
              <div
                key={owner.id || idx}
                title={owner.name}
                className={cn(
                  "size-6 sm:size-7 rounded-full overflow-hidden flex items-center justify-center font-bold text-[10px] shadow-2xs ring-2",
                  isActive
                    ? "ring-[#0B0D11] dark:ring-[#181C26]"
                    : "ring-white dark:ring-[#111318]",
                  owner.avatarBg,
                )}
              >
                {owner.avatarImage ? (
                  <img
                    src={owner.avatarImage}
                    alt={owner.name}
                    className="size-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span>{owner.avatarText}</span>
                )}
              </div>
            ))}
            {folder.sharedWith.length > 5 && (
              <div
                className={cn(
                  "size-6 sm:size-7 rounded-full flex items-center justify-center text-[10px] font-semibold ring-2",
                  isActive
                    ? "bg-slate-800 text-white ring-[#0B0D11] dark:bg-white/15 dark:ring-[#181C26]"
                    : "bg-slate-100 dark:bg-[#161922] text-slate-700 dark:text-zinc-200 ring-white dark:ring-[#111318]",
                )}
              >
                +{folder.sharedWith.length - 5}
              </div>
            )}
          </div>
        </div>

        {/* Bottom: Folder Label & Title */}
        <div className="flex items-end justify-between">
          <div>
            <div
              className={cn(
                "text-[10px] font-semibold tracking-wider uppercase leading-none mb-1",
                isActive
                  ? "text-slate-400 dark:text-zinc-400"
                  : "text-slate-400 dark:text-zinc-500",
              )}
            >
              FOLDER
            </div>
            <div
              className={cn(
                "text-sm sm:text-base font-bold tracking-tight truncate max-w-[180px]",
                isActive
                  ? "text-white"
                  : "text-slate-950 dark:text-zinc-100 group-hover:text-slate-700 dark:group-hover:text-white",
              )}
            >
              {folder.name}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
