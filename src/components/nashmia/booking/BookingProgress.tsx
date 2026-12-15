import { Check } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface BookingProgressProps {
  currentStep: number;
  completedSteps?: boolean[];
  onSelectStep?: (stepIndex: number) => void;
}

const STEPS = [
  {
    number: "01",
    label: "Booking Details",
    shortLabel: "Parties",
    hint: "Buyer & pickup",
    id: "parties",
  },
  {
    number: "02",
    label: "Route & Shipping",
    shortLabel: "Route",
    hint: "Ports & forwarder",
    id: "route",
  },
  {
    number: "03",
    label: "Container & Cargo",
    shortLabel: "Cargo",
    hint: "Size & schedule",
    id: "cargo",
  },
  {
    number: "04",
    label: "Review & Rate",
    shortLabel: "Review",
    hint: "Rate & dispatch",
    id: "review",
  },
];

export function BookingProgress({
  currentStep,
  completedSteps,
  onSelectStep,
}: BookingProgressProps) {
  const safeStep = Math.max(0, Math.min(currentStep, STEPS.length - 1));
  const progressRatio = safeStep / (STEPS.length - 1);

  return (
    <nav
      aria-label="Booking progress"
      className="w-full min-w-0 max-w-full border-y border-slate-200/75 dark:border-white/[0.08] py-4 sm:py-5"
    >
      <div className="relative grid grid-cols-4 items-start">
        {/* Continuous Hairline Connector Track (aligned dead-center from Step 01 to Step 04) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[19px] left-[12.5%] right-[12.5%] h-[1.5px] -translate-y-1/2 rounded-full bg-slate-200/90 dark:bg-white/[0.1] overflow-hidden"
        >
          <motion.div
            initial={false}
            animate={{ scaleX: progressRatio }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full origin-left rounded-full bg-slate-950 dark:bg-white"
          />
        </div>

        {STEPS.map((step, index) => {
          const isCurrent = index === safeStep;
          const isCompleted = Boolean(completedSteps?.[index]) || index < safeStep;
          const isUpcoming = !isCurrent && !isCompleted;

          return (
            <button
              key={step.number}
              type="button"
              onClick={() => onSelectStep?.(index)}
              aria-current={isCurrent ? "step" : undefined}
              className="group relative z-10 flex min-h-[44px] flex-col items-center gap-2 px-1 py-1 text-center outline-none cursor-pointer transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:focus-visible:ring-white/25 rounded-lg"
            >
              {/* Node Slot with Smooth Sliding Active Ring */}
              <div className="relative flex size-[30px] items-center justify-center">
                {isCurrent && (
                  <motion.span
                    layoutId="booking-timeline-active-ring"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full border border-slate-950/15 bg-slate-950/[0.04] dark:border-white/25 dark:bg-white/[0.06]"
                  />
                )}

                <div
                  className={cn(
                    "relative flex size-[30px] items-center justify-center rounded-full border text-[11px] font-mono tabular-nums transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5",
                    isCurrent &&
                      "border-[1.75px] border-slate-950 dark:border-white bg-white dark:bg-[#090B0E] font-semibold text-slate-950 dark:text-white shadow-2xs",
                    !isCurrent &&
                      isCompleted &&
                      "border-slate-950 dark:border-white bg-slate-950 dark:bg-white text-white dark:text-slate-950",
                    isUpcoming &&
                      "border-slate-200/95 dark:border-white/15 bg-white dark:bg-[#090B0E] text-slate-400 dark:text-zinc-500 group-hover:border-slate-400 dark:group-hover:border-white/40 group-hover:text-slate-800 dark:group-hover:text-zinc-200",
                  )}
                >
                  {!isCurrent && isCompleted ? (
                    <Check className="size-3.5 stroke-[2.4]" />
                  ) : (
                    <span>{step.number}</span>
                  )}
                </div>
              </div>

              {/* Clean Single-Line Title & Quiet Sub-Label */}
              <div className="flex flex-col items-center gap-0.5 min-w-0 max-w-full">
                <span
                  className={cn(
                    "text-[11.5px] sm:text-[13px] tracking-tight whitespace-nowrap truncate max-w-full transition-colors duration-200",
                    isCurrent && "font-semibold text-slate-950 dark:text-white",
                    !isCurrent &&
                      isCompleted &&
                      "font-medium text-slate-700 dark:text-zinc-300 group-hover:text-slate-950 dark:group-hover:text-white",
                    isUpcoming &&
                      "font-normal text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300",
                  )}
                >
                  <span className="sm:hidden">{step.shortLabel}</span>
                  <span className="hidden sm:inline">{step.label}</span>
                </span>

                <span
                  className={cn(
                    "hidden md:block text-[11px] leading-tight whitespace-nowrap truncate max-w-full transition-colors duration-200",
                    isCurrent
                      ? "text-slate-500 dark:text-zinc-400"
                      : "text-slate-400/85 dark:text-zinc-500/90 group-hover:text-slate-500 dark:group-hover:text-zinc-400",
                  )}
                >
                  {step.hint}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
