import React, { useState } from "react";
import { Copy, Check, Users, Globe, Lock, Shield, Link as LinkIcon, Send } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import { cn } from "@/lib/utils";
import type { DriveFile, DriveFolder } from "./documents-data";

interface ShareDocumentModalProps {
  item: DriveFile | DriveFolder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShareDocumentModal({ item, open, onOpenChange }: ShareDocumentModalProps) {
  const [copied, setCopied] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [role, setRole] = useState<"viewer" | "editor">("viewer");

  if (!item) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const shareUrl =
    (item as DriveFile).url ||
    (item as DriveFile).metadata?.fileUrl ||
    `${origin}/documents?id=${encodeURIComponent(item.id)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success("Link copied to clipboard", {
      description: "Anyone with this link can view the document.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    toast.success(`Invitation sent to ${inviteEmail}`, {
      description: `Granted ${role} permissions for ${item.name}`,
    });
    setInviteEmail("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full sm:max-w-md sm:rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <DialogHeader>
          <DialogTitle className="text-base font-bold tracking-tight text-slate-950 dark:text-zinc-100 flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100 grid place-items-center shrink-0">
              <Users className="size-4" />
            </div>
            <span className="truncate">Share &ldquo;{item.name}&rdquo;</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400">
            Manage sharing links and invite teammates to collaborate.
          </DialogDescription>
        </DialogHeader>

        {/* Invite Form */}
        <form onSubmit={handleInvite} className="mt-2 space-y-3">
          <div className="flex gap-2 items-center">
            <Input
              type="email"
              placeholder="Add people, emails, or groups..."
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="text-xs h-9 flex-1 bg-white dark:bg-[#161922] border-slate-200 dark:border-white/10 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 rounded-lg focus-visible:border-slate-950 dark:focus-visible:border-white/30"
            />
            <LifecycleDropdownSelect
              value={role}
              onChange={(val) => setRole(val as "viewer" | "editor")}
              options={[
                { value: "viewer", label: "Viewer" },
                { value: "editor", label: "Editor" },
              ]}
              placeholder="Role"
              size="sm"
              activeColor="slate"
              triggerClassName="h-9 w-28"
            />
            <Button
              type="submit"
              size="sm"
              className="bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-slate-950 h-9 px-3 rounded-lg shrink-0"
            >
              <Send className="size-3.5" />
            </Button>
          </div>
        </form>

        {/* General Access */}
        <div className="mt-4 p-3.5 rounded-xl bg-white dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-900 dark:text-zinc-100">
              <Globe className="size-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-950 dark:text-zinc-100">
                General Access
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                Anyone with the link can view
              </div>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            className="h-8 text-xs font-medium text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] hover:bg-slate-50 dark:hover:bg-white/[0.06] rounded-lg gap-1.5"
          >
            {copied ? (
              <>
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="size-3.5" /> Copy Link
              </>
            )}
          </Button>
        </div>

        {/* Link preview */}
        <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate bg-white dark:bg-[#161922] border border-slate-200/80 dark:border-white/10 p-2.5 rounded-lg font-mono">
          {shareUrl}
        </div>
      </DialogContent>
    </Dialog>
  );
}
