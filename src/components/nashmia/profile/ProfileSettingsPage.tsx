import React, { useState, useEffect, useCallback } from "react";
import type { User } from "@supabase/supabase-js";
import {
  supabase,
  isSupabaseConfigured,
  testSupabaseConnection,
  type SupabaseConnectionResult,
} from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { showPillToast } from "@/lib/pill-toast";
import {
  User as UserIcon,
  Mail,
  Key,
  RefreshCw,
  Check,
  Copy,
  Database,
  Lock,
  Save,
  Bell,
  Settings as SettingsIcon,
  Server,
  ChevronRight,
  Radio,
  CheckCheck,
  MessageSquare,
  AlarmClock,
  Users,
  Sun,
  Moon,
  Monitor,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserManagementSection } from "@/components/nashmia/settings/UserManagementSection";
import { GmailIntegrationSection } from "@/components/nashmia/settings/GmailIntegrationSection";
import { useGmail } from "@/lib/use-gmail";
import { useTheme, type ThemeMode } from "@/lib/theme-context";

interface ProfileRecord {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  role?: string;
  company_name?: string;
  created_at?: string;
  updated_at?: string;
}

type SettingsTabId =
  "profile" | "appearance" | "gmail" | "security" | "backend" | "preferences" | "users";

export function ProfileSettingsPage({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void }) {
  const {
    user: contextUser,
    profile: contextProfile,
    refreshProfile: refreshAuthContext,
  } = useAuth();
  const [user, setUser] = useState<User | null>(contextUser);
  const [profileRecord, setProfileRecord] = useState<ProfileRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const { isConnected: isGmailConnected } = useGmail();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [copiedId, setCopiedId] = useState(false);

  const [activeTab, setActiveTab] = useState<SettingsTabId>("profile");

  const handleSelectTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    const label =
      nextTheme === "dark" ? "Dark Mode" : nextTheme === "light" ? "Light Mode" : "System Default";
    showPillToast.success(`Interface switched to ${label}.`, "Appearance Updated");
  };

  // Edit form state
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [bio, setBio] = useState("");
  const [preferredPort, setPreferredPort] = useState("Karachi (PKKHI)");
  const [timezone, setTimezone] = useState("UTC+05:00 (Pakistan Standard Time)");
  const [currency, setCurrency] = useState("USD ($)");

  // Password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Backend connection status state
  const [connectionTest, setConnectionTest] = useState<SupabaseConnectionResult | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);

  // Notification Preferences state
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [bookingUpdates, setBookingUpdates] = useState(true);
  const [etaChanges, setEtaChanges] = useState(true);

  const fetchUserData = useCallback(
    async (showToast = false) => {
      if (!isSupabaseConfigured) {
        return;
      }

      try {
        if (showToast) setRefreshing(true);

        const {
          data: { user: authUser },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !authUser) {
          setUser(null);
          setProfileRecord(null);
          if (showToast) {
            showPillToast.error(
              authError?.message || "Please sign in again.",
              "Auth Session Expired",
            );
          }
          return;
        }

        setUser(authUser);

        // Pre-fill editable fields
        const meta = authUser.user_metadata || {};
        setFullName((meta.full_name as string) || (contextProfile?.full_name as string) || "");
        setCompanyName(
          (meta.company_name as string) ||
            (meta.company as string) ||
            (contextProfile?.company_name as string) ||
            "Nashmia Industries",
        );
        setPhone((meta.phone as string) || (authUser.phone as string) || "+92 300 1234567");
        setRole((meta.role as string) || (contextProfile?.role as string) || "Operations Officer");
        setBio(
          (meta.bio as string) ||
            "Logistics Coordinator overseeing international container bookings and shipment clearances.",
        );

        // Fetch public.profiles database record
        try {
          const { data: dbProfile, error: dbError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", authUser.id)
            .maybeSingle();

          if (!dbError && dbProfile) {
            setProfileRecord(dbProfile as unknown as ProfileRecord);
          }
        } catch (err) {
          console.warn("[ProfileSettingsPage] Profile query note:", err);
        }

        if (showToast) {
          showPillToast.success(
            "Live authentication and Supabase records retrieved.",
            "Profile Synchronized",
          );
        }
      } catch (err: unknown) {
        console.error("[ProfileSettingsPage] Error fetching user profile:", err);
        if (showToast) {
          showPillToast.error(
            err instanceof Error ? err.message : "Unknown error occurred.",
            "Failed to load profile",
          );
        }
      } finally {
        setRefreshing(false);
      }
    },
    [contextProfile],
  );

  useEffect(() => {
    void fetchUserData(false);
  }, [fetchUserData]);

  const handleTestBackend = async () => {
    setTestingConnection(true);
    try {
      const result = await testSupabaseConnection();
      setConnectionTest(result);
      if (result.success) {
        showPillToast.success(
          `Supabase database ping responded in ${result.latencyMs}ms.`,
          "Backend Connected Successfully",
        );
      } else {
        showPillToast.error(
          result.message || "Failed to reach Supabase endpoints.",
          "Backend Connection Issue",
        );
      }
    } catch (err) {
      showPillToast.error(
        err instanceof Error ? err.message : "Unknown connection error.",
        "Backend Test Failed",
      );
    } finally {
      setTestingConnection(false);
    }
  };

  const handleCopyUserId = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      showPillToast.info("User ID copied to clipboard", "Copied");
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      showPillToast.info("User ID: " + user.id, "User UUID");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showPillToast.error("You must be signed in to save profile changes.", "Unauthorized");
      return;
    }

    setSaving(true);
    try {
      const updatedMetadata = {
        ...user.user_metadata,
        full_name: fullName.trim(),
        company_name: companyName.trim(),
        phone: phone.trim(),
        role: role.trim(),
        bio: bio.trim(),
        preferred_port: preferredPort,
        timezone,
        currency,
      };

      const { data: updatedAuth, error: authUpdateError } = await supabase.auth.updateUser({
        data: updatedMetadata,
      });

      if (authUpdateError) {
        throw authUpdateError;
      }

      if (updatedAuth.user) {
        setUser(updatedAuth.user);
      }

      try {
        await supabase.from("profiles").upsert({
          id: user.id,
          email: user.email || "",
          full_name: fullName.trim() || user.email?.split("@")[0] || "User",
          company_name: companyName.trim(),
          role: role.trim().toLowerCase(),
          updated_at: new Date().toISOString(),
        });
      } catch (dbErr) {
        console.warn("[ProfileSettingsPage] Profile table upsert note:", dbErr);
      }

      await refreshAuthContext();
      showPillToast.success(
        "All user metadata and preferences have been committed to Supabase.",
        "Profile & Settings Saved",
      );
      void fetchUserData(false);
    } catch (err: unknown) {
      showPillToast.error(
        err instanceof Error ? err.message : "Could not update user metadata.",
        "Save Failed",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (!newPassword) {
      setPasswordError("Please enter a new password.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      showPillToast.success(
        "Your new credentials are active for future logins.",
        "Password Updated Successfully",
      );
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      showPillToast.error(
        err instanceof Error ? err.message : "Failed to update password.",
        "Password Update Failed",
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const displayName =
    fullName ||
    (user?.user_metadata?.full_name as string) ||
    profileRecord?.full_name ||
    (user?.email ? user.email.split("@")[0] : "Nashmia Logistics");
  const userEmail = user?.email || profileRecord?.email || "";
  const userRoleDisplay = role || (user?.user_metadata?.role as string) || "Operations";
  const avatarLetter = (displayName[0] || userEmail[0] || "N").toUpperCase();

  const isEmailConfirmed = !!user?.email_confirmed_at;
  const createdAtFormatted = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Active member";

  const navItems: {
    id: SettingsTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: React.ReactNode;
  }[] = [
    { id: "profile", label: "General Profile", icon: UserIcon },
    {
      id: "appearance",
      label: "Appearance & Theme",
      icon: resolvedTheme === "dark" ? Moon : Sun,
      meta: <span className="text-[11px] font-medium capitalize opacity-75">{resolvedTheme}</span>,
    },
    {
      id: "gmail",
      label: "Gmail Integration",
      icon: Mail,
      meta: (
        <span
          className={cn(
            "size-1.5 rounded-full",
            isGmailConnected ? "bg-emerald-500" : "bg-slate-300 dark:bg-zinc-600",
          )}
          title={isGmailConnected ? "Connected" : "Not connected"}
        />
      ),
    },
    { id: "security", label: "Security & Password", icon: Lock },
    { id: "backend", label: "Backend & Database", icon: Server },
    { id: "preferences", label: "Notifications & System", icon: Bell },
    { id: "users", label: "User Management", icon: Users },
  ];

  return (
    <div id="profile-settings-page" className="w-full space-y-6 pb-8 font-sans">
      {/* Minimal Page Header */}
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
                <SettingsIcon className="size-3 text-slate-800 dark:text-zinc-300" />
                Workspace
              </span>
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-slate-950 dark:text-zinc-100 leading-tight">
              Settings
            </h1>
            <p className="max-w-2xl text-[13.5px] text-slate-500 dark:text-zinc-400 font-normal">
              Manage your credentials, display theme, email integrations, and team permissions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => void fetchUserData(true)}
            disabled={refreshing}
            className="h-10 gap-2 rounded-xl border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
            <span>Sync</span>
          </Button>

          <Button
            type="button"
            onClick={handleSaveProfile}
            disabled={saving}
            className="h-10 gap-2 rounded-xl bg-slate-950 dark:bg-white px-4 text-xs sm:text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
          >
            {saving ? (
              <RefreshCw className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            <span>Save Changes</span>
          </Button>
        </div>
      </header>

      {/* Main Grid: Left Sidebar & Right Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column */}
        <div className="space-y-4 lg:col-span-4 xl:col-span-3">
          {/* Identity Summary Card */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-5">
            <div className="flex items-center gap-3.5">
              <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-slate-950 dark:bg-white text-lg font-bold text-white dark:text-slate-950">
                {avatarLetter}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-sm font-semibold text-slate-950 dark:text-zinc-100">
                    {displayName}
                  </h2>
                  {isEmailConfirmed && (
                    <span title="Verified Account" className="inline-flex shrink-0">
                      <CheckCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                  {userEmail || "Not signed in"}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                  {userRoleDisplay}
                </p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-white/[0.06] border-t border-slate-100 dark:border-white/[0.08] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-400 dark:text-zinc-500">Company</span>
                <span className="font-medium text-slate-800 dark:text-zinc-200 truncate max-w-[160px]">
                  {companyName || "Nashmia Industries"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-400 dark:text-zinc-500">Member Since</span>
                <span className="font-medium tabular-nums text-slate-800 dark:text-zinc-200">
                  {createdAtFormatted}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-400 dark:text-zinc-500">Theme</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-zinc-200 capitalize">
                  {resolvedTheme === "dark" ? (
                    <Moon className="size-3 text-slate-400 dark:text-zinc-400" />
                  ) : (
                    <Sun className="size-3 text-slate-500" />
                  )}
                  {theme === "system" ? `System (${resolvedTheme})` : theme}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2.5">
                <span className="text-slate-400 dark:text-zinc-500">Backend</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Connected
                </span>
              </div>
            </div>

            {user?.id && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-white/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    User UUID
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-slate-700 dark:text-zinc-300 truncate">
                    {user.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUserId}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-700 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                  title="Copy User ID"
                  aria-label="Copy User ID"
                >
                  {copiedId ? (
                    <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Navigation Menu */}
          <nav
            aria-label="Settings sections"
            className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-1.5 space-y-0.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors cursor-pointer",
                    isActive
                      ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                      : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/[0.05] hover:text-slate-950 dark:hover:text-zinc-100",
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {item.meta}
                    <ChevronRight className="size-3.5 opacity-60" />
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Column (Active Tab Content) */}
        <div className="space-y-6 lg:col-span-8 xl:col-span-9 min-w-0">
          {/* TAB: APPEARANCE & THEME */}
          {activeTab === "appearance" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 dark:border-white/[0.08] pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                    Appearance &amp; Display Theme
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                    Choose between Light Mode, Obsidian Dark Mode, or follow your system preference.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-300 capitalize">
                  {resolvedTheme === "dark" ? (
                    <Moon className="size-3.5 text-zinc-400" />
                  ) : (
                    <Sun className="size-3.5 text-amber-500" />
                  )}
                  Active · {resolvedTheme} Mode
                </span>
              </div>

              {/* Visual Theme Selector Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Light Mode Card */}
                <button
                  type="button"
                  onClick={() => handleSelectTheme("light")}
                  aria-pressed={theme === "light"}
                  className={cn(
                    "group relative flex flex-col rounded-xl border p-4 text-left transition-colors cursor-pointer",
                    theme === "light"
                      ? "border-slate-950 dark:border-white bg-slate-50/70 dark:bg-white/[0.05]"
                      : "border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] hover:border-slate-300 dark:hover:border-white/25",
                  )}
                >
                  <div className="mb-3 overflow-hidden rounded-lg border border-slate-200 bg-white p-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-slate-900" />
                        <span className="h-1.5 w-10 rounded-full bg-slate-200" />
                      </div>
                      <span className="h-2.5 w-6 rounded bg-slate-950" />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <div className="rounded border border-slate-100 bg-slate-50 p-1.5 space-y-1">
                        <span className="block h-1 w-6 rounded bg-slate-300" />
                        <span className="block h-2 w-8 rounded bg-slate-900" />
                      </div>
                      <div className="rounded border border-slate-100 bg-white p-1.5 space-y-1">
                        <span className="block h-1 w-6 rounded bg-slate-300" />
                        <span className="block h-2 w-8 rounded bg-slate-700" />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sun className="size-4 text-amber-500" />
                      <span className="text-sm font-semibold text-slate-950 dark:text-zinc-100">
                        Light Mode
                      </span>
                    </div>
                    {theme === "light" && (
                      <span className="grid size-4.5 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                        <Check className="size-2.5 stroke-[2.5]" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-zinc-400">
                    Pure white workspace with crisp hairline borders.
                  </p>
                </button>

                {/* Dark Mode Card */}
                <button
                  type="button"
                  onClick={() => handleSelectTheme("dark")}
                  aria-pressed={theme === "dark"}
                  className={cn(
                    "group relative flex flex-col rounded-xl border p-4 text-left transition-colors cursor-pointer",
                    theme === "dark"
                      ? "border-slate-950 dark:border-white bg-slate-50/70 dark:bg-white/[0.05]"
                      : "border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] hover:border-slate-300 dark:hover:border-white/25",
                  )}
                >
                  <div className="mb-3 overflow-hidden rounded-lg border border-white/10 bg-[#090B0E] p-2.5">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-white" />
                        <span className="h-1.5 w-10 rounded-full bg-zinc-700" />
                      </div>
                      <span className="h-2.5 w-6 rounded bg-white" />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <div className="rounded border border-white/10 bg-[#111318] p-1.5 space-y-1">
                        <span className="block h-1 w-6 rounded bg-zinc-600" />
                        <span className="block h-2 w-8 rounded bg-zinc-100" />
                      </div>
                      <div className="rounded border border-white/10 bg-[#161922] p-1.5 space-y-1">
                        <span className="block h-1 w-6 rounded bg-zinc-600" />
                        <span className="block h-2 w-8 rounded bg-zinc-300" />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Moon className="size-4 text-slate-700 dark:text-zinc-200" />
                      <span className="text-sm font-semibold text-slate-950 dark:text-zinc-100">
                        Dark Mode
                      </span>
                    </div>
                    {theme === "dark" && (
                      <span className="grid size-4.5 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                        <Check className="size-2.5 stroke-[2.5]" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-zinc-400">
                    Obsidian canvas with high-contrast elevated surfaces.
                  </p>
                </button>

                {/* System Default Card */}
                <button
                  type="button"
                  onClick={() => handleSelectTheme("system")}
                  aria-pressed={theme === "system"}
                  className={cn(
                    "group relative flex flex-col rounded-xl border p-4 text-left transition-colors cursor-pointer",
                    theme === "system"
                      ? "border-slate-950 dark:border-white bg-slate-50/70 dark:bg-white/[0.05]"
                      : "border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] hover:border-slate-300 dark:hover:border-white/25",
                  )}
                >
                  <div className="mb-3 grid grid-cols-2 overflow-hidden rounded-lg border border-slate-200 dark:border-white/10">
                    <div className="bg-white p-2.5 border-r border-slate-200">
                      <div className="h-2 w-8 rounded bg-slate-900 mb-2" />
                      <div className="h-6 rounded border border-slate-200 bg-slate-50" />
                    </div>
                    <div className="bg-[#090B0E] p-2.5">
                      <div className="h-2 w-8 rounded bg-white mb-2" />
                      <div className="h-6 rounded border border-white/10 bg-[#111318]" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Monitor className="size-4 text-slate-600 dark:text-zinc-300" />
                      <span className="text-sm font-semibold text-slate-950 dark:text-zinc-100">
                        System Sync
                      </span>
                    </div>
                    {theme === "system" && (
                      <span className="grid size-4.5 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                        <Check className="size-2.5 stroke-[2.5]" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-zinc-400">
                    Automatically matches your device theme setting.
                  </p>
                </button>
              </div>

              {/* Quick Switch Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 dark:border-white/[0.08] pt-5">
                <div>
                  <p className="text-xs font-semibold text-slate-950 dark:text-zinc-100">
                    Instant Workspace Persistence
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                    Theme preferences apply immediately across all pages, drawers, and modals.
                  </p>
                </div>
                <div className="inline-flex w-fit items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-[#151820] p-1">
                  <button
                    type="button"
                    onClick={() => handleSelectTheme("light")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      theme === "light"
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    <Sun className="size-3.5" />
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTheme("dark")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      theme === "dark"
                        ? "bg-white text-slate-950"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    <Moon className="size-3.5" />
                    Dark
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTheme("system")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      theme === "system"
                        ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    <Monitor className="size-3.5" />
                    Auto
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: GMAIL INTEGRATION */}
          {activeTab === "gmail" && <GmailIntegrationSection />}

          {/* TAB: GENERAL PROFILE */}
          {activeTab === "profile" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7">
              <div className="border-b border-slate-100 dark:border-white/[0.08] pb-4">
                <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                  Personal Information
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  Update your contact details, operational role, and organization profile.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Full Name
                    </Label>
                    <Input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Tariq Mansoor"
                      className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm focus:border-slate-950 dark:focus:border-white/30"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Email Address
                    </Label>
                    <Input
                      value={userEmail}
                      disabled
                      className="h-10 rounded-xl border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-sm text-slate-500 dark:text-zinc-400 cursor-not-allowed"
                    />
                    <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                      Managed via primary Supabase Auth credentials.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Role / Job Title
                    </Label>
                    <Input
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="e.g. Operations Officer"
                      className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Organization
                    </Label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Nashmia Industries"
                      className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Contact Phone
                    </Label>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +92 300 9876543"
                      className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm tabular-nums"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Default Sea Port
                    </Label>
                    <Input
                      value={preferredPort}
                      onChange={(e) => setPreferredPort(e.target.value)}
                      placeholder="e.g. Karachi (PKKHI) / Port Qasim"
                      className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Bio &amp; Role Focus
                  </Label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] p-3 text-sm text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none"
                    placeholder="Short description of your logistics role..."
                  />
                </div>

                <div className="flex justify-end border-t border-slate-100 dark:border-white/[0.08] pt-4">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="h-10 gap-2 rounded-xl bg-slate-950 dark:bg-white px-5 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
                  >
                    {saving ? (
                      <RefreshCw className="size-4 animate-spin" />
                    ) : (
                      <Check className="size-4" />
                    )}
                    <span>Save Profile</span>
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* TAB: SECURITY & PASSWORD */}
          {activeTab === "security" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7 space-y-6">
              <div className="border-b border-slate-100 dark:border-white/[0.08] pb-4">
                <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                  Security &amp; Authentication
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  Update your login password and review current session metadata.
                </p>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                    New Password
                  </Label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min. 6 characters)"
                    className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Confirm New Password
                  </Label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-type new password"
                    className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm"
                  />
                </div>

                {passwordError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {passwordError}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={changingPassword}
                  className="h-10 gap-2 rounded-xl bg-slate-950 dark:bg-white px-5 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
                >
                  {changingPassword ? (
                    <RefreshCw className="size-4 animate-spin" />
                  ) : (
                    <Key className="size-4" />
                  )}
                  <span>Update Password</span>
                </Button>
              </form>

              <div className="border-t border-slate-100 dark:border-white/[0.08] pt-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Session Security
                </h4>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-white/10 rounded-xl border border-slate-200/80 dark:border-white/10">
                  <div className="p-3.5">
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                      Provider
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-zinc-100 capitalize">
                      {user?.app_metadata?.provider || "Supabase Email/Password"}
                    </p>
                  </div>
                  <div className="p-3.5">
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                      Last Sign-In
                    </p>
                    <p className="mt-1 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                      {user?.last_sign_in_at
                        ? new Date(user.last_sign_in_at).toLocaleString()
                        : "Current Active Session"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: BACKEND & DATABASE */}
          {activeTab === "backend" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/[0.08] pb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                    Supabase Backend &amp; Health
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                    Verify database endpoints, active schema collections, and connection latency.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestBackend}
                  disabled={testingConnection}
                  className="h-9 gap-1.5 rounded-xl border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer shrink-0"
                >
                  <Radio className={cn("size-3.5", testingConnection && "animate-spin")} />
                  <span>{testingConnection ? "Pinging..." : "Test Connection"}</span>
                </Button>
              </div>

              {/* Clean Status Strip */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 dark:border-white/10 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161922] text-slate-800 dark:text-zinc-200">
                    <Database className="size-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-950 dark:text-zinc-100">
                      Supabase Cloud Database
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Core operational tables and authentication services are synchronized.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Operational
                </span>
              </div>

              {/* Connection Diagnostics */}
              {connectionTest && (
                <div className="rounded-xl border border-slate-200/80 dark:border-white/10 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      Connection Diagnostics
                    </span>
                    <span
                      className={cn(
                        "text-xs font-semibold tabular-nums",
                        connectionTest.success
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {connectionTest.success ? "200 OK" : "Ping Issue"}
                      {connectionTest.latencyMs ? ` · ${connectionTest.latencyMs}ms` : ""}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {connectionTest.message}
                  </p>
                </div>
              )}

              {/* Active Schema Collections */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Active Database Tables
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { name: "bookings", desc: "Container bookings, tracking & voyage records" },
                    { name: "buyers", desc: "Consignee directory & destination ports" },
                    { name: "suppliers", desc: "Vendors & loading points" },
                    { name: "forwarders", desc: "Freight forwarders & rate cards" },
                    { name: "profiles", desc: "User identities & permissions" },
                    { name: "booking_events", desc: "Realtime tracking lifecycle events" },
                  ].map((table) => (
                    <div
                      key={table.name}
                      className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] p-3.5 transition-colors hover:border-slate-300 dark:hover:border-white/20"
                    >
                      <div className="flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        <span className="font-mono text-xs font-semibold text-slate-950 dark:text-zinc-100">
                          public.{table.name}
                        </span>
                      </div>
                      <p className="mt-1 text-[11.5px] text-slate-500 dark:text-zinc-400">
                        {table.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PREFERENCES */}
          {activeTab === "preferences" && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7 space-y-6">
              <div className="border-b border-slate-100 dark:border-white/[0.08] pb-4">
                <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                  System &amp; Preferences
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                  Configure display theme, automated logistics alerts, and regional defaults.
                </p>
              </div>

              {/* Compact Theme Mode Control */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 p-4">
                <div>
                  <p className="text-xs font-semibold text-slate-950 dark:text-zinc-100">
                    Display Mode (Light / Dark)
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                    Choose light, dark, or automatic system theme across the dashboard.
                  </p>
                </div>
                <div className="inline-flex w-fit items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-[#151820] p-1">
                  <button
                    type="button"
                    onClick={() => handleSelectTheme("light")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      theme === "light"
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    <Sun className="size-3.5" />
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTheme("dark")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      theme === "dark"
                        ? "bg-white text-slate-950"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    <Moon className="size-3.5" />
                    Dark
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTheme("system")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      theme === "system"
                        ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100",
                    )}
                  >
                    <Monitor className="size-3.5" />
                    Auto
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Notification Triggers
                </h4>

                <div className="divide-y divide-slate-100 dark:divide-white/[0.06] rounded-xl border border-slate-200/80 dark:border-white/10">
                  <label className="flex items-center justify-between gap-4 p-3.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        Email Booking Summaries
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                        Receive daily PDF logs for scheduled container departures.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={emailAlerts}
                      onChange={(e) => setEmailAlerts(e.target.checked)}
                      className="size-4 rounded accent-slate-950 dark:accent-white cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 p-3.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        ETA &amp; Vessel Changes
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                        Instant notifications when shipping lines adjust estimated arrival times.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={etaChanges}
                      onChange={(e) => setEtaChanges(e.target.checked)}
                      className="size-4 rounded accent-slate-950 dark:accent-white cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 p-3.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        Realtime Movement Events
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                        Live updates for container gate-in and customs clearance.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={bookingUpdates}
                      onChange={(e) => setBookingUpdates(e.target.checked)}
                      className="size-4 rounded accent-slate-950 dark:accent-white cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Clean Live Toast Previews */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Notification Previews
                  </h4>
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                    Click to test toast
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => showPillToast.comment("Ava: “Love this shot!”", "New comment")}
                    className="flex items-center gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] px-3.5 py-2.5 text-left hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/60 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200">
                      <MessageSquare className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        New comment
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                        Ava: “Love this shot!”
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => showPillToast.reminder("Standup in 15 min", "Reminder")}
                    className="flex items-center gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] px-3.5 py-2.5 text-left hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/60 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200">
                      <AlarmClock className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        Reminder
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                        Standup in 15 min
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => showPillToast.build("v1.4.3 deployed", "Build Complete")}
                    className="flex items-center gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] px-3.5 py-2.5 text-left hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/60 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200">
                      <SettingsIcon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        Build Complete
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                        v1.4.3 deployed
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => showPillToast.mention("@you in #design", "Mention")}
                    className="flex items-center gap-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] px-3.5 py-2.5 text-left hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/60 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-zinc-200">
                      <Bell className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        Mention
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                        @you in #design
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Display Timezone
                  </Label>
                  <Input
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Operational Currency
                  </Label>
                  <Input
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-slate-100 dark:border-white/[0.08] pt-4">
                <Button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="h-10 gap-2 rounded-xl bg-slate-950 dark:bg-white px-5 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
                >
                  <Save className="size-4" />
                  <span>Save Preferences</span>
                </Button>
              </div>
            </div>
          )}

          {/* TAB: USER MANAGEMENT */}
          {activeTab === "users" && <UserManagementSection />}
        </div>
      </div>
    </div>
  );
}
