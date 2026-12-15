import { useState } from "react";
import {
  Inbox,
  Mail,
  FileText,
  Send,
  AlertCircle,
  Folder,
  Plus,
  ChevronDown,
  Check,
  Clock,
  Layers,
} from "lucide-react";
import type { EmailFolderId, EmailFolderCount } from "@/types/email.types";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

interface EmailFolderSidebarProps {
  selectedFolder: EmailFolderId | string;
  onSelectFolder: (folder: EmailFolderId) => void;
  folderCounts: EmailFolderCount;
  onOpenCompose?: () => void;
  activeFolderTag?: string | null;
  onSelectFolderTag?: (tag: string | null) => void;
}

export function EmailFolderSidebar({
  selectedFolder,
  onSelectFolder,
  folderCounts,
  activeFolderTag,
  onSelectFolderTag,
}: EmailFolderSidebarProps) {
  const { user, profile } = useAuth();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [customFolders, setCustomFolders] = useState([
    { id: "quotation", name: "Quotation Requests" },
    { id: "confirmed", name: "Confirmations" },
    { id: "cut-off", name: "Schedule & Cut-Offs" },
  ]);
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const handleAddFolder = () => {
    if (!newFolderName.trim()) {
      setIsAddingFolder(false);
      return;
    }
    setCustomFolders((prev) => [
      ...prev,
      {
        id: newFolderName.toLowerCase().replace(/\s+/g, "-"),
        name: newFolderName.trim(),
      },
    ]);
    setNewFolderName("");
    setIsAddingFolder(false);
  };

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string) ||
    (user?.email ? user.email.split("@")[0] : "Nashmia Logistics");
  const displayEmail = user?.email || profile?.email || "";
  const avatarLetter = (displayName[0] || user?.email?.[0] || "N").toUpperCase();

  const mainFolders: Array<{
    id: EmailFolderId;
    label: string;
    icon: typeof Inbox;
    count?: number;
  }> = [
    { id: "inbox", label: "Inbox", icon: Inbox, count: folderCounts.inbox },
    { id: "all", label: "All Mail", icon: Mail, count: folderCounts.all },
    { id: "sent", label: "Sent", icon: Send, count: folderCounts.sent },
    { id: "drafts", label: "Drafts", icon: FileText, count: folderCounts.drafts },
    { id: "failed", label: "Failed", icon: AlertCircle, count: folderCounts.failed },
  ];

  return (
    <aside className="w-full lg:w-[232px] xl:w-[248px] shrink-0 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-3 flex flex-col justify-between select-none h-full overflow-y-auto">
      <div className="space-y-5">
        {/* User Profile Header */}
        <div className="flex items-center gap-3 px-2 pt-1 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-950 dark:bg-white font-semibold text-white dark:text-slate-950 text-xs">
            {avatarLetter}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-slate-900 dark:text-zinc-100 truncate leading-tight">
              {displayName}
            </p>
            <p className="text-[11.5px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
              {displayEmail || "Mailbox"}
            </p>
          </div>
        </div>

        {/* Main Mailbox Navigation */}
        <nav className="space-y-0.5" aria-label="Mailbox folders">
          {mainFolders.map((item) => {
            const Icon = item.icon;
            const isActive = selectedFolder === item.id && !activeFolderTag;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectFolderTag?.(null);
                  onSelectFolder(item.id);
                }}
                className={cn(
                  "group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] transition-colors text-left cursor-pointer",
                  isActive
                    ? "bg-slate-100 dark:bg-white/[0.08] text-slate-950 dark:text-white font-semibold"
                    : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04] font-medium",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0 transition-colors",
                    isActive
                      ? "text-slate-950 dark:text-white"
                      : "text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300",
                  )}
                />
                <span className="truncate">{item.label}</span>
                {typeof item.count === "number" && item.count > 0 && (
                  <span
                    className={cn(
                      "ml-auto text-xs tabular-nums",
                      isActive
                        ? "font-semibold text-slate-950 dark:text-white"
                        : "font-medium text-slate-400 dark:text-zinc-500",
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          {/* More Mailboxes */}
          <button
            type="button"
            onClick={() => setIsMoreOpen((v) => !v)}
            className="group w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13.5px] font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors text-left cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Layers className="size-4 text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300 shrink-0" />
              <span>More</span>
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 text-slate-400 dark:text-zinc-500 transition-transform duration-150",
                isMoreOpen && "rotate-180",
              )}
            />
          </button>

          {isMoreOpen && (
            <div className="pl-7 pr-1 py-1 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onSelectFolderTag?.(null);
                  onSelectFolder("booking");
                }}
                className={cn(
                  "w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer",
                  selectedFolder === "booking" && !activeFolderTag
                    ? "bg-slate-100 dark:bg-white/[0.08] text-slate-950 dark:text-white font-semibold"
                    : "text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04]",
                )}
              >
                <span className="truncate">Booking Emails</span>
                <span className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500">
                  {folderCounts.booking}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectFolderTag?.(null);
                  onSelectFolder("pending");
                }}
                className={cn(
                  "w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer",
                  selectedFolder === "pending" && !activeFolderTag
                    ? "bg-slate-100 dark:bg-white/[0.08] text-slate-950 dark:text-white font-semibold"
                    : "text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04]",
                )}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Clock className="size-3 shrink-0" />
                  Pending Outbox
                </span>
                <span className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500">
                  {folderCounts.pending}
                </span>
              </button>
            </div>
          )}
        </nav>

        {/* Smart Labels / Folders Section */}
        <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-2">
          <div className="flex items-center justify-between px-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Labels
            </h3>
            <button
              type="button"
              onClick={() => setIsAddingFolder((v) => !v)}
              title="Add Label"
              className="p-1 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-slate-800 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          {isAddingFolder && (
            <div className="px-2 py-1.5 bg-slate-50 dark:bg-[#161922] rounded-xl border border-slate-200/80 dark:border-white/10 flex items-center gap-1.5">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddFolder()}
                placeholder="Label name..."
                autoFocus
                className="flex-1 min-w-0 text-xs bg-white dark:bg-[#111318] border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddFolder}
                className="p-1 rounded-md bg-slate-950 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 cursor-pointer shrink-0"
              >
                <Check className="size-3" />
              </button>
            </div>
          )}

          <div className="space-y-0.5">
            {customFolders.map((folder) => {
              const isSelected = activeFolderTag === folder.id;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    onSelectFolderTag?.(isSelected ? null : folder.id);
                  }}
                  className={cn(
                    "group w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] transition-colors text-left cursor-pointer",
                    isSelected
                      ? "bg-slate-100 dark:bg-white/[0.08] text-slate-950 dark:text-white font-semibold"
                      : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.04] font-medium",
                  )}
                >
                  <Folder
                    className={cn(
                      "size-4 shrink-0",
                      isSelected
                        ? "text-slate-950 dark:text-white"
                        : "text-slate-400 dark:text-zinc-500 group-hover:text-slate-600 dark:group-hover:text-zinc-300",
                    )}
                  />
                  <span className="truncate">{folder.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
