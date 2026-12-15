import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2, Ship, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/theme-context";
import {
  resolveLocationCoords,
  generateMaritimeRoutePath,
  calculateVesselPositionOnRoute,
} from "@/lib/maritime-routing";

export interface TrackingMapSectionProps {
  originName?: string;
  originCountryCode?: string;
  polName?: string;
  polCountryCode?: string;
  transshipmentName?: string;
  transCountryCode?: string;
  destinationName?: string;
  destCountryCode?: string;
  vesselName?: string;
  vesselStatus?: string;
  etaFormatted?: string;
  className?: string;
}

export function TrackingMapSection({
  originName = "",
  polName = "",
  polCountryCode = "",
  transshipmentName = "",
  transCountryCode = "",
  destinationName = "",
  destCountryCode = "",
  vesselName = "",
  vesselStatus = "",
  etaFormatted = "",
  className,
}: TrackingMapSectionProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const containerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [mapType, setMapType] = useState<"positron" | "osm">("positron");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const originCoords = useMemo(
    () => resolveLocationCoords(originName || polName),
    [originName, polName],
  );
  const polCoords = useMemo(
    () => resolveLocationCoords(polName || originName),
    [polName, originName],
  );
  const destCoords = useMemo(() => resolveLocationCoords(destinationName), [destinationName]);
  const transshipmentCoords = useMemo(
    () => (transshipmentName ? resolveLocationCoords(transshipmentName) : null),
    [transshipmentName],
  );

  const routeWaypoints = useMemo(() => {
    return generateMaritimeRoutePath(polCoords, destCoords, transshipmentCoords);
  }, [polCoords, destCoords, transshipmentCoords]);

  const vesselTelemetry = useMemo(() => {
    return calculateVesselPositionOnRoute(routeWaypoints, 0.68);
  }, [routeWaypoints]);

  useEffect(() => {
    if (!containerRef.current || typeof window === "undefined") return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
      touchZoom: true,
      dragging: true,
      maxBounds: [
        [-85, -180],
        [85, 180],
      ],
      minZoom: 2,
      maxZoom: 16,
    });

    mapInstanceRef.current = map;

    const tileUrl =
      mapType === "positron"
        ? isDark
          ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

    const tileLayer = L.tileLayer(tileUrl, {
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    // 1. Subtle Base Route Track
    L.polyline(routeWaypoints, {
      color: isDark ? "#38BDF8" : "#0F172A",
      weight: 5,
      opacity: isDark ? 0.22 : 0.14,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(map);

    // 2. Crisp Dashed Maritime Route
    const activeRoute = L.polyline(routeWaypoints, {
      color: isDark ? "#38BDF8" : "#0F172A",
      weight: 2.5,
      opacity: 0.9,
      dashArray: "6, 6",
      lineCap: "round",
      lineJoin: "round",
    }).addTo(map);

    // 3. Port of Loading (POL) Marker
    const polIcon = L.divIcon({
      className: "custom-leaflet-marker",
      html: `
        <div class="relative flex items-center justify-center group cursor-pointer">
          <div class="size-6.5 rounded-full bg-white shadow-sm border-2 border-slate-900 flex items-center justify-center transition-transform hover:scale-110">
            <svg class="size-3.5 text-slate-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="5" r="3"/>
              <line x1="12" y1="22" x2="12" y2="8"/>
              <path d="M5 12H2a10 10 0 0 0 20 0h-3"/>
            </svg>
          </div>
          <div class="absolute -top-7 whitespace-nowrap bg-slate-900 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md shadow-xs pointer-events-none">
            ${polName} (${polCountryCode})
          </div>
        </div>
      `,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });

    const polMarker = L.marker(polCoords, { icon: polIcon }).addTo(map);
    polMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4; color: #0f172a; padding: 2px;">
        <b style="font-size: 13px;">${polName} (POL)</b><br/>
        <span style="color: #64748b;">Country: ${polCountryCode}</span><br/>
        <span style="color: #0f172a; font-weight: 600;">Status: Departed</span>
      </div>
    `);

    // 4. Transshipment Hub Marker
    if (transshipmentCoords) {
      const transIcon = L.divIcon({
        className: "custom-leaflet-marker",
        html: `
          <div class="relative flex items-center justify-center cursor-pointer">
            <div class="size-5.5 rotate-45 rounded bg-slate-800 text-white shadow-sm flex items-center justify-center border-2 border-white">
              <div class="size-1.5 rounded-full bg-white"></div>
            </div>
            <div class="absolute -top-6 whitespace-nowrap bg-slate-800 text-white text-[9.5px] font-medium px-1.5 py-0.5 rounded shadow-xs pointer-events-none">
              ${transshipmentName} (${transCountryCode})
            </div>
          </div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const transMarker = L.marker(transshipmentCoords, { icon: transIcon }).addTo(map);
      transMarker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4; color: #0f172a; padding: 2px;">
          <b style="font-size: 13px;">${transshipmentName}</b><br/>
          <span style="color: #64748b;">Transshipment Port (${transCountryCode})</span><br/>
          <span style="color: #475569; font-weight: 600;">Connection scheduled</span>
        </div>
      `);
    }

    // 5. Port of Discharge (POD) Marker
    const destIcon = L.divIcon({
      className: "custom-leaflet-marker",
      html: `
        <div class="relative flex items-center justify-center cursor-pointer group">
          <div class="size-7 rounded-full bg-rose-600 text-white shadow-sm border-2 border-white flex items-center justify-center transition-transform hover:scale-110">
            <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <div class="absolute -top-7 whitespace-nowrap bg-rose-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md shadow-xs pointer-events-none">
            ${destinationName} (${destCountryCode})
          </div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const destMarker = L.marker(destCoords, { icon: destIcon }).addTo(map);
    destMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4; color: #0f172a; padding: 2px;">
        <b style="font-size: 13px; color: #dc2626;">${destinationName} (POD)</b><br/>
        <span style="color: #64748b;">Destination Port (${destCountryCode})</span><br/>
        <span style="color: #059669; font-weight: 600;">ETA: ${etaFormatted}</span>
      </div>
    `);

    // 6. Live Vessel Marker
    const vesselIcon = L.divIcon({
      className: "custom-leaflet-vessel-marker",
      html: `
        <div class="relative flex items-center justify-center cursor-pointer group">
          <div class="absolute -inset-1.5 rounded-full bg-sky-500/20"></div>
          <div class="relative size-7.5 rounded-full bg-slate-950 text-white shadow-md border-2 border-white flex items-center justify-center transition-transform hover:scale-110">
            <svg class="size-4" style="transform: rotate(${vesselTelemetry.headingDeg}deg);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 19 21 12 17 5 21 12 2" />
            </svg>
          </div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    const vesselMarker = L.marker(vesselTelemetry.position, { icon: vesselIcon }).addTo(map);
    vesselMarker.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; line-height: 1.45; color: #0f172a; min-width: 170px;">
        <div style="font-size: 13px; font-weight: 700; margin-bottom: 2px;">${vesselName}</div>
        <div style="color: #0284c7; font-size: 11px; font-weight: 600; margin-bottom: 4px;">
          ${vesselStatus}
        </div>
        <div style="color: #475569; font-size: 11px;">Speed: <b>16.8 kts</b> · Course: <b>${vesselTelemetry.headingDeg}°</b></div>
        <div style="color: #64748b; font-size: 10.5px; margin-top: 2px;">
          Lat: ${vesselTelemetry.position[0].toFixed(2)}°N, Lng: ${vesselTelemetry.position[1].toFixed(2)}°E
        </div>
      </div>
    `);

    const bounds = activeRoute.getBounds();
    map.fitBounds(bounds, {
      padding: [45, 45],
      maxZoom: 6,
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [
    originCoords,
    polCoords,
    destCoords,
    transshipmentCoords,
    routeWaypoints,
    vesselTelemetry,
    polName,
    polCountryCode,
    destinationName,
    destCountryCode,
    transshipmentName,
    transCountryCode,
    vesselName,
    vesselStatus,
    etaFormatted,
    mapType,
    isDark,
  ]);

  const handleZoomIn = useCallback(() => {
    mapInstanceRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    mapInstanceRef.current?.zoomOut();
  }, []);

  const handleReset = useCallback(() => {
    if (!mapInstanceRef.current || routeWaypoints.length === 0) return;
    const poly = L.polyline(routeWaypoints);
    mapInstanceRef.current.fitBounds(poly.getBounds(), {
      padding: [45, 45],
      maxZoom: 6,
    });
  }, [routeWaypoints]);

  const handleToggleMapType = useCallback(() => {
    setMapType((prev) => (prev === "positron" ? "osm" : "positron"));
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
    setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 150);
  }, []);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden transition-all duration-300 bg-slate-100 dark:bg-[#0D1117] border-b border-slate-200/80 dark:border-white/10 select-none",
        isFullscreen
          ? "fixed inset-0 z-50 h-screen w-screen"
          : "h-[300px] sm:h-[350px] md:h-[390px]",
        className,
      )}
    >
      {/* Leaflet Map DOM Mount Node */}
      <div
        ref={containerRef}
        className="w-full h-full z-0 outline-none focus:outline-none bg-slate-100 dark:bg-[#0D1117]"
      />

      {/* Minimal Control Toolbar */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-0.5 bg-white/95 dark:bg-[#111318]/95 backdrop-blur-xs p-1 rounded-xl border border-slate-200/80 dark:border-white/15">
        <button
          type="button"
          onClick={handleZoomIn}
          className="size-7.5 flex items-center justify-center rounded-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          className="size-7.5 flex items-center justify-center rounded-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="size-7.5 flex items-center justify-center rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-t border-slate-100 dark:border-white/10"
          title="Reset voyage corridor view"
          aria-label="Reset route view"
        >
          <RotateCcw className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={handleToggleMapType}
          className="size-7.5 flex items-center justify-center rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-t border-slate-100 dark:border-white/10"
          title={`Switch map layer (currently ${mapType === "positron" ? "Minimal" : "OpenStreetMap"})`}
          aria-label="Toggle map layer"
        >
          <Layers className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={handleToggleFullscreen}
          className="size-7.5 flex items-center justify-center rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-t border-slate-100 dark:border-white/10"
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen map"}
          aria-label="Fullscreen"
        >
          {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </button>
      </div>

      {/* Vessel Telemetry Strip (Bottom Left) */}
      <div className="absolute bottom-3 left-4 z-20 hidden sm:flex items-center gap-2.5 bg-white/95 dark:bg-[#111318]/95 backdrop-blur-xs py-1.5 px-3 rounded-xl border border-slate-200/80 dark:border-white/15 text-xs text-slate-700 dark:text-zinc-200">
        <div className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          <Ship className="size-3.5 text-slate-700 dark:text-zinc-300" />
          <span className="text-slate-950 dark:text-zinc-100 font-semibold">{vesselName}</span>
        </div>
        <span className="text-slate-300 dark:text-zinc-700">·</span>
        <span className="text-slate-500 dark:text-zinc-400 text-[11px] tabular-nums">
          Course {vesselTelemetry.headingDeg}° · 16.8 kts
        </span>
        <span className="text-slate-300 dark:text-zinc-700">·</span>
        <span className="text-slate-900 dark:text-zinc-100 font-medium text-[11px]">
          {vesselStatus}
        </span>
      </div>

      {/* Route Corridor Caption (Bottom Right) */}
      <div className="absolute bottom-3 right-4 z-20 flex items-center gap-1.5 bg-white/95 dark:bg-[#111318]/95 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/15 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
        <span className="text-slate-950 dark:text-zinc-100">{polName}</span>
        <span className="text-slate-400 dark:text-zinc-500">→</span>
        {transshipmentName && (
          <>
            <span className="text-slate-500 dark:text-zinc-400">{transshipmentName}</span>
            <span className="text-slate-400 dark:text-zinc-500">→</span>
          </>
        )}
        <span className="text-slate-950 dark:text-zinc-100">{destinationName}</span>
      </div>
    </div>
  );
}
export default TrackingMapSection;
