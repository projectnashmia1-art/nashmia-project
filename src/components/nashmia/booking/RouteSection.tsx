import { useState, useRef, useEffect } from "react";
import { Anchor, ArrowRight, Check, ChevronDown, Compass, MapPin, Search } from "lucide-react";
import { PORTS_OF_LOADING, PORTS_OF_DISCHARGE, type Port } from "@/lib/booking-data";
import { cn } from "@/lib/utils";

interface RouteSectionProps {
  pol: Port | null;
  onSelectPol: (port: Port) => void;
  pod: Port | null;
  onSelectPod: (port: Port) => void;
  errors?: {
    pol?: string;
    pod?: string;
  };
}

export function RouteSection({ pol, onSelectPol, pod, onSelectPod, errors }: RouteSectionProps) {
  const [polOpen, setPolOpen] = useState(false);
  const [polSearch, setPolSearch] = useState("");
  const [podOpen, setPodOpen] = useState(false);
  const [podSearch, setPodSearch] = useState("");

  const polRef = useRef<HTMLDivElement>(null);
  const podRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (polRef.current && !polRef.current.contains(event.target as Node)) {
        setPolOpen(false);
      }
      if (podRef.current && !podRef.current.contains(event.target as Node)) {
        setPodOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredPol = PORTS_OF_LOADING.filter(
    (p) =>
      p.name.toLowerCase().includes(polSearch.toLowerCase()) ||
      p.code.toLowerCase().includes(polSearch.toLowerCase()) ||
      p.country.toLowerCase().includes(polSearch.toLowerCase()),
  );

  const filteredPod = PORTS_OF_DISCHARGE.filter(
    (p) =>
      p.name.toLowerCase().includes(podSearch.toLowerCase()) ||
      p.code.toLowerCase().includes(podSearch.toLowerCase()) ||
      p.country.toLowerCase().includes(podSearch.toLowerCase()),
  );

  return (
    <section
      id="section-route"
      className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111318] p-6 sm:p-8 shadow-2xs transition-colors"
    >
      {/* Section Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-slate-950 dark:bg-white/10 dark:border dark:border-white/15 text-xs font-bold tabular-nums text-white dark:text-zinc-100">
              02
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-100 sm:text-2xl">
              Route
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 sm:text-sm">
            Define where the container is loading and where it is going.
          </p>
        </div>
        <span className="hidden rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-300 sm:inline-block">
          Maritime Corridor
        </span>
      </div>

      {/* Route Inputs with Central Directional Visualizer */}
      <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        {/* PORT OF LOADING */}
        <div className="space-y-2" ref={polRef}>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              Port of Loading (POL) <span className="text-rose-500">*</span>
            </label>
            {pol && (
              <span className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[10px] font-bold text-slate-950 dark:text-zinc-100">
                {pol.code}
              </span>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setPolOpen((prev) => !prev);
                setPodOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl border bg-white dark:bg-[#161922] px-4 py-3.5 text-left text-sm transition-all focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 cursor-pointer",
                polOpen
                  ? "border-slate-950 dark:border-white/30 ring-2 ring-slate-950/10 dark:ring-white/10"
                  : "border-slate-200 dark:border-white/10 hover:dark:border-white/20",
                errors?.pol &&
                  !pol &&
                  "border-rose-400 dark:border-rose-500/50 bg-rose-50/30 dark:bg-rose-500/10",
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-950 dark:text-zinc-100">
                  <Anchor className="size-4" />
                </div>
                <div>
                  {pol ? (
                    <div>
                      <p className="font-semibold text-slate-950 dark:text-zinc-100">{pol.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {pol.fullLabel}
                      </p>
                    </div>
                  ) : (
                    <span className="text-slate-400 dark:text-zinc-500">Select origin port...</span>
                  )}
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "size-4 text-slate-400 dark:text-zinc-500 transition-transform duration-200",
                  polOpen && "rotate-180 text-slate-950 dark:text-zinc-100",
                )}
              />
            </button>

            {errors?.pol && !pol && (
              <p className="mt-1 text-[11px] font-medium text-rose-500 dark:text-rose-400">
                {errors.pol}
              </p>
            )}

            {polOpen && (
              <div className="absolute z-30 mt-2 max-h-64 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-2 shadow-xl dark:shadow-[0_18px_40px_rgba(0,0,0,0.65)] animate-in fade-in zoom-in-95">
                <div className="relative mb-2 px-1">
                  <Search className="absolute left-3.5 top-2.5 size-3.5 text-slate-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    value={polSearch}
                    onChange={(e) => setPolSearch(e.target.value)}
                    placeholder="Search origin port or country..."
                    className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] py-2 pl-9 pr-3 text-xs text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none"
                    autoFocus
                  />
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                  {filteredPol.map((port) => (
                    <button
                      key={port.code}
                      type="button"
                      onClick={() => {
                        onSelectPol(port);
                        setPolOpen(false);
                        setPolSearch("");
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer",
                        pol?.code === port.code &&
                          "bg-slate-100 dark:bg-white/10 font-semibold text-slate-950 dark:text-zinc-100",
                      )}
                    >
                      <div>
                        <span className="font-semibold text-slate-950 dark:text-zinc-100">
                          {port.name}
                        </span>
                        <span className="ml-2 text-[11px] text-slate-500 dark:text-zinc-400">
                          {port.code} • {port.country}
                        </span>
                      </div>
                      {pol?.code === port.code && (
                        <Check className="size-4 text-slate-950 dark:text-zinc-100" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* DIRECTIONAL VISUALIZER */}
        <div className="my-2 flex flex-col items-center justify-center px-2 lg:my-0">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
            <span>PORT OF LOADING</span>
            <ArrowRight className="size-3 text-slate-950 dark:text-zinc-200" />
            <span>PORT OF DISCHARGE</span>
          </div>

          <div className="relative mt-2.5 flex w-full min-w-[140px] items-center justify-center">
            <div className="h-[1.5px] w-full bg-slate-200 dark:bg-white/15" />
            <div className="absolute flex size-7 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161922] shadow-2xs">
              <Compass className="size-3.5 text-slate-950 dark:text-zinc-100" />
            </div>
          </div>

          <span className="mt-1.5 text-[11px] font-semibold text-slate-600 dark:text-zinc-400 tabular-nums">
            {pol?.code ?? "POL"} → {pod?.code ?? "POD"}
          </span>
        </div>

        {/* PORT OF DISCHARGE */}
        <div className="space-y-2" ref={podRef}>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              Port of Discharge (POD) <span className="text-rose-500">*</span>
            </label>
            {pod && (
              <span className="rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] px-2 py-0.5 text-[10px] font-bold text-slate-950 dark:text-zinc-100">
                {pod.code}
              </span>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setPodOpen((prev) => !prev);
                setPolOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl border bg-white dark:bg-[#161922] px-4 py-3.5 text-left text-sm transition-all focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-white/10 cursor-pointer",
                podOpen
                  ? "border-slate-950 dark:border-white/30 ring-2 ring-slate-950/10 dark:ring-white/10"
                  : "border-slate-200 dark:border-white/10 hover:dark:border-white/20",
                errors?.pod &&
                  !pod &&
                  "border-rose-400 dark:border-rose-500/50 bg-rose-50/30 dark:bg-rose-500/10",
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-950 dark:text-zinc-100">
                  <MapPin className="size-4" />
                </div>
                <div>
                  {pod ? (
                    <div>
                      <p className="font-semibold text-slate-950 dark:text-zinc-100">{pod.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {pod.fullLabel}
                      </p>
                    </div>
                  ) : (
                    <span className="text-slate-400 dark:text-zinc-500">
                      Select destination port...
                    </span>
                  )}
                </div>
              </div>
              <ChevronDown
                className={cn(
                  "size-4 text-slate-400 dark:text-zinc-500 transition-transform duration-200",
                  podOpen && "rotate-180 text-slate-950 dark:text-zinc-100",
                )}
              />
            </button>

            {errors?.pod && !pod && (
              <p className="mt-1 text-[11px] font-medium text-rose-500 dark:text-rose-400">
                {errors.pod}
              </p>
            )}

            {podOpen && (
              <div className="absolute z-30 mt-2 max-h-64 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#14171F] p-2 shadow-xl dark:shadow-[0_18px_40px_rgba(0,0,0,0.65)] animate-in fade-in zoom-in-95">
                <div className="relative mb-2 px-1">
                  <Search className="absolute left-3.5 top-2.5 size-3.5 text-slate-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    value={podSearch}
                    onChange={(e) => setPodSearch(e.target.value)}
                    placeholder="Search destination port or country..."
                    className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161922] py-2 pl-9 pr-3 text-xs text-slate-950 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-slate-950 dark:focus:border-white/30 focus:outline-none"
                    autoFocus
                  />
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                  {filteredPod.map((port) => (
                    <button
                      key={port.code}
                      type="button"
                      onClick={() => {
                        onSelectPod(port);
                        setPodOpen(false);
                        setPodSearch("");
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.06] cursor-pointer",
                        pod?.code === port.code &&
                          "bg-slate-100 dark:bg-white/10 font-semibold text-slate-950 dark:text-zinc-100",
                      )}
                    >
                      <div>
                        <span className="font-semibold text-slate-950 dark:text-zinc-100">
                          {port.name}
                        </span>
                        <span className="ml-2 text-[11px] text-slate-500 dark:text-zinc-400">
                          {port.code} • {port.country}
                        </span>
                      </div>
                      {pod?.code === port.code && (
                        <Check className="size-4 text-slate-950 dark:text-zinc-100" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
