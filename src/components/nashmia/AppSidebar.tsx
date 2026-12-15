import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ClipboardList,
  Container,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  Receipt,
  Send,
  Settings,
  Users,
  Warehouse,
  X,
  Moon,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { useState, useEffect, useCallback, memo } from "react";
import { AnimatePresence, motion } from "motion/react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { useNotifications } from "@/lib/notifications-context";
import { useTheme } from "@/lib/theme-context";

export type NavItem = {
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  href: string;
  exact?: boolean;
  roles?: string[];
  description?: string;
};

export type NavSection = {
  title: string;
  items: NavItem[];
};

const NAVIGATION_SECTIONS: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        icon: LayoutDashboard,
        href: "/",
        exact: true,
        description: "Operations metrics & activity",
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "New Booking",
        icon: Plus,
        href: "/new-booking",
        description: "Create export/import container booking",
      },
      {
        label: "Bookings",
        icon: Container,
        href: "/",
        exact: false,
        description: "Active container movements & cut-offs",
      },
      {
        label: "Requests",
        icon: ClipboardList,
        href: "/requests",
        badge: "6",
        description: "Forwarder quotation inquiries",
      },
    ],
  },
  {
    title: "Directory",
    items: [
      {
        label: "Buyers",
        icon: Users,
        href: "/buyers",
        description: "Buyer consignees & accounts",
      },
      {
        label: "Suppliers",
        icon: Warehouse,
        href: "/suppliers",
        description: "Shippers & cargo suppliers",
      },
      {
        label: "Forwarders",
        icon: Send,
        href: "/forwarders",
        description: "Ocean carriers & freight forwarders",
      },
    ],
  },
  {
    title: "Commercial",
    items: [
      {
        label: "Rate Cards",
        icon: Receipt,
        href: "/rate-cards",
        description: "Contracted freight tariff sheets",
      },
    ],
  },
  {
    title: "Records",
    items: [
      {
        label: "Documents",
        icon: FileText,
        href: "/documents",
        description: "Bills of lading, invoices & OCR records",
      },
      {
        label: "Emails",
        icon: Mail,
        href: "/emails",
        description: "Automated quotation inbox & threads",
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        label: "Settings",
        icon: Settings,
        href: "/settings",
        description: "Organization & workflow preferences",
      },
    ],
  },
];

function BrandLogoMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[18px] shrink-0 text-slate-900 dark:text-zinc-100"
      fill="none"
      strokeWidth="2"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
      <path d="M7 11v6a2 2 0 0 0 2 2h6" />
    </svg>
  );
}

function isItemActive(item: NavItem, currentPath: string, currentHash: string): boolean {
  if (!item.href) return false;

  if (item.href === "/") {
    if (item.label === "Dashboard") {
      return currentPath === "/" && !currentHash.includes("booking");
    }
    if (item.label === "Bookings") {
      return currentPath === "/" && currentHash.includes("booking");
    }
    return currentPath === "/";
  }

  if (item.exact) {
    return currentPath === item.href;
  }

  return currentPath === item.href || currentPath.startsWith(`${item.href}/`);
}

type RailHoverState = {
  label: string;
  top: number;
  badge?: string | number;
};

/**
 * Minimal Drawer Navigation Row (Icon + Text + Quiet Tabular Count)
 */
