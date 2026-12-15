import { MessageSquarePlus, FileText } from "lucide-react";
import { PRESET_INSTRUCTIONS } from "@/lib/booking-data";

interface SpecialInstructionsSectionProps {
  instructions: string;
  onChangeInstructions: (text: string) => void;
}

export function SpecialInstructionsSection({
  instructions,
  onChangeInstructions,
}: SpecialInstructionsSectionProps) {
  const handleAddPreset = (preset: string) => {
    if (!instructions.trim()) {
      onChangeInstructions(preset);
    } else if (!instructions.includes(preset)) {
      onChangeInstructions(`${instructions.trim()}\n• ${preset}`);
    }
  };

  return (
    <section
      id="section-instructions"
      className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-8 shadow-2xs transition-colors"
    >
      {/* Section Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold tabular-nums text-white dark:text-zinc-100">
              05
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-100 sm:text-2xl">
              Special Instructions
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
            Anything the booking agent should know?
          </p>
        </div>
        <span className="hidden rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-400 sm:inline-block">
          Forwarder Direct
        </span>
      </div>

      {/* Textarea */}
      <div className="relative">
        <textarea
          rows={4}
          value={instructions}
          onChange={(e) => onChangeInstructions(e.target.value)}
          placeholder="Add special instructions for this booking (e.g. Please confirm availability before vessel cut-off)..."
          className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] p-4 text-sm leading-relaxed text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 transition-all focus:border-slate-950 dark:focus:border-white/30 focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10"
        />
      </div>

      {/* Recommended Standard Operations Presets */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          <FileText className="size-3.5 text-slate-700 dark:text-zinc-300" />
          <span>Operational Standard Clauses (Click to insert):</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_INSTRUCTIONS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAddPreset(preset)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-3 py-1.5 text-left text-xs font-medium text-slate-700 dark:text-zinc-300 transition-colors hover:border-slate-950 dark:hover:border-white/30 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-zinc-100 cursor-pointer"
            >
              <MessageSquarePlus className="size-3.5 text-slate-700 dark:text-zinc-300 shrink-0" />
              <span>{preset}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
