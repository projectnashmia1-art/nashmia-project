import { memo, useState, useEffect, useRef } from "react";
import { Timer, AlertTriangle, Check, FileText, ExternalLink, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useDashboardData } from "@/components/nashmia/DashboardSections";
import { getAllUpcomingCutOffs, type UpcomingCutoffItem } from "@/lib/movement-cutoff-service";
import { UpcomingCutoffsSkeleton } from "@/components/nashmia/skeletons/DashboardSkeletons";

export const UpcomingCutoffsSection = memo(function UpcomingCutoffsSection() {
  const { bookings, isLoading } = useDashboardData();
  const [cutOffList, setCutOffList] = useState<UpcomingCutoffItem[]>(() =>
    getAllUpcomingCutOffs(bookings),
  );

  const bookingsRef = useRef(bookings);
  bookingsRef.current = bookings;

  useEffect(() => {
    setCutOffList(getAllUpcomingCutOffs(bookings));
  }, [bookings]);

  useEffect(() => {
    const refreshCutOffs = () => {
      setCutOffList(getAllUpcomingCutOffs(bookingsRef.current));
    };
    window.addEventListener("nashmia_movement_cutoff_updated", refreshCutOffs);
    window.addEventListener("nashmia:cut-off-saved", refreshCutOffs);
    window.addEventListener("nashmia:document-saved", refreshCutOffs);
    window.addEventListener("nashmia:attachment-saved", refreshCutOffs);
    window.addEventListener("nashmia_bookings_updated", refreshCutOffs);
    window.addEventListener("supabase_realtime_bookings_change", refreshCutOffs);
    window.addEventListener("storage", refreshCutOffs);

    return () => {
      window.removeEventListener("nashmia_movement_cutoff_updated", refreshCutOffs);
      window.removeEventListener("nashmia:cut-off-saved", refreshCutOffs);
      window.removeEventListener("nashmia:document-saved", refreshCutOffs);
      window.removeEventListener("nashmia:attachment-saved", refreshCutOffs);
      window.removeEventListener("nashmia_bookings_updated", refreshCutOffs);
      window.removeEventListener("supabase_realtime_bookings_change", refreshCutOffs);
      window.removeEventListener("storage", refreshCutOffs);
    };
  }, []);

  if (isLoading && bookings.length === 0) {
    return <UpcomingCutoffsSkeleton />;
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.03)] dark:shadow-none">
      <div className="flex items-center justify-between">
        <h3 className="text-[18px] font-semibold text-slate-900 dark:text-zinc-100">Upcoming Cut-offs</h3>
        <span className="text-[11.5px] font-medium text-slate-400 dark:text-zinc-500">By Movement</span>
      </div>
      <p className="mt-1 text-[13.5px] text-slate-500 dark:text-zinc-400">Deadlines in the next few days.</p>

      <div className="mt-5 space-y-2.5">
        {cutOffList.length === 0 ? (
          <div className="py-8 text-center flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-6">
            <span className="grid size-10 place-items-center rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-400 dark:text-zinc-500 mb-2">
              <Timer className="size-5" />
            </span>
            <p className="text-xs font-semibold text-slate-700 dark:text-zinc-200">No Upcoming Cut-Offs</p>
            <p className="text-[11.5px] text-slate-400 dark:text-zinc-500 max-w-xs mt-0.5">
              Cut-off deadlines extracted from carrier emails and notices will appear here
              automatically.
            </p>
          </div>
        ) : (
          <>
            {cutOffList.slice(0, 6).map((c, idx) => {
              const hasExplicitTime = Boolean(
                c.time && c.time !== "—" && c.time.toLowerCase() !== "pending",
              );

              return (
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent("nashmia_open_movement_drawer", {
                        detail: { reference: c.ref },
                      }),
                    );
                  }}
                  key={`cutoff-${c.type}-${c.ref}-${idx}`}
                  className="w-full text-left flex items-start gap-3 rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-[#161922] p-3.5 transition-colors hover:border-amber-200 dark:hover:border-amber-500/30 hover:bg-amber-50/40 dark:hover:bg-amber-500/10 cursor-pointer group"
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl border transition-colors mt-0.5",
                      c.requiresManualReview
                        ? "border-amber-300 dark:border-amber-500/30 bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 group-hover:bg-amber-200/80 dark:group-hover:bg-amber-500/25"
                        : "border-amber-200/80 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 group-hover:bg-amber-100/80 dark:group-hover:bg-amber-500/25",
                    )}
                  >
                    {c.requiresManualReview ? (
                      <AlertTriangle className="size-[17px] text-amber-700 dark:text-amber-300" />
                    ) : (
                      <Timer className="size-[17px]" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="num text-[12.5px] font-bold text-slate-900 dark:text-zinc-100 group-hover:text-amber-800 dark:group-hover:text-amber-300">
                        {c.ref}
                      </p>
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 bg-slate-200/70 dark:bg-white/[0.08] px-2 py-0.5 rounded">
                        {c.type}
                      </span>
                      {c.requiresManualReview ? (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/15 border border-amber-300/80 dark:border-amber-500/30 px-1.5 py-0.5 rounded shadow-2xs"
                          title={
                            c.reviewReason || "Date format is ambiguous or requires manual review"
                          }
                        >
                          <AlertTriangle className="size-2.5 text-amber-700 dark:text-amber-300" />
                          <span>Needs Review</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 rounded">
                          <Check className="size-2.5" />
                          <span>Verified</span>
                        </span>
                      )}
                      {c.pdfUrl && (
                        <a
                          href={c.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title={`Open original Cut-Off PDF: ${c.sourceDocumentName || "Cut-Off Notice"}`}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-[10px] font-semibold text-slate-700 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-500/40 hover:bg-blue-50/60 dark:hover:bg-blue-500/15 transition-colors shadow-2xs"
                        >
                          <FileText className="size-2.5 text-rose-500 dark:text-rose-400" />
                          <span>View PDF</span>
                          <ExternalLink className="size-2 opacity-60" />
                        </a>
                      )}
                    </div>

                    {/* Associated Booking Details Where Available */}
                    {c.bookingDetails && (
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 font-medium truncate mt-1">
                        {c.bookingDetails.lane && (
                          <span className="text-slate-700 dark:text-zinc-200 font-semibold">
                            {c.bookingDetails.lane}
                          </span>
                        )}
                        {c.bookingDetails.carrier && <span>· {c.bookingDetails.carrier}</span>}
                        {c.bookingDetails.vessel && <span>· {c.bookingDetails.vessel}</span>}
                        {c.bookingDetails.status && (
                          <span className="text-[9.5px] px-1 py-0.2 rounded bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 font-normal">
                            {c.bookingDetails.status}
                          </span>
                        )}
                      </div>
                    )}

                    {/* 48h Reminder Notification Pill if applicable */}
                    {c.reminderDateTime && (
                      <div className="mt-1">
                        <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-500/15 px-1.5 py-0.5 rounded">
                          48h: {c.reminderDateTime}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="num text-[13px] font-bold text-slate-900 dark:text-zinc-100">
                      {hasExplicitTime ? `${c.date} · ${c.time}` : c.date}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-900 dark:text-zinc-300 mt-0.5">{c.in}</p>
                  </div>
                </button>
              );
            })}

            {cutOffList.length > 6 && (
              <div className="pt-2 text-center">
                <Link
                  to="/requests"
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-900 dark:text-zinc-200 hover:underline"
                >
                  <span>View all {cutOffList.length} upcoming deadlines</span>
                  <ArrowRight className="size-3" />
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
});

export default UpcomingCutoffsSection;
