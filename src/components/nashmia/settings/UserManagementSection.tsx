import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Users,
  UserPlus,
  ShieldCheck,
  User as UserIcon,
  Eye,
  EyeOff,
  Search,
  AlertTriangle,
  RefreshCw,
  Edit2,
  Power,
  Check,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface AdminUserRecord {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: "admin" | "user";
  status: "active" | "inactive";
  isActive: boolean;
  createdAt: string;
  lastSignInAt?: string | null;
}

export function UserManagementSection() {
  const { session, user: currentUser, isAdmin, userRole } = useAuth();

  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "user">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"admin" | "user">("user");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    fullName?: string;
    username?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editRole, setEditRole] = useState<"admin" | "user">("user");
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [statusTargetUser, setStatusTargetUser] = useState<AdminUserRecord | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const fetchUsers = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const headers: Record<string, string> = {};
        if (session?.access_token) {
          headers["Authorization"] = `Bearer ${session.access_token}`;
        }

        const res = await fetch("/api/admin/users", {
          method: "GET",
          headers,
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || `HTTP ${res.status}`);
        }

        const data = (await res.json()) as { success: boolean; users: AdminUserRecord[] };
        if (data.success && Array.isArray(data.users)) {
          setUsers(data.users);
        }
      } catch (err: unknown) {
        console.error("[UserManagement] Failed to fetch users:", err);
        toast.error("Failed to load user directory", {
          description: err instanceof Error ? err.message : "Network error",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session?.access_token],
  );

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const validateForm = () => {
    const errs: Record<string, string> = {};
    const trimmedName = fullName.trim();
    const cleanUsername = username.trim().toLowerCase();

    if (!trimmedName || trimmedName.length < 2) {
      errs.fullName = "Full name must be at least 2 characters long.";
    }

    if (!cleanUsername) {
      errs.username = "Username is required.";
    } else if (!/^[a-z0-9_-]{3,30}$/.test(cleanUsername)) {
      errs.username = "Username must be 3-30 characters (lowercase letters, numbers, _ or - only).";
    }

    if (!password) {
      errs.password = "Password is required.";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters long.";
    }

    if (!confirmPassword) {
      errs.confirmPassword = "Confirm password is required.";
    } else if (password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsCreating(true);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const res = await fetch("/api/admin/users/create", {
        method: "POST",
        headers,
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          password,
          confirmPassword,
          role,
        }),
      });

      const resData = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        message?: string;
        user?: AdminUserRecord;
      };

      if (!res.ok || !resData.success) {
        throw new Error(resData.error || "Failed to create user");
      }

      toast.success("User Created Successfully", {
        description:
          resData.message ||
          `Account created for ${fullName.trim()} (@${username.trim().toLowerCase()})`,
      });

      setFullName("");
      setUsername("");
      setPassword("");
      setConfirmPassword("");
      setRole("user");
      setFormErrors({});

      await fetchUsers(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      toast.error("User Creation Failed", { description: msg });
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenEdit = (user: AdminUserRecord) => {
    setEditingUser(user);
    setEditFullName(user.fullName);
    setEditRole(user.role);
    setEditPassword("");
    setShowEditPassword(false);
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;

    if (!editFullName.trim() || editFullName.trim().length < 2) {
      toast.error("Full name must be at least 2 characters");
      return;
    }

    if (editPassword && editPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }

    setIsSavingEdit(true);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const res = await fetch("/api/admin/users/update", {
        method: "POST",
        headers,
        body: JSON.stringify({
          userId: editingUser.id,
          fullName: editFullName.trim(),
          role: editRole,
          newPassword: editPassword.trim() || undefined,
        }),
      });

      const resData = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        message?: string;
        user?: AdminUserRecord;
      };

      if (!res.ok || !resData.success) {
        throw new Error(resData.error || "Failed to update user");
      }

      toast.success("User Updated", {
        description: resData.message || `Changes saved for ${editFullName.trim()}`,
      });

      setEditingUser(null);
      await fetchUsers(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update user";
      toast.error("Update Failed", { description: msg });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusTargetUser) return;

    setIsTogglingStatus(true);
    const newStatus = !statusTargetUser.isActive;

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const res = await fetch("/api/admin/users/toggle-status", {
        method: "POST",
        headers,
        body: JSON.stringify({
          userId: statusTargetUser.id,
          isActive: newStatus,
        }),
      });

      const resData = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        message?: string;
      };

      if (!res.ok || !resData.success) {
        throw new Error(resData.error || "Failed to update account status");
      }

      toast.success(newStatus ? "Account Activated" : "Account Deactivated", {
        description: resData.message,
      });

      setStatusTargetUser(null);
      await fetchUsers(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error("Action Failed", { description: msg });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && u.isActive) ||
        (statusFilter === "inactive" && !u.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  return (
    <div
      id="user-management-section"
      className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-7 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-white/[0.08] pb-4">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161922] text-slate-800 dark:text-zinc-200">
            <Users className="size-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                User Management
              </h3>
              <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                · {isAdmin ? "Admin Access" : "Read-Only"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
              Provision operational staff, assign roles, and control account activation.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void fetchUsers(true)}
          disabled={refreshing}
          className="h-9 self-start sm:self-auto rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] text-xs font-medium gap-1.5 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer"
        >
          <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Non-Admin Restriction Notice */}
      {!isAdmin && (
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/50 dark:bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-3">
          <Info className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              Administrator Privileges Required
            </p>
            <p className="mt-0.5 text-amber-700 dark:text-amber-300/80">
              You are signed in with the <strong className="capitalize">{userRole}</strong> role.
              Only administrators can create accounts, modify roles, or change status.
            </p>
          </div>
        </div>
      )}

      {/* CREATE USER FORM */}
      <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-white/[0.08] pb-3">
          <UserPlus className="size-4 text-slate-700 dark:text-zinc-300" />
          <h4 className="text-sm font-semibold text-slate-950 dark:text-zinc-100">
            Create New User Account
          </h4>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                Full Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (formErrors.fullName) setFormErrors((p) => ({ ...p, fullName: undefined }));
                }}
                disabled={!isAdmin || isCreating}
                placeholder="e.g. Rashid Al-Mansoor"
                className={cn(
                  "h-10 rounded-xl border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] dark:text-zinc-100 text-sm focus:border-slate-950 dark:focus:border-white/30",
                  formErrors.fullName && "border-rose-400 focus:border-rose-500",
                )}
              />
              {formErrors.fullName && (
                <p className="text-[11px] text-rose-500">{formErrors.fullName}</p>
              )}
            </div>

            {/* Username */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                Username <span className="text-rose-500">*</span>
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-xs font-semibold text-slate-400 dark:text-zinc-500">
                  @
                </span>
                <Input
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                    if (formErrors.username) setFormErrors((p) => ({ ...p, username: undefined }));
                  }}
                  disabled={!isAdmin || isCreating}
                  placeholder="rashid_ops"
                  className={cn(
                    "h-10 rounded-xl border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] dark:text-zinc-100 pl-7 text-sm font-mono focus:border-slate-950 dark:focus:border-white/30",
                    formErrors.username && "border-rose-400 focus:border-rose-500",
                  )}
                />
              </div>
              {formErrors.username ? (
                <p className="text-[11px] text-rose-500">{formErrors.username}</p>
              ) : (
                <p className="text-[10.5px] text-slate-400 dark:text-zinc-500">
                  User logs in using this username.
                </p>
              )}
            </div>

            {/* Role */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                Role <span className="text-rose-500">*</span>
              </Label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "admin" | "user")}
                disabled={!isAdmin || isCreating}
                aria-label="User Role"
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm text-slate-800 dark:text-zinc-100 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-white/5"
              >
                <option value="user">User (Standard Operations)</option>
                <option value="admin">Admin (Full System Management)</option>
              </select>
              <p className="text-[10.5px] text-slate-400 dark:text-zinc-500">
                {role === "admin"
                  ? "Admins can manage team users and settings."
                  : "Users can manage shipments & bookings."}
              </p>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                Password <span className="text-rose-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formErrors.password) setFormErrors((p) => ({ ...p, password: undefined }));
                  }}
                  disabled={!isAdmin || isCreating}
                  placeholder="Min 6 characters"
                  className={cn(
                    "h-10 rounded-xl border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] dark:text-zinc-100 pr-9 text-sm focus:border-slate-950 dark:focus:border-white/30",
                    formErrors.password && "border-rose-400 focus:border-rose-500",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {formErrors.password && (
                <p className="text-[11px] text-rose-500">{formErrors.password}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                Confirm Password <span className="text-rose-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (formErrors.confirmPassword)
                      setFormErrors((p) => ({ ...p, confirmPassword: undefined }));
                  }}
                  disabled={!isAdmin || isCreating}
                  placeholder="Repeat password"
                  className={cn(
                    "h-10 rounded-xl border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] dark:text-zinc-100 pr-9 text-sm focus:border-slate-950 dark:focus:border-white/30",
                    formErrors.confirmPassword && "border-rose-400 focus:border-rose-500",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                  }
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {formErrors.confirmPassword && (
                <p className="text-[11px] text-rose-500">{formErrors.confirmPassword}</p>
              )}
            </div>

            {/* Action Button */}
            <div className="flex items-end">
              <Button
                type="submit"
                disabled={!isAdmin || isCreating}
                className="h-10 w-full gap-2 rounded-xl bg-slate-950 dark:bg-white px-5 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isCreating ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="size-4" />
                    <span>Create User</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>

      {/* USERS DIRECTORY TABLE */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 dark:text-zinc-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or @username..."
              className="h-9 pl-9 rounded-xl border-slate-200 dark:border-white/10 text-xs bg-white dark:bg-[#161922] dark:text-zinc-100 focus:border-slate-950 dark:focus:border-white/30"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as "all" | "admin" | "user")}
              aria-label="Filter by role"
              className="h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-xs text-slate-700 dark:text-zinc-200 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins only</option>
              <option value="user">Users only</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
              aria-label="Filter by status"
              className="h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-xs text-slate-700 dark:text-zinc-200 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 dark:text-zinc-300">
              <thead className="bg-slate-50/70 dark:bg-white/[0.02] text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 border-b border-slate-200/80 dark:border-white/10">
                <tr>
                  <th scope="col" className="px-4 py-3 sm:px-5">
                    User
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Username
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Created
                  </th>
                  <th scope="col" className="px-4 py-3 text-right sm:px-5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 dark:text-zinc-500">
                      <RefreshCw className="mx-auto size-5 animate-spin text-slate-700 dark:text-zinc-300 mb-2" />
                      <span>Loading team accounts...</span>
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400 dark:text-zinc-500">
                      <Users className="mx-auto size-7 stroke-1 text-slate-300 dark:text-zinc-700 mb-2" />
                      <p className="font-medium text-slate-700 dark:text-zinc-300 text-sm">
                        No user accounts found
                      </p>
                      <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5">
                        {searchQuery || roleFilter !== "all" || statusFilter !== "all"
                          ? "Try adjusting your search query or filters."
                          : "Create your first user account above."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const initial = (u.fullName?.[0] || u.username?.[0] || "U").toUpperCase();

                    const formattedDate = (() => {
                      try {
                        return new Date(u.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        });
                      } catch {
                        return "—";
                      }
                    })();

                    return (
                      <tr
                        key={u.id}
                        className={cn(
                          "transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.03]",
                          !u.isActive && "opacity-65",
                        )}
                      >
                        <td className="px-4 py-3 sm:px-5 font-medium text-slate-900 dark:text-zinc-100">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={cn(
                                "grid size-8 shrink-0 place-items-center rounded-lg text-xs font-semibold",
                                u.role === "admin"
                                  ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                                  : "bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-zinc-200",
                              )}
                            >
                              {initial}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-950 dark:text-zinc-100 flex items-center gap-1.5">
                                {u.fullName}
                                {isSelf && (
                                  <span className="text-[10px] font-medium text-slate-400 dark:text-zinc-500">
                                    (You)
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-[11px] text-slate-400 dark:text-zinc-500 font-mono">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-zinc-300">
                          @{u.username}
                        </td>

                        <td className="px-4 py-3">
                          {u.role === "admin" ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100">
                              <ShieldCheck className="size-3.5 text-slate-700 dark:text-zinc-300" />
                              Admin
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400">
                              <UserIcon className="size-3.5 text-slate-400 dark:text-zinc-500" />
                              User
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          {u.isActive ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                              <span className="size-1.5 rounded-full bg-rose-500" />
                              Inactive
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-zinc-400">
                          {formattedDate}
                        </td>

                        <td className="px-4 py-3 text-right sm:px-5">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenEdit(u)}
                              disabled={!isAdmin}
                              className="h-7.5 px-2.5 rounded-lg text-xs font-medium gap-1 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-950 dark:hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                              title="Edit User Details"
                            >
                              <Edit2 className="size-3" />
                              <span>Edit</span>
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setStatusTargetUser(u)}
                              disabled={!isAdmin || isSelf}
                              className={cn(
                                "h-7.5 px-2.5 rounded-lg text-xs font-medium gap-1 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                                u.isActive
                                  ? "text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                                  : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/15",
                              )}
                              title={
                                isSelf
                                  ? "Cannot deactivate your own account"
                                  : u.isActive
                                    ? "Deactivate Account"
                                    : "Activate Account"
                              }
                            >
                              <Power className="size-3" />
                              <span>{u.isActive ? "Deactivate" : "Activate"}</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* EDIT USER MODAL */}
      <Dialog open={Boolean(editingUser)} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="max-w-md rounded-2xl bg-white dark:bg-[#111318] p-6 border border-slate-200 dark:border-white/10">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-slate-950 dark:text-zinc-100 flex items-center gap-2">
              <Edit2 className="size-4" />
              Edit User: @{editingUser?.username}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400">
              Update display name, administrative role, or reset password credentials.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                Full Name
              </Label>
              <Input
                value={editFullName}
                onChange={(e) => setEditFullName(e.target.value)}
                placeholder="Full Name"
                className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 text-sm focus:border-slate-950 dark:focus:border-white/30"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">Role</Label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as "admin" | "user")}
                aria-label="Edit Role"
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-sm text-slate-800 dark:text-zinc-100 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none"
              >
                <option value="user">User (Standard Operations)</option>
                <option value="admin">Admin (Full System Management)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                Reset Password (Optional)
              </Label>
              <div className="relative">
                <Input
                  type={showEditPassword ? "text" : "password"}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Leave blank to keep current password"
                  className="h-10 rounded-xl border-slate-200 dark:border-white/10 dark:bg-[#161922] dark:text-zinc-100 pr-9 text-sm focus:border-slate-950 dark:focus:border-white/30"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPassword(!showEditPassword)}
                  aria-label={showEditPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
                >
                  {showEditPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <p className="text-[10.5px] text-slate-400 dark:text-zinc-500">
                If provided, new password must be at least 6 characters.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingUser(null)}
              className="h-9 rounded-xl border-slate-200 dark:border-white/10 text-xs font-medium dark:text-zinc-300"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveEdit}
              disabled={isSavingEdit}
              className="h-9 gap-1.5 rounded-xl bg-slate-950 dark:bg-white px-4 text-xs font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
            >
              {isSavingEdit ? (
                <>
                  <RefreshCw className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="size-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CONFIRM STATUS TOGGLE MODAL */}
      <Dialog
        open={Boolean(statusTargetUser)}
        onOpenChange={(open) => !open && setStatusTargetUser(null)}
      >
        <DialogContent className="max-w-md rounded-2xl bg-white dark:bg-[#111318] p-6 border border-slate-200 dark:border-white/10">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "grid size-9 place-items-center rounded-xl",
                  statusTargetUser?.isActive
                    ? "bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    : "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                )}
              >
                <AlertTriangle className="size-4.5" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                  {statusTargetUser?.isActive ? "Deactivate Account?" : "Activate Account?"}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400">
                  Confirm status change for <strong>{statusTargetUser?.fullName}</strong> (@
                  {statusTargetUser?.username}).
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="py-2 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
            {statusTargetUser?.isActive ? (
              <p>
                Deactivating this user will <strong>immediately revoke access</strong> and block
                login attempts. Historical bookings and documents remain preserved.
              </p>
            ) : (
              <p>
                Activating this user will restore login access immediately with their assigned role.
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStatusTargetUser(null)}
              className="h-9 rounded-xl border-slate-200 dark:border-white/10 text-xs font-medium dark:text-zinc-300"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmToggleStatus}
              disabled={isTogglingStatus}
              className={cn(
                "h-9 gap-1.5 rounded-xl px-4 text-xs font-medium text-white cursor-pointer",
                statusTargetUser?.isActive
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-emerald-600 hover:bg-emerald-700",
              )}
            >
              {isTogglingStatus ? (
                <>
                  <RefreshCw className="size-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <Power className="size-3.5" />
                  <span>Confirm {statusTargetUser?.isActive ? "Deactivation" : "Activation"}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
