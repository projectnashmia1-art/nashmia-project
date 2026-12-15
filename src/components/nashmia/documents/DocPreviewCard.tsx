import React from "react";
import { cn } from "@/lib/utils";
import type { DriveFile } from "./documents-data";
import { FileThumbnailIcon } from "./FileThumbnailIcon";

interface DocPreviewCardProps {
  file: DriveFile;
  onClick?: () => void;
  isSelected?: boolean;
}

export function DocPreviewCard({ file, onClick, isSelected = false }: DocPreviewCardProps) {
  const primaryOwner = file.owners[0];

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
        "group relative flex flex-col justify-between cursor-pointer select-none transition-all duration-200",
        "h-[150px] w-full min-w-[200px] max-w-[270px] shrink-0 rounded-2xl p-4 sm:p-5 outline-none",
        "bg-white dark:bg-[#111318] border border-slate-200/90 dark:border-white/10 shadow-2xs hover:border-slate-300 dark:hover:border-white/20",
        isSelected && "ring-1 ring-slate-950 dark:ring-white border-slate-950 dark:border-white",
      )}
    >
      {/* Top: Document Icon / Image Thumbnail & Owner Avatar */}
      <div className="flex items-center justify-between">
        <FileThumbnailIcon file={file} size="sm" variant="minimal" />

        {primaryOwner && (
          <div
            title={primaryOwner.name}
            className={cn(
              "size-6 sm:size-7 rounded-full overflow-hidden flex items-center justify-center font-bold text-[10px] shadow-2xs ring-2 ring-white dark:ring-[#111318]",
              primaryOwner.avatarBg,
            )}
          >
            {primaryOwner.avatarImage ? (
              <img
                src={primaryOwner.avatarImage}
                alt={primaryOwner.name}
                className="size-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span>{primaryOwner.avatarText}</span>
            )}
          </div>
        )}
      </div>

      {/* Middle: Document Title */}
      <div className="my-1">
        <h4 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-zinc-100 leading-snug line-clamp-2 group-hover:text-slate-700 dark:group-hover:text-white transition-colors">
          {file.name}
        </h4>
      </div>

      {/* Bottom: Last Modified */}
      <div>
        <div className="text-[10px] font-medium text-slate-400 dark:text-zinc-500 mb-0.5">
          Last modified
        </div>
        <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate tabular-nums">
          {file.lastModified}
        </div>
      </div>
    </div>
  );
}
