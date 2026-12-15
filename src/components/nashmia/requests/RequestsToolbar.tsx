import { memo, useState, useEffect, useRef } from "react";
import { Search, LayoutGrid, Table as TableIcon, Kanban, X, ArrowUpDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LifecycleDropdownSelect } from "@/components/nashmia/common/LifecycleDropdownSelect";
import type { RequestStatus, RequestPriority, RequestsFilterState } from "@/types/requests";

interface RequestsToolbarProps {
  filters: RequestsFilterState;
  onFilterChange: (updates: Partial<RequestsFilterState>) => void;
  statusCounts: Record<string, number>;
  totalFiltered: number;
}

const STATUS_TABS: { label: string; value: RequestStatus | "All" }[] = [
  { label: "All", value: "All" },
  { label: "Pending Review", value: "Pending Review" },
  { label: "Rate Verification", value: "Rate Verification" },
  { label: "Line Allocation", value: "Line Allocation" },
  { label: "Approved", value: "Approved" },
  { label: "Needs Revision", value: "Revision Requested" },
];

export const RequestsToolbar = memo(function RequestsToolbar({
  filters,
  onFilterChange,
  statusCounts,
  totalFiltered,
}: RequestsToolbarProps) {
  const [localSearch, setLocalSearch] = useState(filters.search);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (filters.search !== localSearch && !isFirstRender.current) {
      setLocalSearch(filters.search);
    }
    isFirstRender.current = false;
  }, [filters.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== filters.search) {
        onFilterChange({ search: localSearch });
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [localSearch, filters.search, onFilterChange]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.status !== "All" ||
    filters.priority !== "All" ||
    filters.carrier !== "" ||
    filters.pol !== "" ||
    filters.pod !== "";

  const handleResetFilters = () => {
    setLocalSearch("");
    onFilterChange({
      search: "",
      status: "All",
      priority: "All",
      carrier: "",
      pol: "",
      pod: "",
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Top Row: Search + Compact Filters + View Switcher */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" />
          <Input
            type="text"
            placeholder="Search ref #, buyer, supplier, port, cargo..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="h-9.5 pl-9 pr-8 text-[13px] rounded-xl border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus-visible:ring-slate-900 dark:focus-visible:ring-white/20"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch("");
                onFilterChange({ search: "" });
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Filters & View Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <LifecycleDropdownSelect
            value={filters.priority}
            onChange={(val) => onFilterChange({ priority: val as RequestPriority | "All" })}
            options={[
              { value: "All", label: "All Priorities" },
              { value: "Urgent", label: "Urgent" },
              { value: "High", label: "High" },
              { value: "Normal", label: "Normal" },
              { value: "Flexible", label: "Flexible" },
            ]}
            placeholder="All Priorities"
            activeColor="teal"
            triggerClassName="h-9.5 min-w-[130px]"
          />

          <LifecycleDropdownSelect
            value={filters.carrier}
            onChange={(val) => onFilterChange({ carrier: val })}
            options={[
              { value: "", label: "All Lines" },
              { value: "MSC", label: "MSC Mediterranean" },
              { value: "Maersk", label: "Maersk Line" },
              { value: "CMA CGM", label: "CMA CGM" },
              { value: "Hapag-Lloyd", label: "Hapag-Lloyd" },
              { value: "ONE", label: "ONE Express" },
            ]}
            placeholder="All Lines"
            activeColor="teal"
            triggerClassName="h-9.5 min-w-[135px]"
          />

          <LifecycleDropdownSelect
            value={filters.sortBy}
            onChange={(val) => onFilterChange({ sortBy: val as RequestsFilterState["sortBy"] })}
            options={[
              { value: "date-desc", label: "Newest First" },
              { value: "date-asc", label: "Oldest First" },
              { value: "priority-desc", label: "Highest Priority" },
              { value: "rate-desc", label: "Highest Rate" },
              { value: "buyer-asc", label: "Buyer (A–Z)" },
            ]}
            placeholder="Sort"
            icon={<ArrowUpDown className="size-3.5" />}
            activeColor="teal"
            triggerClassName="h-9.5 min-w-[135px]"
          />

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-9.5 px-2.5 text-[12.5px] text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white cursor-pointer"
            >
              <X className="mr-1 size-3.5" />
              Reset
            </Button>
          )}

          {/* View Switcher Toggle */}
          <div className="flex items-center rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-100/70 dark:bg-[#161922] p-0.5">
            <button
              type="button"
              onClick={() => onFilterChange({ viewMode: "grid" })}
              className={`flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.viewMode === "grid"
                  ? "bg-white dark:bg-white text-slate-950 dark:text-slate-950 shadow-2xs"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100"
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">Cards</span>
            </button>
            <button
              type="button"
              onClick={() => onFilterChange({ viewMode: "table" })}
              className={`flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.viewMode === "table"
                  ? "bg-white dark:bg-white text-slate-950 dark:text-slate-950 shadow-2xs"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100"
              }`}
              title="Table View"
            >
              <TableIcon className="size-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => onFilterChange({ viewMode: "kanban" })}
              className={`flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.viewMode === "kanban"
                  ? "bg-white dark:bg-white text-slate-950 dark:text-slate-950 shadow-2xs"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100"
              }`}
              title="Stage Board View"
            >
              <Kanban className="size-3.5" />
              <span className="hidden sm:inline">Board</span>
            </button>
          </div>
        </div>
      </div>

      {/* Minimal Hairline Status Tabs */}
      <div className="flex items-center gap-5 border-b border-slate-200/70 dark:border-white/[0.08] overflow-x-auto scrollbar-none">
        {STATUS_TABS.map((tab) => {
          const count =
            tab.value === "All" ? statusCounts["All"] || 0 : statusCounts[tab.value] || 0;
          const isActive = filters.status === tab.value;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onFilterChange({ status: tab.value })}
              className={`relative flex shrink-0 items-center gap-1.5 pb-2.5 text-[13px] transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? "font-semibold text-slate-950 dark:text-white"
                  : "font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[11.5px] tabular-nums ${
                  isActive
                    ? "text-slate-700 dark:text-zinc-200"
                    : "text-slate-400 dark:text-zinc-500"
                }`}
              >
                {count}
              </span>
              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-slate-950 dark:bg-white" />
              )}
            </button>
          );
        })}

        <div className="ml-auto hidden pb-2.5 items-center text-[12px] text-slate-400 dark:text-zinc-500 tabular-nums md:flex shrink-0">
          {totalFiltered} {totalFiltered === 1 ? "request" : "requests"}
        </div>
      </div>
    </div>
  );
});
