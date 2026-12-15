import { Box, Check, Minus, Plus } from "lucide-react";
import { CONTAINER_SPECS, type ContainerSize } from "@/lib/booking-data";
import { cn } from "@/lib/utils";
import { NashmiaCustomDatePicker } from "./NashmiaCustomDatePicker";

interface ContainerCargoSectionProps {
  containerSize: ContainerSize;
  onSelectSize?: (size: ContainerSize) => void;
  onSelectContainerSize?: (size: ContainerSize) => void;
  quantity: number;
  onChangeQuantity: (qty: number) => void;
  productDescription: string;
  onChangeProductDescription: (desc: string) => void;
  loadingDate: string;
  onChangeLoadingDate: (date: string) => void;
  errors?: {
    size?: string;
    quantity?: string;
    productDescription?: string;
    loadingDate?: string;
  };
}

const COMMON_COMMODITIES = [
  "Used Clothing & Textiles",
  "Cotton Yarn & Fabrics",
  "Surgical Instruments",
  "Leather Goods & Footwear",
  "Sports Goods & Accessories",
  "Industrial Hardware",
];

export function ContainerCargoSection({
  containerSize,
  onSelectSize,
  onSelectContainerSize,
  quantity,
  onChangeQuantity,
  productDescription,
  onChangeProductDescription,
  loadingDate,
  onChangeLoadingDate,
  errors,
}: ContainerCargoSectionProps) {
  const handleSelectSize = (size: ContainerSize) => {
    if (typeof onSelectSize === "function") {
      onSelectSize(size);
    }
    if (typeof onSelectContainerSize === "function") {
      onSelectContainerSize(size);
    }
  };

  return (
    <section
      id="section-cargo"
      className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-8 shadow-2xs transition-colors"
    >
      {/* Section Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold tabular-nums text-white dark:text-zinc-100">
              04
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-100 sm:text-2xl">
              Container & Cargo
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
            Add the equipment and cargo details for this movement.
          </p>
        </div>
        <span className="hidden rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-400 sm:inline-block">
          Equipment Specs
        </span>
      </div>

      {/* CONTAINER SIZE SELECTABLE CARDS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
            Container Equipment Size <span className="text-rose-500 dark:text-rose-400">*</span>
          </label>
          <span className="text-[11px] text-slate-400 dark:text-zinc-500">
            Standard ISO Freight Containers
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {(["20FT", "40FT", "40HC"] as ContainerSize[]).map((size) => {
            const spec = CONTAINER_SPECS[size];
            const isSelected = containerSize === size;

            return (
              <button
                key={size}
                type="button"
                onClick={() => handleSelectSize(size)}
                className={cn(
                  "group relative flex flex-col justify-between rounded-xl p-4 text-left transition-all duration-150 focus:outline-none cursor-pointer bg-white dark:bg-[#161922]",
                  isSelected
                    ? "border border-slate-950 dark:border-white ring-1 ring-slate-950 dark:ring-white/60"
                    : "border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25",
                )}
              >
                {/* Header with Icon & Check */}
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      "flex size-9 items-center justify-center rounded-lg transition-colors",
                      isSelected
                        ? "bg-slate-950 dark:bg-white text-white dark:text-slate-950"
                        : "border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-300",
                    )}
                  >
                    <Box className="size-4.5" />
                  </div>
                  {isSelected && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                      <Check className="size-3 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                {/* Size Name and Spec */}
                <div className="mt-3 space-y-0.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-slate-950 dark:text-zinc-100 tabular-nums">
                      {spec.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
                      {spec.sublabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-tight">
                    {spec.description}
                  </p>
                </div>

                {/* Bottom Badges */}
                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 dark:border-white/[0.06] pt-2 text-[10px] text-slate-400 dark:text-zinc-500 tabular-nums">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300">{spec.cbm}</span>
                  <span>•</span>
                  <span>Max {spec.maxPayload}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* THREE-COLUMN ROW: CONTAINER COUNT, LOADING DATE, CARGO DESCRIPTION */}
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* CONTAINER COUNT SELECTOR */}
        <div className="space-y-2 md:col-span-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
            Container Count <span className="text-rose-500 dark:text-rose-400">*</span>
          </label>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] p-2">
            <button
              type="button"
              onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="flex size-10 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-200 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] disabled:opacity-40 cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="size-4" />
            </button>
            <div className="text-center">
              <span className="text-xl font-bold text-slate-950 dark:text-zinc-100 tabular-nums">
                {quantity}
              </span>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                {quantity === 1 ? "Unit" : "Units"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeQuantity(quantity + 1)}
              className="flex size-10 items-center justify-center rounded-lg bg-slate-950 dark:bg-white text-white dark:text-slate-950 transition-colors hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="size-4" />
            </button>
          </div>
        </div>

        {/* LOADING DATE PICKER */}
        <div className="space-y-2 md:col-span-4">
          <NashmiaCustomDatePicker
            label="Loading Date"
            required
            value={loadingDate}
            onChange={onChangeLoadingDate}
            error={errors?.loadingDate}
          />
        </div>

        {/* COMMODITY / PRODUCT DESCRIPTION */}
        <div className="space-y-2 md:col-span-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
            Product / Contents <span className="text-rose-500 dark:text-rose-400">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={productDescription}
              onChange={(e) => onChangeProductDescription(e.target.value)}
              placeholder="Describe the cargo (e.g. Used clothing)..."
              className={cn(
                "w-full rounded-xl border bg-white dark:bg-[#161922] px-4 py-3.5 text-sm text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-all focus:border-slate-950 dark:focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10",
                errors?.productDescription && !productDescription
                  ? "border-rose-400 dark:border-rose-500/60 bg-rose-50/30 dark:bg-rose-500/10"
                  : "border-slate-200 dark:border-white/10",
              )}
            />
          </div>
          {errors?.productDescription && !productDescription && (
            <p className="text-[11px] font-medium text-rose-500 dark:text-rose-400">
              {errors.productDescription}
            </p>
          )}
        </div>
      </div>

      {/* QUICK COMMODITY PRESET CHIPS */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 dark:border-white/[0.06] pt-3.5">
        <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
          Cargo Presets:
        </span>
        {COMMON_COMMODITIES.slice(0, 4).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChangeProductDescription(c)}
            className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-zinc-300 transition-colors hover:border-slate-950 dark:hover:border-white/30 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 cursor-pointer"
          >
            + {c}
          </button>
        ))}
      </div>
    </section>
  );
}