const DrawerNavRow = memo(function DrawerNavRow({
  item,
  isActive,
  dynamicBadge,
  tabIndex,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  dynamicBadge?: string | number;
  tabIndex?: number;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const displayBadge = dynamicBadge ?? item.badge;

  return (
    <Link
      to={item.href}
      tabIndex={tabIndex}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13.5px] transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white/30",
        isActive
          ? "bg-slate-100/90 dark:bg-white/10 font-medium text-slate-950 dark:text-white"
          : "font-normal text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-950 dark:hover:text-zinc-100",
      )}
    >
      <Icon
        className={cn(
          "size-[17px] shrink-0 transition-colors duration-150",
          isActive
            ? "text-slate-950 dark:text-white"
            : "text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-200",
        )}
        strokeWidth={isActive ? 2 : 1.65}
      />

      <span className="min-w-0 flex-1 truncate whitespace-nowrap">{item.label}</span>

      {Boolean(displayBadge) && (
        <span
          className={cn(
            "ml-auto shrink-0 text-[11.5px] font-medium tabular-nums",
            isActive
              ? "text-slate-900 dark:text-zinc-100"
              : "text-slate-400 dark:text-zinc-500 group-hover:text-slate-600 dark:group-hover:text-zinc-300",
          )}
        >
          {displayBadge}
        </span>
      )}
    </Link>
  );
});

/**
 * Minimal Desktop Slim Rail Item (Pure Icon, Zero Capsule Clutter)
 */
const RailNavItem = memo(function RailNavItem({
  item,
  isActive,
  dynamicBadge,
  onHover,
  onLeave,
}: {
  item: NavItem;
  isActive: boolean;
  dynamicBadge?: string | number;
  onHover: (state: RailHoverState) => void;
  onLeave: () => void;
}) {
  const Icon = item.icon;
  const displayBadge = dynamicBadge ?? item.badge;

  const handleMouseEnter = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onHover({
      label: item.label,
      top: rect.top + rect.height / 2,
      badge: displayBadge,
    });
  };

  return (
    <Link
      to={item.href}
      aria-label={item.label}
      aria-current={isActive ? "page" : undefined}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={onLeave}
      onFocus={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        onHover({
          label: item.label,
          top: rect.top + rect.height / 2,
          badge: displayBadge,
        });
      }}
      onBlur={onLeave}
      className={cn(
        "group relative flex size-10 items-center justify-center rounded-lg transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.94] outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white/30",
        isActive
          ? "bg-slate-100 dark:bg-white/10 text-slate-950 dark:text-white"
          : "text-slate-500 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-950 dark:hover:text-zinc-100",
      )}
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={isActive ? 2 : 1.65} />

      {Boolean(displayBadge) && (
        <span
          aria-hidden="true"
          className="absolute right-2 top-2 size-1.5 rounded-full bg-slate-900 dark:bg-white"
        />
      )}
    </Link>
  );
});

/**
 * Unified Minimal White Navigation System:
 * - Slim static 60px white rail on desktop (`lg+`) so page content never shifts/reflows
 * - Fast compositor-only slide-over drawer (`z-50`) that glides over the website when opened on desktop or mobile
 */
