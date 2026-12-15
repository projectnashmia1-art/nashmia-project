import { Plus, Ship } from "lucide-react";

interface AddForwarderCardProps {
  onAddForwarder: () => void;
}

export function AddForwarderCard({ onAddForwarder }: AddForwarderCardProps) {
  return (
    <button
      type="button"
      onClick={onAddForwarder}
      className="group relative flex h-full min-h-[248px] w-full flex-col justify-between rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#111318] p-5 text-left transition-all duration-150 hover:border-slate-950 dark:hover:border-white/35 hover:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)] cursor-pointer"
    >
      <div>
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-white dark:text-zinc-100 transition-transform duration-150 group-hover:scale-105">
            <Ship className="size-4.5 stroke-[2]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[15.5px] font-bold text-slate-950 dark:text-zinc-100 tracking-tight leading-snug">
              Register New Forwarder
            </h3>
            <p className="text-[12.5px] font-medium text-slate-500 dark:text-zinc-400 truncate mt-0.5">
              Booking Agent &amp; Carrier Partner
            </p>
          </div>
        </div>

        <p className="mt-4 border-t border-slate-100 dark:border-white/[0.06] pt-3.5 text-[12.5px] text-slate-500 dark:text-zinc-400 leading-relaxed">
          Add freight booking agent contacts, contracted shipping lines, and monthly rate cards.
        </p>
      </div>

      <div className="mt-4 border-t border-slate-100 dark:border-white/[0.06] pt-3.5">
        <span className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-950 text-xs font-semibold text-white transition-colors group-hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:group-hover:bg-zinc-200">
          <Plus className="size-3.5" />
          <span>Add Forwarder Profile</span>
        </span>
      </div>
    </button>
  );
}
