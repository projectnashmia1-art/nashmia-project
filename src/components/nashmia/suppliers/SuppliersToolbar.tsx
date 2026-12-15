import { useEffect, useRef } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Filter,
  Globe2,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Warehouse,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LOAD_POINT_TYPE_OPTIONS,
  SUPPLIER_COUNTRY_OPTIONS,
  SUPPLIER_SORT_OPTIONS,
} from "@/lib/suppliers-data";
import { cn } from "@/lib/utils";

interface SuppliersToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCountry: string;
  onCountryChange: (val: string) => void;
  selectedStatus: string;
  onStatusChange: (val: string) => void;
  selectedLoadPoint: string;
  onLoadPointChange: (val: string) => void;
  sortBy: string;
  onSortChange: (val: string) => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
  onResetFilters: () => void;
}

export function SuppliersToolbar({
  searchQuery,
  onSearchChange,
  selectedCountry,
  onCountryChange,
  selectedStatus,
  onStatusChange,
  selectedLoadPoint,
  onLoadPointChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  onResetFilters,
}: SuppliersToolbarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const hasActiveFilters =
    searchQuery !== "" ||
    selectedCountry !== "all" ||
    selectedStatus !== "all" ||
    selectedLoadPoint !== "all" ||
    sortBy !== "name-asc";

  // Global ⌘K / Ctrl+K keyboard shortcut handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const currentSortLabel = SUPPLIER_SORT_OPTIONS.find((s) => s.value === sortBy)?.label || "Sort";

  // Quick filter presets
  const quickFilters = [
    {
      label: "All Suppliers",
      active: selectedCountry === "all" && selectedStatus === "all" && selectedLoadPoint === "all",
      onClick: () => {
        onCountryChange("all");
        onStatusChange("all");
        onLoadPointChange("all");
      },
    },
    {
      label: "Active Only",
      active: selectedStatus === "Active",
      onClick: () => onStatusChange(selectedStatus === "Active" ? "all" : "Active"),
    },
    {
      label: "United Kingdom",
      active: selectedCountry === "United Kingdom",
      onClick: () =>
        onCountryChange(selectedCountry === "United Kingdom" ? "all" : "United Kingdom"),
    },
    {
      label: "Pakistan",
      active: selectedCountry === "Pakistan",
      onClick: () => onCountryChange(selectedCountry === "Pakistan" ? "all" : "Pakistan"),
    },
    {
      label: "Spain",
      active: selectedCountry === "Spain",
      onClick: () => onCountryChange(selectedCountry === "Spain" ? "all" : "Spain"),
    },
    {
      label: "Warehouses Only",
      active: selectedLoadPoint === "Warehouse",
      onClick: () => onLoadPointChange(selectedLoadPoint === "Warehouse" ? "all" : "Warehouse"),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-3.5 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* LEFT: Large Spotlight Search */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by supplier name, code, contact person, city, or loading point..."
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] pl-10 pr-20 text-[13.5px] text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-colors focus:border-slate-950 dark:focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10"
            />

            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search input"
                  className="rounded-lg p-1 text-slate-400 dark:text-zinc-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors"
                >
                  <X className="size-3.5" />
                </button>
              ) : (
                <kbd className="pointer-events-none hidden items-center gap-0.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 dark:text-zinc-500 sm:inline-flex">
                  ⌘ K
                </kbd>
              )}
            </div>
          </div>

          {/* RIGHT: Dropdown Filters & Grid/List Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Load Point Type Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-[13px] font-semibold transition-colors",
                    selectedLoadPoint !== "all"
                      ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]",
                  )}
                >
                  <Warehouse
                    className={cn(
                      "size-3.5",
                      selectedLoadPoint !== "all"
                        ? "text-white dark:text-slate-950"
                        : "text-slate-500 dark:text-zinc-400",
                    )}
                  />
                  <span className="max-w-[130px] truncate">
                    {selectedLoadPoint === "all" ? "Load Point" : selectedLoadPoint}
                  </span>
                  <ChevronDown className="size-3.5 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
              >
                <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Filter by Loading Type
                </DropdownMenuLabel>
                {LOAD_POINT_TYPE_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.value}
                    onClick={() => onLoadPointChange(opt.value)}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                  >
                    <span>{opt.label}</span>
                    {selectedLoadPoint === opt.value && (
                      <Check className="size-3.5 text-slate-950 dark:text-zinc-100" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Country Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-[13px] font-semibold transition-colors",
                    selectedCountry !== "all"
                      ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]",
                  )}
                >
                  <Globe2
                    className={cn(
                      "size-3.5",
                      selectedCountry !== "all"
                        ? "text-white dark:text-slate-950"
                        : "text-slate-400 dark:text-zinc-500",
                    )}
                  />
                  <span className="max-w-[120px] truncate">
                    {selectedCountry === "all" ? "Country" : selectedCountry}
                  </span>
                  <ChevronDown className="size-3.5 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
              >
                <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Filter by Country
                </DropdownMenuLabel>
                <DropdownMenuItem
                  key="all"
                  onClick={() => onCountryChange("all")}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                >
                  <span>All Countries</span>
                  {selectedCountry === "all" && (
                    <Check className="size-3.5 text-slate-950 dark:text-zinc-100" />
                  )}
                </DropdownMenuItem>
                {SUPPLIER_COUNTRY_OPTIONS.filter((c) => c !== "All Countries").map((country) => (
                  <DropdownMenuItem
                    key={country}
                    onClick={() => onCountryChange(country)}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                  >
                    <span>{country}</span>
                    {selectedCountry === country && (
                      <Check className="size-3.5 text-slate-950 dark:text-zinc-100" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Status Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-lg border px-3 text-[13px] font-semibold transition-colors",
                    selectedStatus !== "all"
                      ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06]",
                  )}
                >
                  <Filter
                    className={cn(
                      "size-3.5",
                      selectedStatus !== "all"
                        ? "text-white dark:text-slate-950"
                        : "text-slate-400 dark:text-zinc-500",
                    )}
                  />
                  <span>{selectedStatus === "all" ? "Status" : selectedStatus}</span>
                  <ChevronDown className="size-3.5 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-44 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
              >
                <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Account Status
                </DropdownMenuLabel>
                {[
                  { label: "All Statuses", value: "all" },
                  { label: "Active Only", value: "Active" },
                  { label: "Inactive", value: "Inactive" },
                  { label: "Archived", value: "Archived" },
                ].map((opt) => (
                  <DropdownMenuItem
                    key={opt.value}
                    onClick={() => onStatusChange(opt.value)}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                  >
                    <span>{opt.label}</span>
                    {selectedStatus === opt.value && (
                      <Check className="size-3.5 text-slate-900 dark:text-zinc-100" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Sort Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-[13px] font-semibold text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors"
                >
                  <ArrowUpDown className="size-3.5 text-slate-400 dark:text-zinc-500" />
                  <span className="hidden sm:inline">{currentSortLabel}</span>
                  <ChevronDown className="size-3.5 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52 rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-1.5 shadow-xl"
              >
                <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Sort Directory
                </DropdownMenuLabel>
                {SUPPLIER_SORT_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.value}
                    onClick={() => onSortChange(opt.value)}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
                  >
                    <span>{opt.label}</span>
                    {sortBy === opt.value && (
                      <Check className="size-3.5 text-slate-950 dark:text-zinc-100" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Reset Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 text-[13px] font-semibold text-slate-600 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 transition-colors"
                title="Reset all filters"
              >
                <RotateCcw className="size-3.5 text-slate-400 dark:text-zinc-500" />
                <span className="hidden md:inline">Reset</span>
              </button>
            )}

            {/* View Mode Toggle: Grid vs List */}
            <div className="flex items-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] p-1">
              <button
                type="button"
                onClick={() => onViewModeChange("grid")}
                aria-label="Grid View"
                className={cn(
                  "grid size-8 place-items-center rounded-md transition-colors",
                  viewMode === "grid"
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-400 dark:text-zinc-500 hover:text-slate-950 dark:hover:text-zinc-100",
                )}
                title="Grid view"
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange("list")}
                aria-label="List View"
                className={cn(
                  "grid size-8 place-items-center rounded-md transition-colors",
                  viewMode === "list"
                    ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    : "text-slate-400 dark:text-zinc-500 hover:text-slate-950 dark:hover:text-zinc-100",
                )}
                title="Table list view"
              >
                <List className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Filter Chips */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 pr-1">
          Quick Filters:
        </span>
        {quickFilters.map((pill) => (
          <button
            key={pill.label}
            type="button"
            onClick={pill.onClick}
            className={cn(
              "inline-flex h-7 items-center rounded-lg px-3 text-xs font-semibold transition-colors",
              pill.active
                ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                : "border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-600 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100",
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>
    </div>
  );
}