export const AppSidebar = memo(function AppSidebar({
  open: controlledOpen,
  onOpenChange,
  // Legacy optional props preserved for backwards compatibility
  collapsed: _collapsed,
  onToggle,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsed?: boolean;
  onToggle?: () => void;
} = {}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (isControlled) {
        onOpenChange?.(next);
      } else {
        setInternalOpen(next);
      }
    },
    [isControlled, onOpenChange],
  );

  const handleOpenDrawer = useCallback(() => {
    setOpen(true);
    onToggle?.();
  }, [setOpen, onToggle]);

  const handleCloseDrawer = useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  const location = useLocation();
  const navigate = useNavigate();
  const { profile, user, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [hoveredRail, setHoveredRail] = useState<RailHoverState | null>(null);

  const currentPath = location.pathname;
  const currentHash = location.hash ?? "";

  const displayName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string) ||
    (user?.email ? user.email.split("@")[0] : "Operations");
  const userRole = (
    profile?.role ||
    (user?.user_metadata?.role as string) ||
    "OPERATIONS"
  ).toLowerCase();
  const initial = (displayName.charAt(0) || user?.email?.charAt(0) || "N").toUpperCase();

  // Close drawer on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  // Lock body scroll only on mobile viewports while overlay is open
  useEffect(() => {
    if (!open || typeof window === "undefined" || window.innerWidth >= 1024) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    try {
      await signOut();
      toast.success("Signed out successfully");
      navigate({ to: "/login" });
    } catch {
      toast.success("Signed out");
      navigate({ to: "/login" });
    }
  };

  const getDynamicBadge = (item: NavItem) => {
    if (item.label === "Emails" && unreadCount > 0) {
      return unreadCount;
    }
    return item.badge;
  };

  const drawerTabIndex = open ? undefined : -1;

  return (
    <>
      {/* Desktop Static Slim Rail (60px, zero layout shift) */}
      <aside
        aria-label="Quick Navigation Rail"
        className="fixed inset-y-0 left-0 z-30 hidden h-[100dvh] w-[60px] flex-col bg-white dark:bg-[#0C0E12] border-r border-slate-200/80 dark:border-white/10 select-none lg:flex"
      >
        {/* Top Trigger: Opens full navigation drawer over the website */}
        <div className="flex h-14 shrink-0 items-center justify-center border-b border-slate-100 dark:border-white/10">
          <button
            type="button"
            onClick={handleOpenDrawer}
            aria-label="Open navigation menu"
            title="Open menu"
            className="flex size-9 items-center justify-center rounded-lg text-slate-600 dark:text-zinc-400 transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white/30"
          >
            <Menu className="size-[18px]" strokeWidth={1.75} />
          </button>
        </div>

        {/* Minimal Vertical Icon List */}
        <nav
          aria-label="Rail Navigation"
          className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-3 space-y-1 [scrollbar-width:none]"
        >
          {NAVIGATION_SECTIONS.flatMap((section) => section.items).map((item) => (
            <RailNavItem
              key={item.label}
              item={item}
              isActive={isItemActive(item, currentPath, currentHash)}
              dynamicBadge={getDynamicBadge(item)}
              onHover={setHoveredRail}
              onLeave={() => setHoveredRail(null)}
            />
          ))}
        </nav>

        {/* Minimal Footer Theme Toggle & Avatar */}
        <div className="flex shrink-0 flex-col items-center gap-2 border-t border-slate-100 dark:border-white/10 py-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            onMouseEnter={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setHoveredRail({
                label: resolvedTheme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
                top: rect.top + rect.height / 2,
              });
            }}
            onMouseLeave={() => setHoveredRail(null)}
            className="flex size-9 items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white cursor-pointer outline-none"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="size-[17px]" strokeWidth={1.75} />
            ) : (
              <Moon className="size-[17px]" strokeWidth={1.75} />
            )}
          </button>

          <Link
            to="/settings"
            aria-label={`Settings - ${displayName}`}
            onMouseEnter={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setHoveredRail({
                label: `${displayName} · Settings`,
                top: rect.top + rect.height / 2,
              });
            }}
            onMouseLeave={() => setHoveredRail(null)}
            className="flex size-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/10 text-[12px] font-semibold text-slate-800 dark:text-zinc-100 transition-colors duration-150 hover:bg-slate-200/80 dark:hover:bg-white/15 outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white/30"
          >
            {initial}
          </Link>
        </div>

        {/* Unclipped Floating Tooltip for Rail Icons */}
        <AnimatePresence>
          {hoveredRail && !open && (
            <motion.div
              key={hoveredRail.label}
              role="tooltip"
              initial={{ opacity: 0, x: -4, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -4, scale: 0.96 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              style={{ top: hoveredRail.top }}
              className="pointer-events-none fixed left-[68px] z-40 flex -translate-y-1/2 items-center gap-2 rounded-md bg-slate-900 dark:bg-zinc-800 dark:border dark:border-white/10 px-2.5 py-1 text-[12px] font-medium text-white shadow-md whitespace-nowrap"
            >
              <span>{hoveredRail.label}</span>
              {Boolean(hoveredRail.badge) && (
                <span className="text-[11px] font-normal text-slate-300 dark:text-zinc-400 tabular-nums">
                  {hoveredRail.badge}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </aside>

      {/* Lightweight Scrim Overlay (GPU opacity only, zero blur lag) */}
      <div
        aria-hidden="true"
        onClick={handleCloseDrawer}
        className={cn(
          "fixed inset-0 z-40 bg-slate-950/15 dark:bg-black/60 transition-opacity duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        )}
      />

      {/* Slide-Over Sidebar Drawer (slides smoothly over the website at z-50) */}
      <aside
        aria-label="Main Navigation"
        aria-hidden={!open}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[256px] max-w-[82vw] flex-col bg-white dark:bg-[#0C0E12] border-r border-slate-200/90 dark:border-white/10 shadow-[16px_0_40px_-8px_rgba(15,23,42,0.12)] dark:shadow-[16px_0_48px_-8px_rgba(0,0,0,0.7)] text-slate-700 dark:text-zinc-300 antialiased select-none transition-transform duration-280 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform",
          open ? "translate-x-0 pointer-events-auto" : "-translate-x-full pointer-events-none",
        )}
      >
        {/* Drawer Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 dark:border-white/10 px-4">
          <Link
            to="/"
            tabIndex={drawerTabIndex}
            onClick={handleCloseDrawer}
            aria-label="Nashmia Operations Home"
            className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white/30"
          >
            <BrandLogoMark />
            <span className="text-[14.5px] font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
              Nashmia
            </span>
          </Link>

          <button
            type="button"
            tabIndex={drawerTabIndex}
            onClick={handleCloseDrawer}
            aria-label="Close navigation menu"
            className="flex size-8 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-400 transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white/30"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Minimal Navigation Sections */}
        <nav
          aria-label="Primary Navigation"
          className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 space-y-4 [scrollbar-width:thin] [scrollbar-color:rgba(100,116,139,0.2)_transparent]"
        >
          {NAVIGATION_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-0.5">
              <div className="px-2.5 pb-1">
                <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                  {section.title}
                </span>
              </div>

              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <DrawerNavRow
                    key={item.label}
                    item={item}
                    isActive={isItemActive(item, currentPath, currentHash)}
                    dynamicBadge={getDynamicBadge(item)}
                    tabIndex={drawerTabIndex}
                    onNavigate={handleCloseDrawer}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Minimal User Footer */}
        <div className="shrink-0 border-t border-slate-100 dark:border-white/10 p-3 space-y-2">
          {/* Quick Theme Row */}
          <button
            type="button"
            tabIndex={drawerTabIndex}
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-lg border border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.04] px-2.5 py-1.5 text-[12px] font-medium text-slate-700 dark:text-zinc-300 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {resolvedTheme === "dark" ? (
                <Moon className="size-3.5 text-zinc-300" />
              ) : (
                <Sun className="size-3.5 text-amber-500" />
              )}
              <span>{resolvedTheme === "dark" ? "Dark Mode" : "Light Mode"}</span>
            </span>
            <span className="text-[10.5px] font-semibold text-slate-400 dark:text-zinc-500">
              Switch
            </span>
          </button>

          <div className="flex items-center justify-between gap-2">
            <Link
              to="/settings"
              tabIndex={drawerTabIndex}
              onClick={handleCloseDrawer}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-white/5 outline-none focus-visible:ring-2 focus-visible:ring-slate-900 dark:focus-visible:ring-white/30"
            >
              <span className="flex size-7.5 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-white/10 text-[11.5px] font-semibold text-slate-800 dark:text-zinc-100">
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-slate-900 dark:text-zinc-100 leading-tight">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-slate-400 dark:text-zinc-500 capitalize leading-tight">
                  {userRole}
                </p>
              </div>
            </Link>

            <button
              type="button"
              tabIndex={drawerTabIndex}
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 transition-colors duration-150 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <LogOut className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
});

/**
 * Backwards-compatible export for any direct consumers of MobileSidebar
 */
export function MobileSidebar(_props: { open?: boolean; onOpenChange?: (open: boolean) => void }) {
  return null;
}
