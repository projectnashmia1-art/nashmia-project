import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from "react";
import {
  Anchor,
  ArrowLeft,
  ArrowLeftRight,
  Bell,
  Box,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Loader2,
  Share2,
  Ship,
  Star,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import {
  fetchShipmentAlertsFromSupabase,
  getShipmentSubscription,
} from "@/lib/tracking-alerts-service";
import type { DriveFile, FileType } from "@/components/nashmia/documents/documents-data";
import { getTrackingProviderConfig } from "@/lib/tracking-adapter";
import { useSupabaseRealtime } from "@/hooks/use-supabase-realtime";
import { fetchMovementDocuments, type BookingDocumentRow } from "@/lib/movement-document-service";
import { getOriginalDocumentBlob, triggerBrowserFileDownload } from "@/lib/client-document-store";
const TrackingMapSection = lazy(() =>
  import("./TrackingMapSection").then((m) => ({ default: m.TrackingMapSection })),
);
import { TrackingAlertsModal } from "./TrackingAlertsModal";
import type {
  FullBookingRecord,
  BookingContainerRow,
  BookingEventRow,
} from "@/lib/supabase-services";

export interface ShipmentTrackingViewProps {
  booking?: FullBookingRecord | Record<string, unknown> | null;
  movementId?: string | null;
  selectedContainerNumber?: string | null;
  onBack?: () => void;
  onClose?: () => void;
  isStandalonePage?: boolean;
}

function getCountryFlag(countryOrCode?: string | null): string {
  if (!countryOrCode) return "🌐";
  const clean = countryOrCode.trim().toUpperCase();
  if (
    clean === "GB" ||
    clean === "UK" ||
    clean.includes("UNITED KINGDOM") ||
    clean.includes("LONDON") ||
    clean.includes("KETTERING")
  )
    return "🇬🇧";
  if (
    clean === "PK" ||
    clean.includes("PAKISTAN") ||
    clean.includes("KARACHI") ||
    clean.includes("QASIM")
  )
    return "🇵🇰";
  if (clean === "LK" || clean.includes("SRI LANKA") || clean.includes("COLOMBO")) return "🇱🇰";
  if (clean === "US" || clean.includes("USA") || clean.includes("UNITED STATES")) return "🇺🇸";
  if (clean === "AE" || clean.includes("UAE") || clean.includes("DUBAI") || clean.includes("JEBEL"))
    return "🇦🇪";
  if (
    clean === "CN" ||
    clean.includes("CHINA") ||
    clean.includes("SHANGHAI") ||
    clean.includes("NINGBO")
  )
    return "🇨🇳";
  if (clean === "DE" || clean.includes("GERMANY") || clean.includes("HAMBURG")) return "🇩🇪";
  if (clean === "NL" || clean.includes("NETHERLANDS") || clean.includes("ROTTERDAM")) return "🇳🇱";
  if (clean === "SG" || clean.includes("SINGAPORE")) return "🇸🇬";
  if (clean === "TR" || clean.includes("TURKEY") || clean.includes("ISTANBUL")) return "🇹🇷";
  return "🌐";
}

function extractCountryCode(text?: string | null): string {
  if (!text) return "GB";
  const t = text.toUpperCase();
  if (
    t.includes("GB") ||
    t.includes("UK") ||
    t.includes("UNITED KINGDOM") ||
    t.includes("LONDON") ||
    t.includes("FELIXSTOWE") ||
    t.includes("SOUTHAMPTON") ||
    t.includes("KETTERING")
  )
    return "GB";
  if (t.includes("PK") || t.includes("PAKISTAN") || t.includes("KARACHI") || t.includes("QASIM"))
    return "PK";
  if (t.includes("LK") || t.includes("SRI LANKA") || t.includes("COLOMBO")) return "LK";
  if (t.includes("US") || t.includes("USA") || t.includes("UNITED STATES")) return "US";
  if (t.includes("AE") || t.includes("UAE") || t.includes("DUBAI") || t.includes("JEBEL"))
    return "AE";
  if (
    t.includes("CN") ||
    t.includes("CHINA") ||
    t.includes("SHANGHAI") ||
    t.includes("NINGBO") ||
    t.includes("SHENZHEN")
  )
    return "CN";
  if (t.includes("DE") || t.includes("GERMANY") || t.includes("HAMBURG") || t.includes("BREMEN"))
    return "DE";
  if (t.includes("NL") || t.includes("NETHERLANDS") || t.includes("ROTTERDAM")) return "NL";
  if (t.includes("SG") || t.includes("SINGAPORE")) return "SG";
  if (t.includes("TR") || t.includes("TURKEY") || t.includes("ISTANBUL") || t.includes("MERSIN"))
    return "TR";
  if (t.includes("BE") || t.includes("BELGIUM") || t.includes("ANTWERP")) return "BE";
  return "GB";
}

export function ShipmentTrackingView({
  booking,
  movementId,
  selectedContainerNumber,
  onBack,
}: ShipmentTrackingViewProps) {
  const [activeTab, setActiveTab] = useState<"info" | "documents">("info");
  const [isFavorited, setIsFavorited] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [alertsModalTab, setAlertsModalTab] = useState<"alerts" | "subscribe">("alerts");
  const [alertsCount, setAlertsCount] = useState(0);
  const [movementDocuments, setMovementDocuments] = useState<DriveFile[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [isTransportCollapsed, setIsTransportCollapsed] = useState(false);
  const [isProductCollapsed, setIsProductCollapsed] = useState(false);

  const { user } = useAuth();
  const providerConfig = useMemo(() => getTrackingProviderConfig(), []);

  const movementRef = useMemo(() => {
    return (
      (booking as { movement_number?: string })?.movement_number ||
      (booking as { booking_reference?: string })?.booking_reference ||
      (booking as { reference?: string })?.reference ||
      movementId ||
      "—"
    );
  }, [booking, movementId]);

  useEffect(() => {
    let active = true;
    if (!movementRef || movementRef === "—") {
      setAlertsCount(0);
      return;
    }
    fetchShipmentAlertsFromSupabase(movementRef, booking as FullBookingRecord)
      .then((al) => {
        if (active) setAlertsCount(al.length);
      })
      .catch(() => {
        if (active) setAlertsCount(0);
      });
    return () => {
      active = false;
    };
  }, [movementRef, booking]);

  const loadShipmentDocuments = useCallback(async () => {
    if (!movementRef || movementRef === "—") {
      setMovementDocuments([]);
      return;
    }
    setIsLoadingDocuments(true);
    try {
      const cleanRef = movementRef.trim().toUpperCase();
      const bkId = (booking as { id?: string })?.id;

      const supabaseDocs = await fetchMovementDocuments({
        movementRef: cleanRef,
        bookingId: bkId,
      });

      const convertedSupabaseDocs: DriveFile[] = supabaseDocs.map((sDoc) => {
        const ext = sDoc.extension.toLowerCase();
        const fileType: FileType =
          ext === "pdf"
            ? "PDF"
            : ext === "xlsx" || ext === "xls" || ext === "csv"
              ? "SPREADSHEET"
              : ext === "png" || ext === "jpg" || ext === "jpeg"
                ? "IMAGE"
                : ext === "docx" || ext === "doc"
                  ? "DOCUMENT"
                  : "OTHER";

        return {
          id: sDoc.id,
          name: sDoc.documentName,
          type: fileType,
          extension: sDoc.extension,
          owners: [
            {
              id: "owner-fwd",
              name: "Verified Freight Forwarder",
              email: "operations@nashmia.com",
              avatarBg: "bg-slate-900 text-white",
              avatarText: "F",
            },
          ],
          lastModified: new Date(sDoc.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          lastModifiedTimestamp: sDoc.createdAt,
          fileSize: sDoc.fileSizeFormatted,
          folderId: "folder-design",
          starred: true,
          sharedLink: sDoc.fileUrl,
          url: sDoc.fileUrl,
          metadata: {
            documentType: sDoc.displayType,
            displayDocumentType: sDoc.displayType,
            typeTag: sDoc.displayType,
            originalFilename: sDoc.documentName,
            fileName: sDoc.documentName,
            category: sDoc.displayType,
            bookingId: sDoc.bookingId,
            movementNumber: sDoc.movementNumber,
            movementReferenceNumber: sDoc.movementNumber,
            status: sDoc.status || "Verified",
            uploadStatus: sDoc.status || "Verified",
            fileSize: sDoc.fileSizeFormatted,
            fileUrl: sDoc.fileUrl,
            receivedDate: new Date(sDoc.createdAt).toLocaleDateString(),
            forwarder: "Freight Forwarder",
          },
        };
      });

      let serverMatched: DriveFile[] = [];
      try {
        const res = await fetch(`/api/documents?movementNumber=${encodeURIComponent(movementRef)}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.files)) {
            serverMatched = data.files.filter((doc: DriveFile) => {
              const docMov = (
                doc.metadata?.movementNumber ||
                doc.metadata?.movementReferenceNumber ||
                ""
              )
                .trim()
                .toUpperCase();
              const docBkId = doc.metadata?.bookingId;
              return (cleanRef && docMov === cleanRef) || (bkId && docBkId === bkId);
            });
          }
        }
      } catch (srvErr) {
        console.warn("[ShipmentTrackingView] Notice querying /api/documents:", srvErr);
      }

      const seen = new Set<string>();
      const combined: DriveFile[] = [];

      for (const d of [...convertedSupabaseDocs, ...serverMatched]) {
        const nameKey = (d.metadata?.originalFilename || d.name || "").toLowerCase().trim();
        const idKey = d.id;
        if (idKey && seen.has(idKey)) continue;
        if (nameKey && seen.has(nameKey)) continue;
        if (idKey) seen.add(idKey);
        if (nameKey) seen.add(nameKey);
        combined.push(d);
      }

      setMovementDocuments(combined);
    } catch (err) {
      console.warn("[ShipmentTrackingView] Fetch documents error:", err);
    } finally {
      setIsLoadingDocuments(false);
    }
  }, [movementRef, booking]);

  useEffect(() => {
    loadShipmentDocuments();
  }, [loadShipmentDocuments]);

  useSupabaseRealtime<BookingDocumentRow>({
    table: "booking_documents",
    filter: (booking as { id?: string })?.id
      ? `booking_id=eq.${(booking as { id?: string })!.id}`
      : undefined,
    enabled: Boolean(movementRef),
    onInsert: () => {
      loadShipmentDocuments();
    },
    onUpdate: () => {
      loadShipmentDocuments();
    },
    onDelete: () => {
      loadShipmentDocuments();
    },
  });

  const bookingEvents = useMemo(() => {
    const rawEvents = (booking as { events?: BookingEventRow[] })?.events;
    if (Array.isArray(rawEvents)) return rawEvents;
    return [];
  }, [booking]);

  const primaryContainer = useMemo(() => {
    const rawContainers = (booking as { containers?: BookingContainerRow[] })?.containers;
    if (Array.isArray(rawContainers) && rawContainers.length > 0) {
      if (selectedContainerNumber) {
        const found = rawContainers.find(
          (c) =>
            c.container_number &&
            c.container_number.toUpperCase() === selectedContainerNumber.toUpperCase(),
        );
        if (found) return found;
      }
      return rawContainers[0];
    }
    return null;
  }, [booking, selectedContainerNumber]);

  const containerNumber =
    primaryContainer?.container_number ||
    (booking as { container_number?: string })?.container_number ||
    (Array.isArray((booking as { containers?: unknown[] })?.containers) &&
    (booking as { containers?: unknown[] }).containers!.length === 0
      ? "No Containers Assigned"
      : "Pending Assignment");

  const masterBL =
    (booking as { booking_reference?: string })?.booking_reference ||
    (booking as { bl_number?: string })?.bl_number ||
    "—";
  const bookingNumber = movementRef;
  const containerType =
    primaryContainer?.container_size ||
    (booking as { container_size?: string })?.container_size ||
    "40HC";

  const gateInEvent = useMemo(() => {
    return bookingEvents.find((e) => {
      const type = (e.event_type || "").toLowerCase();
      const title = (e.title || "").toLowerCase();
      return (
        type.includes("gate-in") ||
        type.includes("gated in") ||
        type.includes("cargo received") ||
        title.includes("gate in")
      );
    });
  }, [bookingEvents]);

  const loadedEvent = useMemo(() => {
    return bookingEvents.find((e) => {
      const type = (e.event_type || "").toLowerCase();
      const title = (e.title || "").toLowerCase();
      return (
        type.includes("loaded") ||
        type.includes("stuffing") ||
        type.includes("container added") ||
        title.includes("loaded")
      );
    });
  }, [bookingEvents]);

  const departedEvent = useMemo(() => {
    return bookingEvents.find((e) => {
      const type = (e.event_type || "").toLowerCase();
      const title = (e.title || "").toLowerCase();
      return (
        type.includes("depart") ||
        type.includes("sail") ||
        type.includes("in transit") ||
        title.includes("depart")
      );
    });
  }, [bookingEvents]);

  const arrivalEvent = useMemo(() => {
    return bookingEvents.find((e) => {
      const type = (e.event_type || "").toLowerCase();
      const title = (e.title || "").toLowerCase();
      return type.includes("arriv") || type.includes("discharg") || title.includes("arrival");
    });
  }, [bookingEvents]);

  const carrier =
    (booking as { shipping_line?: { name?: string } })?.shipping_line?.name ||
    (booking as { carrier?: string })?.carrier ||
    (booking as { shipping_line_name?: string })?.shipping_line_name ||
    "Ocean Carrier";

  const currentVessel = (booking as { vessel_name?: string })?.vessel_name
    ? `${(booking as { vessel_name?: string }).vessel_name} ${
        (booking as { voyage_number?: string })?.voyage_number || ""
      }`.trim()
    : "Pending Allocation";

  const incoterms = (booking as { incoterms?: string })?.incoterms || "FOB";
  const shippingMode = (booking as { shipping_mode?: string })?.shipping_mode || "FCL";
  const houseBL = masterBL;

  const forwarderName =
    (booking as { forwarder?: { name?: string; company_name?: string } })?.forwarder
      ?.company_name ||
    (booking as { forwarder?: { name?: string } })?.forwarder?.name ||
    (booking as { forwarder_name?: string })?.forwarder_name ||
    "—";

  const forwarderRef = containerNumber;
  const grossWeight = primaryContainer?.weight
    ? `${primaryContainer.weight.toLocaleString()} kg`
    : "—";
  const grossWeightNum = primaryContainer?.weight || 0;
  const volume = "—";
  const packageNumber = "—";
  const productDescription =
    (booking as { product_description?: string })?.product_description || "Commercial Cargo";

  const originCity = useMemo(() => {
    if (booking?.origin) {
      const part = String(booking.origin).split(",")[0].trim();
      if (part) return part;
    }
    return (booking?.pol_name as string) || "POL";
  }, [booking]);

  const originCountry = useMemo(() => {
    return extractCountryCode((booking?.origin as string) || (booking?.pol_name as string) || "GB");
  }, [booking]);

  const polCity = useMemo(() => {
    if (booking?.pol_name) return String(booking.pol_name);
    if (booking?.origin) return String(booking.origin).split(",")[0].trim();
    return "POL";
  }, [booking]);

  const polCountry = useMemo(() => {
    return extractCountryCode((booking?.pol_name as string) || (booking?.origin as string) || "GB");
  }, [booking]);

  const transshipmentCity = "—";
  const transCountry = "—";

  const destCity = useMemo(() => {
    if (booking?.destination) {
      const part = String(booking.destination).split(",")[0].trim();
      if (part) return part;
    }
    return (booking?.pod_name as string) || "POD";
  }, [booking]);

  const destCountry = useMemo(() => {
    return extractCountryCode(
      (booking?.destination as string) || (booking?.pod_name as string) || "PK",
    );
  }, [booking]);

  const etaFormatted = (booking as { eta?: string })?.eta
    ? new Date((booking as { eta?: string }).eta!).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  const etdFormatted = (booking as { etd?: string })?.etd
    ? new Date((booking as { etd?: string }).etd!).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  const handleShare = () => {
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/tracking?ref=${encodeURIComponent(movementRef)}`;
      navigator.clipboard?.writeText(shareUrl).then(
        () => {
          toast.success("Tracking link copied to clipboard", {
            description: shareUrl,
          });
        },
        () => {
          toast.info(`Shipment Reference: ${movementRef}`);
        },
      );
    }
  };

  useEffect(() => {
    const sub = getShipmentSubscription(movementRef, user?.email || undefined);
    setIsSubscribed(Boolean(sub.emailEnabled || sub.inAppToastEnabled));
  }, [movementRef, user?.email]);

  const handleSubscribe = () => {
    setAlertsModalTab("subscribe");
    setShowAlertsModal(true);
  };

  const handleFavoriteToggle = () => {
    setIsFavorited((prev) => {
      const next = !prev;
      if (next) {
        toast.success(`Shipment ${movementRef} added to favorites`);
      } else {
        toast.info(`Removed ${movementRef} from favorites`);
      }
      return next;
    });
  };

  const handleViewDoc = useCallback((doc: DriveFile) => {
    const directUrl =
      doc.url ||
      doc.sharedLink ||
      doc.metadata?.fileUrl ||
      (doc.metadata?.storagePath
        ? `/api/documents/download?path=${encodeURIComponent(doc.metadata.storagePath)}`
        : null);

    if (directUrl && directUrl !== "#") {
      const opened = window.open(directUrl, "_blank", "noopener,noreferrer");
      if (!opened) {
        const a = document.createElement("a");
        a.href = directUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      toast.success(`Opening ${doc.name}`);
      return;
    }

    const msgId = doc.metadata?.gmailMessageId || doc.metadata?.emailMessageId;
    const attId = (doc.metadata as Record<string, unknown>)?.attachmentId as string | undefined;
    if (msgId && attId) {
      const filename = doc.metadata?.originalFilename || doc.metadata?.fileName || doc.name;
      const downloadEndpoint = `/api/gmail/attachment?messageId=${encodeURIComponent(msgId)}&attachmentId=${encodeURIComponent(attId)}&filename=${encodeURIComponent(filename)}&mimeType=${encodeURIComponent(doc.metadata?.fileFormat || "application/octet-stream")}`;
      window.open(downloadEndpoint, "_blank", "noopener,noreferrer");
      toast.success(`Opening ${doc.name}`);
      return;
    }

    toast.info(`Document "${doc.name}" is synchronizing from forwarder email.`);
  }, []);

  const handleDownloadDoc = useCallback(async (doc: DriveFile) => {
    const filename =
      doc.metadata?.originalFilename || doc.metadata?.fileName || doc.name || "document.pdf";
    const keysToCheck = [
      doc.id,
      doc.metadata?.storagePath,
      doc.metadata?.originalFilename,
      doc.name,
    ].filter(Boolean) as string[];

    for (const key of keysToCheck) {
      try {
        const stored = await getOriginalDocumentBlob(key);
        if (stored && stored.blob && stored.blob.size > 0) {
          triggerBrowserFileDownload(stored.blob, stored.filename || filename);
          toast.success(`Downloaded original document: ${stored.filename || filename}`);
          return;
        }
      } catch {
        // Fall back to network
      }
    }

    if (doc.metadata?.storagePath) {
      const a = document.createElement("a");
      a.href = `/api/documents/download?path=${encodeURIComponent(doc.metadata.storagePath)}&download=true&filename=${encodeURIComponent(filename)}`;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success(`Downloading ${doc.name}`);
      return;
    }

    const msgId = doc.metadata?.gmailMessageId || doc.metadata?.emailMessageId;
    const attId = (doc.metadata as Record<string, unknown>)?.attachmentId as string | undefined;
    if (msgId && attId) {
      const downloadEndpoint = `/api/gmail/attachment?messageId=${encodeURIComponent(msgId)}&attachmentId=${encodeURIComponent(attId)}&filename=${encodeURIComponent(filename)}&mimeType=${encodeURIComponent(doc.metadata?.fileFormat || "application/octet-stream")}&download=true`;
      const a = document.createElement("a");
      a.href = downloadEndpoint;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success(`Downloading ${doc.name}`);
      return;
    }

    const downloadUrl = doc.url || doc.metadata?.fileUrl || doc.sharedLink;
    if (
      downloadUrl &&
      downloadUrl !== "#" &&
      !downloadUrl.startsWith("https://drive.nashmia.com")
    ) {
      const a = document.createElement("a");
      const urlWithParam = downloadUrl.includes("?")
        ? `${downloadUrl}&download=true`
        : `${downloadUrl}?download=true`;
      a.href = urlWithParam;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success(`Downloading ${doc.name}`);
      return;
    }

    toast.info(`Document "${doc.name}" is synchronizing from forwarder email.`);
  }, []);

  if (!booking && !movementId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] p-8 text-center bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 m-6">
        <Ship className="size-10 text-slate-300 dark:text-zinc-600 mb-3" />
        <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
          No Active Shipment Selected
        </h3>
        <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mt-1">
          Select a booking from Movements or Requests to view visual tracking, milestones, and
          transport documents.
        </p>
        <button
          type="button"
          onClick={() => {
            if (onBack) onBack();
            else if (typeof window !== "undefined") window.location.href = "/";
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-950 dark:bg-white px-4 py-2 text-xs font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Dashboard</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col min-h-full w-full bg-white dark:bg-[#090B0E] text-slate-800 dark:text-zinc-100 antialiased font-sans">
      <div className="flex flex-col lg:flex-row flex-1 w-full min-h-0">
        {/* ================= LEFT SIDEBAR: SHIPMENT TIMELINE ================= */}
        <aside className="w-full lg:w-[340px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] p-5 lg:p-6 lg:min-h-full flex flex-col justify-start z-10">
          {/* POD Summary Card */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 bg-white dark:bg-[#151820]">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#111318] text-slate-600 dark:text-zinc-300 shrink-0">
                <Clock className="size-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
                  POD · Estimated Arrival
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-sm font-semibold text-slate-950 dark:text-zinc-100 truncate">
                    {destCity}
                  </span>
                  <span className="text-sm shrink-0 leading-none">
                    {getCountryFlag(destCountry)}
                  </span>
                </div>
                <span className="text-xs tabular-nums text-slate-500 dark:text-zinc-400 block mt-0.5">
                  {etaFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* Alerts Trigger Bar */}
          <button
            type="button"
            onClick={() => {
              setAlertsModalTab("alerts");
              setShowAlertsModal(true);
            }}
            className="mt-3 w-full rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#151820] hover:bg-slate-100/70 dark:hover:bg-white/[0.06] px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span>Alerts List</span>
              <span className="tabular-nums font-semibold text-slate-950 dark:text-zinc-100">
                ({alertsCount})
              </span>
            </div>
            <ArrowLeftRight className="size-3.5 text-slate-400 dark:text-zinc-500" />
          </button>

          <p className="mt-3 px-1 text-[11px] text-slate-400 dark:text-zinc-500">
            All timestamps displayed in UTC
          </p>

          {/* VERTICAL TIMELINE */}
          <div className="mt-5 space-y-0 relative pl-1">
            {/* 1. ORIGIN */}
            <div className="relative flex items-start gap-3.5 pb-6">
              <div className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                <Building2 className="size-3.5" />
              </div>
              <div className="absolute left-3.5 top-7 bottom-0 w-px bg-slate-200 dark:bg-white/15" />

              <div className="pt-0.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13.5px] font-semibold text-slate-950 dark:text-zinc-100">
                    {originCity}
                  </span>
                  <span className="text-sm leading-none">{getCountryFlag(originCountry)}</span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-zinc-500">Origin dispatch</p>
              </div>
            </div>

            {/* 2. DEPARTURE PORT */}
            <div className="relative flex items-start gap-3.5 pb-6">
              <div className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                <Anchor className="size-3.5" />
              </div>
              <div className="absolute left-3.5 top-7 bottom-0 w-px bg-slate-200 dark:bg-white/15" />

              <div className="pt-0.5 flex-1 min-w-0 space-y-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13.5px] font-semibold text-slate-950 dark:text-zinc-100">
                    {polCity}
                  </span>
                  <span className="text-sm leading-none">{getCountryFlag(polCountry)}</span>
                </div>

                {/* Gate-In */}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-zinc-200">
                    {gateInEvent || loadedEvent || departedEvent ? (
                      <Check className="size-3.5 stroke-[2.5] text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600 shrink-0 ml-1" />
                    )}
                    <span>Container gate in at departure port</span>
                  </div>
                  <p className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500 pl-5.5">
                    {gateInEvent?.occurred_at || gateInEvent?.event_date
                      ? new Date(
                          gateInEvent.occurred_at || gateInEvent.event_date,
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : (booking as { loading_date?: string })?.loading_date || etdFormatted}
                  </p>
                </div>

                {/* Loaded on vessel */}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-zinc-200">
                    {loadedEvent || departedEvent ? (
                      <Check className="size-3.5 stroke-[2.5] text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600 shrink-0 ml-1" />
                    )}
                    <span>Container loaded on vessel</span>
                  </div>
                  <p className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500 pl-5.5">
                    {loadedEvent?.occurred_at || loadedEvent?.event_date
                      ? new Date(
                          loadedEvent.occurred_at || loadedEvent.event_date,
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "Scheduled before ETD"}
                  </p>
                </div>

                {/* Vessel Departure */}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-zinc-200">
                    {departedEvent ? (
                      <Check className="size-3.5 stroke-[2.5] text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600 shrink-0 ml-1" />
                    )}
                    <span>Vessel departure</span>
                  </div>
                  <p className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500 pl-5.5">
                    {departedEvent?.occurred_at || departedEvent?.event_date
                      ? new Date(
                          departedEvent.occurred_at || departedEvent.event_date,
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : `${etdFormatted} (Estimated)`}
                  </p>
                </div>
              </div>
            </div>

            {/* 3. IN-TRANSIT VESSEL MARKER */}
            <div className="relative flex items-center gap-3.5 pb-6">
              <div className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full bg-slate-950 dark:bg-white text-white dark:text-slate-950">
                <Ship className="size-3.5" />
              </div>
              <div className="absolute left-3.5 top-7 bottom-0 w-0 border-l border-dashed border-slate-300 dark:border-white/20" />

              <div className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                {departedEvent
                  ? "Vessel en route per maritime schedule"
                  : "Transit corridor scheduled"}
              </div>
            </div>

            {/* 4. TRANSSHIPMENT PORT */}
            <div className="relative flex items-start gap-3.5 pb-6">
              <div className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-[#151820] text-slate-400 dark:text-zinc-400">
                <Anchor className="size-3.5" />
              </div>
              <div className="absolute left-3.5 top-7 bottom-0 w-0 border-l border-dashed border-slate-300 dark:border-white/20" />

              <div className="pt-0.5 flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13.5px] font-semibold text-slate-950 dark:text-zinc-100">
                    {transshipmentCity}
                  </span>
                  <span className="text-sm leading-none">{getCountryFlag(transCountry)}</span>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                  Transshipment passage · En route corridor
                </p>
              </div>
            </div>

            {/* 5. DESTINATION PORT */}
            <div className="relative flex items-start gap-3.5 pb-2">
              <div className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-[#151820] text-slate-400 dark:text-zinc-400">
                <Anchor className="size-3.5" />
              </div>

              <div className="pt-0.5 flex-1 min-w-0 space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13.5px] font-semibold text-slate-950 dark:text-zinc-100">
                    {destCity}
                  </span>
                  <span className="text-sm leading-none">{getCountryFlag(destCountry)}</span>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-300">
                    {arrivalEvent ? (
                      <Check className="size-3.5 stroke-[2.5] text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600 shrink-0 ml-1" />
                    )}
                    <span>Vessel arrival</span>
                  </div>
                  <p className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500 pl-5.5">
                    {arrivalEvent?.occurred_at || arrivalEvent?.event_date
                      ? new Date(
                          arrivalEvent.occurred_at || arrivalEvent.event_date,
                        ).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : `${etaFormatted} (Estimated ETA)`}
                  </p>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-300">
                    <span className="size-1.5 rounded-full bg-slate-300 dark:bg-zinc-600 shrink-0 ml-1" />
                    <span>Container discharge &amp; gate out</span>
                  </div>
                  <p className="text-[11px] tabular-nums text-slate-400 dark:text-zinc-500 pl-5.5">
                    {arrivalEvent ? "Discharge scheduled" : `${etaFormatted} (Pending arrival)`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* ================= RIGHT / MAIN CONTENT AREA ================= */}
        <main className="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#090B0E]">
          {/* MAP CANVAS WITH FLOATING BACK BUTTON */}
          <div className="relative w-full">
            <Suspense
              fallback={
                <div className="relative w-full h-[300px] sm:h-[350px] md:h-[390px] bg-slate-100 dark:bg-[#0D1117] border-b border-slate-200/80 dark:border-white/10 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2 text-slate-400 dark:text-zinc-400">
                    <div className="size-5 rounded-full border-2 border-slate-300 dark:border-white/15 border-t-slate-900 dark:border-t-white animate-spin" />
                    <span className="text-xs font-medium">Loading live route map...</span>
                  </div>
                </div>
              }
            >
              <TrackingMapSection
                originName={originCity}
                originCountryCode={originCountry}
                polName={polCity}
                polCountryCode={polCountry}
                transshipmentName={transshipmentCity}
                transCountryCode={transCountry}
                destinationName={destCity}
                destCountryCode={destCountry}
                vesselName={currentVessel}
                vesselStatus={
                  (booking as { status?: string })?.status ||
                  (departedEvent ? "In Transit" : "Scheduled")
                }
                etaFormatted={etaFormatted}
              />
            </Suspense>

            {/* Floating Back Button */}
            <div className="absolute top-4 left-4 z-20">
              <button
                type="button"
                onClick={() => {
                  if (onBack) {
                    onBack();
                  } else if (typeof window !== "undefined") {
                    if (window.history.length > 1) {
                      window.history.back();
                    } else {
                      window.location.href = `/?selected=${encodeURIComponent((booking as { id?: string })?.id || movementRef)}`;
                    }
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 dark:bg-[#111318]/95 backdrop-blur-xs border border-slate-200/80 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-[#161922] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
                <span>Back to Movement Details</span>
              </button>
            </div>
          </div>

          {/* SHIPMENT HEADER & CONTROLS */}
          <div className="px-5 sm:px-8 pt-6 pb-0">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleFavoriteToggle}
                  className="text-slate-400 dark:text-zinc-500 hover:text-amber-500 dark:hover:text-amber-400 transition-colors cursor-pointer"
                  title="Bookmark shipment"
                  aria-label="Favorite"
                >
                  <Star
                    className={cn(
                      "size-5 stroke-[1.8] transition-colors",
                      isFavorited && "fill-amber-400 text-amber-400",
                    )}
                  />
                </button>
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-950 dark:text-zinc-100">
                  {movementRef}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white dark:bg-[#111318] border border-slate-200/80 dark:border-white/15 px-3.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Share2 className="size-3.5" />
                  <span>Share</span>
                </button>

                <button
                  type="button"
                  onClick={handleSubscribe}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-colors cursor-pointer",
                    isSubscribed
                      ? "bg-slate-950 dark:bg-white border-slate-950 dark:border-white text-white dark:text-slate-950"
                      : "bg-white dark:bg-[#111318] border-slate-200/80 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white",
                  )}
                >
                  <Bell className={cn("size-3.5", isSubscribed && "fill-current")} />
                  <span>{isSubscribed ? "Subscribed" : "Subscribe"}</span>
                </button>
              </div>
            </div>

            {/* Unboxed Inline Metadata */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5 font-mono text-slate-700 dark:text-zinc-300">
                <Box className="size-3.5 text-slate-400 dark:text-zinc-500" />
                Unit:{" "}
                <strong className="font-semibold text-slate-950 dark:text-zinc-100">
                  {containerNumber}
                </strong>
              </span>

              {primaryContainer?.seal_number && (
                <>
                  <span className="text-slate-300 dark:text-zinc-700">·</span>
                  <span className="font-mono">
                    Seal:{" "}
                    <strong className="font-medium text-slate-800 dark:text-zinc-200">
                      {primaryContainer.seal_number}
                    </strong>
                  </span>
                </>
              )}

              <span className="text-slate-300 dark:text-zinc-700">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    providerConfig.hasCredentials ? "bg-emerald-500" : "bg-amber-400",
                  )}
                />
                <span>
                  {providerConfig.hasCredentials
                    ? `${providerConfig.providerName} Live`
                    : "Database Milestones Connected"}
                </span>
              </span>
            </div>

            {/* Minimal Tab Navigation */}
            <div className="mt-6 flex items-center gap-7 border-b border-slate-200/80 dark:border-white/10 text-[13px] font-medium">
              <button
                type="button"
                onClick={() => setActiveTab("info")}
                className={cn(
                  "pb-3 relative transition-colors cursor-pointer",
                  activeTab === "info"
                    ? "text-slate-950 dark:text-white font-semibold"
                    : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
                )}
              >
                Information
                {activeTab === "info" && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-slate-950 dark:bg-white" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("documents")}
                className={cn(
                  "pb-3 relative transition-colors cursor-pointer tabular-nums",
                  activeTab === "documents"
                    ? "text-slate-950 dark:text-white font-semibold"
                    : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200",
                )}
              >
                Transport documents ({movementDocuments.length})
                {activeTab === "documents" && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-slate-950 dark:bg-white" />
                )}
              </button>
            </div>
          </div>

          {/* TAB 1: INFORMATION VIEW */}
          {activeTab === "info" && (
            <div className="p-5 sm:p-8 pt-6 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* TRANSPORTATION CARD */}
                <div className="lg:col-span-8 bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                      Transportation
                    </h2>
                  </div>

                  {/* Route Sub-bar */}
                  <button
                    type="button"
                    onClick={() => setIsTransportCollapsed((prev) => !prev)}
                    className="w-full flex items-center justify-between p-3 px-4 rounded-xl bg-slate-50/70 dark:bg-[#151820] border border-slate-200/80 dark:border-white/10 cursor-pointer hover:bg-slate-100/60 dark:hover:bg-white/[0.05] transition-colors text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="grid size-7 place-items-center rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111318] text-slate-700 dark:text-zinc-200 shrink-0">
                        <Ship className="size-3.5" />
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {originCity}, {originCountry} → {destCity}, {destCountry}
                      </span>
                    </div>
                    {isTransportCollapsed ? (
                      <ChevronDown className="size-4 text-slate-400 dark:text-zinc-500 shrink-0" />
                    ) : (
                      <ChevronUp className="size-4 text-slate-400 dark:text-zinc-500 shrink-0" />
                    )}
                  </button>

                  {!isTransportCollapsed && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-8 text-[13px]">
                      {[
                        { label: "Container number", value: containerNumber, mono: true },
                        { label: "Master BL", value: masterBL, mono: true },
                        { label: "Booking number", value: bookingNumber, mono: true },
                        { label: "Container type", value: containerType },
                        { label: "Carrier", value: carrier },
                        { label: "Current vessel", value: currentVessel },
                        { label: "Incoterms", value: incoterms },
                        { label: "Shipping mode", value: shippingMode },
                        { label: "House BL", value: houseBL, mono: true },
                        { label: "Forwarder", value: forwarderName },
                        { label: "Forwarder reference", value: forwarderRef, mono: true },
                        { label: "Gross weight", value: grossWeight, mono: true },
                        { label: "Volume", value: `${volume} m³`, mono: true },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex justify-between items-baseline gap-3 py-2 border-b border-slate-100 dark:border-white/[0.06]"
                        >
                          <span className="text-slate-400 dark:text-zinc-500">{row.label}</span>
                          <span
                            className={cn(
                              "font-medium text-slate-950 dark:text-zinc-100 text-right tabular-nums",
                              row.mono && "font-mono",
                            )}
                          >
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* PRODUCT DETAILS CARD */}
                <div className="lg:col-span-4 bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
                  <button
                    type="button"
                    onClick={() => setIsProductCollapsed((prev) => !prev)}
                    className="w-full flex items-center justify-between cursor-pointer text-left"
                  >
                    <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                      Product
                    </h3>
                    {isProductCollapsed ? (
                      <ChevronDown className="size-4 text-slate-400 dark:text-zinc-500" />
                    ) : (
                      <ChevronUp className="size-4 text-slate-400 dark:text-zinc-500" />
                    )}
                  </button>

                  {!isProductCollapsed && (
                    <div className="divide-y divide-slate-100 dark:divide-white/[0.06] text-[13px]">
                      <div className="pb-3.5 space-y-0.5">
                        <span className="text-slate-400 dark:text-zinc-500 text-xs block">
                          Gross Weight (kg)
                        </span>
                        <span className="text-slate-950 dark:text-zinc-100 font-semibold text-base block font-mono tabular-nums">
                          {grossWeightNum.toLocaleString()}
                        </span>
                      </div>

                      <div className="py-3.5 flex items-center justify-between">
                        <span className="text-slate-400 dark:text-zinc-500 text-xs">
                          Volume (m³)
                        </span>
                        <span className="text-slate-950 dark:text-zinc-100 font-medium font-mono tabular-nums">
                          {volume}
                        </span>
                      </div>

                      <div className="py-3.5 flex items-center justify-between">
                        <span className="text-slate-400 dark:text-zinc-500 text-xs">
                          Package number
                        </span>
                        <span className="text-slate-950 dark:text-zinc-100 font-medium font-mono tabular-nums">
                          {packageNumber}
                        </span>
                      </div>

                      <div className="pt-3.5 space-y-1">
                        <span className="text-slate-400 dark:text-zinc-500 text-xs block">
                          Product description
                        </span>
                        <p className="text-slate-800 dark:text-zinc-200 font-medium text-xs leading-relaxed uppercase">
                          {productDescription}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TRANSPORT DOCUMENTS VIEW */}
          {activeTab === "documents" && (
            <div className="p-5 sm:p-8 pt-6 space-y-4">
              <div className="bg-white dark:bg-[#111318] rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.08] pb-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-950 dark:text-zinc-100">
                      Shipping &amp; Customs Documents
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      Bills of lading, declarations, and VGM certificates for #{movementRef}.
                    </p>
                  </div>
                  {isLoadingDocuments && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-zinc-400">
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Checking documents...</span>
                    </div>
                  )}
                </div>

                {movementDocuments.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {movementDocuments.map((doc) => {
                      const ext = (doc.extension || "pdf").toUpperCase();
                      const typeTag =
                        doc.metadata?.typeTag ||
                        doc.metadata?.displayDocumentType ||
                        doc.metadata?.documentType ||
                        ext;
                      const statusText =
                        doc.metadata?.status || doc.metadata?.uploadStatus || "Verified";
                      const dateText = doc.metadata?.receivedDate || doc.lastModified || "Recent";
                      const sizeText = doc.fileSize || doc.metadata?.fileSize || "—";
                      const forwarderText =
                        doc.metadata?.forwarder || doc.metadata?.forwarderName || "Forwarder";

                      return (
                        <div
                          key={doc.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="grid size-10 place-items-center rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#151820] text-slate-700 dark:text-zinc-200 shrink-0 font-semibold text-[11px] uppercase">
                              {typeTag.slice(0, 3)}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-[13.5px] font-semibold text-slate-950 dark:text-zinc-100 truncate">
                                {doc.name}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono tabular-nums truncate">
                                {sizeText} · {dateText} · {forwarderText} ·{" "}
                                <span className="text-emerald-600 dark:text-emerald-400 font-sans font-medium">
                                  {statusText}
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleViewDoc(doc)}
                              className="inline-flex h-8.5 items-center gap-1.5 px-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                              title="Open document in new tab"
                            >
                              <Eye className="size-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadDoc(doc)}
                              className="inline-flex h-8.5 items-center gap-1.5 px-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#151820] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                              title="Download document"
                            >
                              <Download className="size-3.5" />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-2.5">
                    <div className="size-11 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#151820] flex items-center justify-center text-slate-400 dark:text-zinc-500">
                      <FileText className="size-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-200">
                        No documents attached yet
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mt-1">
                        Bills of lading, cut-off notices, and clearance invoices for movement #
                        {movementRef} will appear here automatically.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Operational Alerts & Subscription Modal */}
      <TrackingAlertsModal
        open={showAlertsModal}
        onOpenChange={setShowAlertsModal}
        movementRef={movementRef}
        booking={booking as FullBookingRecord | null}
        initialTab={alertsModalTab}
        onSubscribedChange={(subbed) => setIsSubscribed(subbed)}
      />
    </div>
  );
}
