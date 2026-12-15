import { memo, useState, useEffect, useCallback, useRef } from "react";
import { Check, Download, Copy, FileText } from "lucide-react";
import { CountryFlagSvg } from "@/components/nashmia/common/CountryFlagSvg";
import { getPortCountryMeta } from "@/lib/port-flags";
import { showPillToast } from "@/lib/pill-toast";
import { BookingDocumentsModal } from "@/components/nashmia/requests/BookingDocumentsModal";
import { cn } from "@/lib/utils";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import type {
  BookingRequestRecord,
  ForwarderQuoteRequestRecord,
  BookingConfirmationPayload,
} from "@/types/requests";

interface BookingConfirmationReceiptCardProps {
  request: BookingRequestRecord;
  forwarderRequests?: ForwarderQuoteRequestRecord[];
  onSelectRequest: (req: BookingRequestRecord) => void;
  onConfirmBooking?: (req: BookingRequestRecord) => void;
  onViewDocuments?: (req: BookingRequestRecord) => void;
  className?: string;
}

export const BookingConfirmationReceiptCard = memo(function BookingConfirmationReceiptCard({
  request,
  onSelectRequest,
  onViewDocuments,
  className,
}: BookingConfirmationReceiptCardProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const receiptPrintRef = useRef<HTMLDivElement>(null);

  // Direct Supabase Live Record state to ensure immediate update & persistent freshness after refresh
  const [dbBooking, setDbBooking] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchBookingFromSupabase() {
      if (!isSupabaseConfigured) return;
      const targetId = request.id;
      const targetMov = request.movementNumber || request.bookingReference || request.reference;
      if (!targetId && !targetMov) return;

      try {
        let query = supabase
          .from("bookings")
          .select("*, forwarder:forwarders(*), buyer:buyers(*), supplier:suppliers(*)");

        if (targetId) {
          query = query.eq("id", targetId);
        } else if (targetMov) {
          query = query.or(`movement_number.eq.${targetMov},booking_reference.eq.${targetMov}`);
        }

        const { data, error } = await query.maybeSingle();
        if (!error && data && isMounted) {
          setDbBooking(data as Record<string, unknown>);
        }
      } catch (err) {
        console.warn(
          "[BookingConfirmationReceiptCard] Error fetching live booking from Supabase:",
          err,
        );
      }
    }

    fetchBookingFromSupabase();

    // Listen for real-time confirmation events dispatched by ConfirmBookingModal
    const handleMovementConfirmed = (e: Event) => {
      const evt = e as CustomEvent<{
        bookingId?: string;
        movementNumber?: string;
        updatedBooking?: Record<string, unknown>;
      }>;
      const detail = evt.detail;
      if (!detail) return;

      const isMatch =
        (detail.bookingId && detail.bookingId === request.id) ||
        (detail.movementNumber &&
          (detail.movementNumber === request.movementNumber ||
            detail.movementNumber === request.bookingReference ||
            detail.movementNumber === request.reference));

      if (isMatch) {
        if (detail.updatedBooking) {
          setDbBooking(detail.updatedBooking);
        } else {
          void fetchBookingFromSupabase();
        }
      }
    };

    window.addEventListener("nashmia_movement_confirmed", handleMovementConfirmed);

    return () => {
      isMounted = false;
      window.removeEventListener("nashmia_movement_confirmed", handleMovementConfirmed);
    };
  }, [request.id, request.movementNumber, request.bookingReference, request.reference]);

  // Merge Supabase database live record with props (DB record takes precedence for latest confirmed state)
  const confDetails = ((dbBooking?.confirmation_details as BookingConfirmationPayload) ||
    request.confirmationDetails ||
    {}) as Record<string, unknown>;

  const movementNumber =
    (confDetails.movement_number as string) ||
    (dbBooking?.movement_number as string) ||
    request.movementNumber ||
    request.bookingReference ||
    request.reference ||
    "";

  const bookingRef =
    (dbBooking?.booking_reference as string) ||
    request.bookingReference ||
    request.reference ||
    movementNumber;

  // Formatted Confirmation Date & Time (calculated strictly from real timestamps, no dummy dates)
  const rawConfirmedAt =
    (confDetails.confirmed_at as string) ||
    (dbBooking?.confirmed_at as string) ||
    request.confirmedAt ||
    (dbBooking?.updated_at as string) ||
    request.updatedAt ||
    (dbBooking?.created_at as string) ||
    request.createdAt;

  const { formattedConfirmedDate, formattedConfirmedTime } = (() => {
    if (!rawConfirmedAt) return { formattedConfirmedDate: "", formattedConfirmedTime: "" };
    try {
      const d = new Date(rawConfirmedAt);
      if (isNaN(d.getTime())) return { formattedConfirmedDate: "", formattedConfirmedTime: "" };
      return {
        formattedConfirmedDate: d.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        formattedConfirmedTime: d.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      };
    } catch {
      return { formattedConfirmedDate: "", formattedConfirmedTime: "" };
    }
  })();

  // 1. Forwarder
  const forwarderName =
    (confDetails.confirmed_forwarder_name as string) ||
    (dbBooking?.forwarder as { name?: string; company_name?: string })?.name ||
    (dbBooking?.forwarder as { company_name?: string })?.company_name ||
    (dbBooking?.forwarder_name as string) ||
    request.forwarderName ||
    "";

  // 2. Rate & Currency
  const finalAgreedRate: number | null = (() => {
    const candidate =
      (confDetails.agreed_rate as number) ??
      (confDetails.finalRate as number) ??
      (dbBooking?.rate_amount as number) ??
      request.finalAgreedRate ??
      request.rateAmount ??
      request.ratePerContainer;
    return typeof candidate === "number" && !isNaN(candidate) && candidate > 0 ? candidate : null;
  })();

  const currency =
    (confDetails.currency as string) ||
    (dbBooking?.currency as string) ||
    request.finalRateCurrency ||
    request.currency ||
    "USD";

  const containerCount: number | null = (() => {
    const c =
      (confDetails.container_count as number) ??
      (dbBooking?.container_count as number) ??
      request.containerCount;
    return typeof c === "number" && c > 0 ? c : null;
  })();

  const totalFreight: number | null = (() => {
    const tf = (confDetails.total_freight as number) ?? (dbBooking?.total_freight as number);
    if (typeof tf === "number" && tf > 0) return tf;
    if (finalAgreedRate && containerCount) return finalAgreedRate * containerCount;
    return finalAgreedRate || null;
  })();

  // 3. Shipping Line & Vessel
  const shippingLine =
    (confDetails.shipping_line as string) ||
    (confDetails.carrier as string) ||
    (dbBooking?.carrier as string) ||
    request.shippingLine ||
    request.assignedCarrier ||
    request.preferredCarrier ||
    "";

  const vesselName =
    (confDetails.vessel_name as string) ||
    (dbBooking?.vessel_name as string) ||
    request.vesselName ||
    "";

  const voyageNumber =
    (confDetails.voyage_number as string) ||
    (dbBooking?.voyage_number as string) ||
    request.voyageNumber ||
    "";

  // 4. ETD & ETA
  const etd =
    (confDetails.etd as string) ||
    (dbBooking?.etd as string) ||
    request.requestedEtd ||
    request.etd ||
    "";

  const eta =
    (confDetails.eta as string) ||
    (dbBooking?.eta as string) ||
    request.estimatedEta ||
    request.eta ||
    "";

  // 5. Pickup Date & Pickup Address
  const pickupDate =
    (confDetails.pickup_date as string) ||
    (confDetails.pickupDate as string) ||
    (dbBooking?.loading_date as string) ||
    request.pickupDate ||
    "";

  const pickupAddress =
    (confDetails.pickup_address as string) ||
    (confDetails.pickupAddress as string) ||
    request.pickupAddress ||
    (dbBooking?.supplier as { load_point?: string })?.load_point ||
    request.supplierLoadPoint ||
    "";

  // 6. Cargo Details
  const cargoDetails =
    (confDetails.special_instructions as string) ||
    (dbBooking?.special_instructions as string) ||
    request.specialInstructions ||
    (dbBooking?.product_description as string) ||
    request.cargo?.description ||
    "";

  // 7. Equipment specs
  const containerSize =
    (confDetails.container_size as string) ||
    (dbBooking?.container_size as string) ||
    request.containerSize ||
    "";

  const containerType =
    (confDetails.container_type as string) ||
    (dbBooking?.container_type as string) ||
    request.containerType ||
    "";

  // 8. Ports & Routing
  const polName =
    (confDetails.pol_name as string) ||
    (dbBooking?.pol_name as string) ||
    request.polName ||
    request.origin ||
    "";
  const polCode =
    (confDetails.pol_code as string) || (dbBooking?.pol_code as string) || request.polCode || "";

  const podName =
    (confDetails.pod_name as string) ||
    (dbBooking?.pod_name as string) ||
    request.podName ||
    request.destination ||
    "";
  const podCode =
    (confDetails.pod_code as string) || (dbBooking?.pod_code as string) || request.podCode || "";

  const polMeta = polCode ? getPortCountryMeta(polCode, polName) : null;
  const podMeta = podCode ? getPortCountryMeta(podCode, podName) : null;

  // 9. Buyer & Supplier
  const buyerName =
    (dbBooking?.buyer as { name?: string; company_name?: string })?.name ||
    (dbBooking?.buyer as { company_name?: string })?.company_name ||
    (dbBooking?.buyer_name as string) ||
    request.buyerName ||
    "";

  const supplierName =
    (dbBooking?.supplier as { name?: string; company_name?: string })?.name ||
    (dbBooking?.supplier as { company_name?: string })?.company_name ||
    (dbBooking?.supplier_name as string) ||
    request.supplierName ||
    "";

  const supplierCity =
    (dbBooking?.supplier as { city?: string })?.city || request.supplierCity || "";

  // Copy Reference
  const handleCopyReference = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!movementNumber) return;
      void navigator.clipboard.writeText(movementNumber);
      setIsCopied(true);
      showPillToast.success(`Copied: ${movementNumber}`, "Reference Copied");
      setTimeout(() => setIsCopied(false), 2000);
    },
    [movementNumber],
  );

  // Print / Download PDF Receipt (Builds dynamic HTML omitting any empty fields)
  const handlePrint = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();

      const printWindow = window.open("", "_blank", "width=800,height=880");
      if (!printWindow) {
        window.print();
        return;
      }

      // Generate dynamic tiles for filled fields only
      const tilesHtml: string[] = [];

      if (movementNumber) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Movement Number</div>
            <div class="tile-value">${movementNumber}</div>
          </div>
        `);
      }

      if (formattedConfirmedDate) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Confirmation Time</div>
            <div class="tile-value">${formattedConfirmedDate}${formattedConfirmedTime ? `, ${formattedConfirmedTime}` : ""}</div>
          </div>
        `);
      }

      if (forwarderName) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Selected Forwarder</div>
            <div class="tile-value">${forwarderName}</div>
          </div>
        `);
      }

      if (finalAgreedRate !== null) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Agreed Rate</div>
            <div class="tile-value">$${finalAgreedRate.toLocaleString()} ${currency} / container</div>
          </div>
        `);
      }

      if (shippingLine) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Shipping Line</div>
            <div class="tile-value">${shippingLine}</div>
          </div>
        `);
      }

      if (vesselName) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Vessel / Voyage</div>
            <div class="tile-value">${vesselName}${voyageNumber ? ` · ${voyageNumber}` : ""}</div>
          </div>
        `);
      }

      if (etd || eta) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Departure / Arrival (ETD / ETA)</div>
            <div class="tile-value">${etd ? etd : "TBD"} &rarr; ${eta ? eta : "TBD"}</div>
          </div>
        `);
      }

      if (pickupDate) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Cargo Pickup Date</div>
            <div class="tile-value">${pickupDate}</div>
          </div>
        `);
      }

      if (pickupAddress) {
        tilesHtml.push(`
          <div class="tile" style="grid-column: span 2;">
            <div class="tile-label">Pickup Address / Facility</div>
            <div class="tile-value">${pickupAddress}</div>
          </div>
        `);
      }

      if (cargoDetails) {
        tilesHtml.push(`
          <div class="tile" style="grid-column: span 2;">
            <div class="tile-label">Cargo Details & Instructions</div>
            <div class="tile-value">${cargoDetails}</div>
          </div>
        `);
      }

      if (polCode || polName || podCode || podName) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Routing Ports</div>
            <div class="tile-value">${polCode || polName} &rarr; ${podCode || podName}</div>
          </div>
        `);
      }

      if (containerCount || containerSize) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Equipment</div>
            <div class="tile-value">${containerCount ? `${containerCount}x ` : ""}${containerSize}${containerType ? ` (${containerType})` : ""}</div>
          </div>
        `);
      }

      if (buyerName) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Buyer</div>
            <div class="tile-value">${buyerName}</div>
          </div>
        `);
      }

      if (supplierName) {
        tilesHtml.push(`
          <div class="tile">
            <div class="tile-label">Supplier / Load Point</div>
            <div class="tile-value">${supplierName}${supplierCity ? ` (${supplierCity})` : ""}</div>
          </div>
        `);
      }

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Booking Confirmation Receipt - ${movementNumber || "Official"}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #020617; padding: 40px; margin: 0; background: #ffffff; }
            .receipt-card { max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 32px 28px; text-align: center; border: 1px solid #e2e8f0; }
            .top-icon { width: 42px; height: 42px; background: #020617; border-radius: 12px; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 20px; margin: 0 auto 14px; font-weight: 700; }
            .title { font-size: 19px; font-weight: 700; color: #020617; margin: 0; letter-spacing: -0.02em; }
            .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; margin-bottom: 18px; }
            .divider { border-top: 1px dashed #e2e8f0; margin-bottom: 18px; }
            .hero-label { font-size: 10.5px; color: #64748b; font-weight: 600; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.06em; }
            .hero-value { font-size: 24px; font-weight: 800; color: #020617; margin-bottom: 20px; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; text-align: left; margin-bottom: 20px; }
            .tile { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 9px 11px; }
            .tile-label { font-size: 10px; color: #64748b; font-weight: 600; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.04em; }
            .tile-value { font-size: 12px; font-weight: 600; color: #020617; word-break: break-word; font-variant-numeric: tabular-nums; }
            .footer-action { font-size: 11px; font-weight: 500; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 14px; }
          </style>
        </head>
        <body>
          <div class="receipt-card">
            <div class="top-icon">&#10003;</div>
            <h1 class="title">Booking Confirmed</h1>
            <p class="subtitle">Your booking has been successfully confirmed.</p>
            <div class="divider"></div>

            ${
              totalFreight
                ? `
              <div class="hero-label">Total Agreed Freight</div>
              <div class="hero-value">${currency} ${totalFreight.toLocaleString()}</div>
            `
                : finalAgreedRate
                  ? `
              <div class="hero-label">Agreed Rate</div>
              <div class="hero-value">${currency} ${finalAgreedRate.toLocaleString()}</div>
            `
                  : ""
            }

            <div class="grid">
              ${tilesHtml.join("")}
            </div>

            <div class="footer-action">
              Official Movement Receipt &bull; Nashmia Logistics &bull; Ref: ${bookingRef}
            </div>
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 400);
    },
    [
      movementNumber,
      formattedConfirmedDate,
      formattedConfirmedTime,
      forwarderName,
      finalAgreedRate,
      currency,
      shippingLine,
      vesselName,
      voyageNumber,
      etd,
      eta,
      pickupDate,
      pickupAddress,
      cargoDetails,
      polCode,
      polName,
      podCode,
      podName,
      containerCount,
      containerSize,
      containerType,
      buyerName,
      supplierName,
      supplierCity,
      totalFreight,
      bookingRef,
    ],
  );

  return (
    <>
      <div
        ref={receiptPrintRef}
        className={cn(
          "group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111318] p-5 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/20",
          className,
        )}
      >
        <div>
          {/* Minimal Header */}
          <div className="flex items-start justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-white/[0.06]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-400">
                <Check className="size-3.5 stroke-[2.5]" />
                <span>Booking Confirmed</span>
              </div>
              {movementNumber && (
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="font-mono text-[13.5px] font-semibold text-slate-950 dark:text-zinc-100 tabular-nums truncate">
                    {movementNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    className="text-slate-400 dark:text-zinc-500 hover:text-slate-950 dark:hover:text-zinc-100 cursor-pointer shrink-0 transition-colors"
                    title="Copy reference"
                  >
                    {isCopied ? (
                      <Check className="size-3 text-slate-950 dark:text-zinc-100" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {(totalFreight || finalAgreedRate) && (
              <div className="text-right shrink-0">
                <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">
                  {totalFreight ? "Total Freight" : "Agreed Rate"}
                </span>
                <div className="text-[17px] font-semibold tracking-tight text-slate-950 dark:text-zinc-100 tabular-nums">
                  {currency} {(totalFreight || finalAgreedRate)?.toLocaleString()}
                </div>
              </div>
            )}
          </div>

          {/* Flat Single-Elevation Details Grid */}
          <div className="py-3.5 space-y-2.5 text-left">
            {(polCode || podCode || polName || podName || etd || eta) && (
              <div className="flex items-center justify-between gap-2 text-[12px]">
                {(polCode || podCode || polName || podName) && (
                  <div className="flex items-center gap-1.5 font-medium text-slate-900 dark:text-zinc-100 truncate">
                    {polMeta?.countryCode && (
                      <CountryFlagSvg countryCode={polMeta.countryCode} size="xs" />
                    )}
                    <span>{polCode || polName}</span>
                    <span className="text-slate-400 dark:text-zinc-500">→</span>
                    {podMeta?.countryCode && (
                      <CountryFlagSvg countryCode={podMeta.countryCode} size="xs" />
                    )}
                    <span>{podCode || podName}</span>
                  </div>
                )}

                {(etd || eta) && (
                  <div className="text-[11.5px] text-slate-500 dark:text-zinc-400 tabular-nums truncate shrink-0">
                    {etd && eta ? `${etd} → ${eta}` : etd ? `ETD ${etd}` : `ETA ${eta}`}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06]">
              {forwarderName && (
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">
                    Forwarder
                  </span>
                  <div
                    className="font-medium text-[12px] text-slate-950 dark:text-zinc-100 truncate"
                    title={forwarderName}
                  >
                    {forwarderName}
                  </div>
                </div>
              )}

              {finalAgreedRate !== null && (
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">
                    Unit Rate
                  </span>
                  <div className="font-semibold text-[12px] text-slate-950 dark:text-zinc-100 tabular-nums truncate">
                    ${finalAgreedRate.toLocaleString()} {currency}
                  </div>
                </div>
              )}

              {(shippingLine || vesselName) && (
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">
                    Carrier / Vessel
                  </span>
                  <div
                    className="font-medium text-[12px] text-slate-800 dark:text-zinc-200 truncate"
                    title={vesselName || shippingLine}
                  >
                    {shippingLine || vesselName}
                    {shippingLine && vesselName ? ` · ${vesselName}` : ""}
                  </div>
                </div>
              )}

              {(containerCount || containerSize) && (
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">
                    Equipment
                  </span>
                  <div className="font-medium text-[12px] text-slate-900 dark:text-zinc-100 tabular-nums truncate">
                    {containerCount ? `${containerCount}x ` : ""}
                    {containerSize}
                  </div>
                </div>
              )}

              {buyerName && (
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">Buyer</span>
                  <div
                    className="font-medium text-[12px] text-slate-900 dark:text-zinc-100 truncate"
                    title={buyerName}
                  >
                    {buyerName}
                  </div>
                </div>
              )}

              {supplierName && (
                <div className="min-w-0">
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500 block">
                    Supplier
                  </span>
                  <div
                    className="font-medium text-[12px] text-slate-800 dark:text-zinc-200 truncate"
                    title={supplierName}
                  >
                    {supplierName}
                  </div>
                </div>
              )}
            </div>

            {formattedConfirmedDate && (
              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400 dark:text-zinc-500 tabular-nums">
                <span>Confirmed</span>
                <span>
                  {formattedConfirmedDate}
                  {formattedConfirmedTime ? `, ${formattedConfirmedTime}` : ""}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Receipt Footer Actions */}
        <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-slate-950 font-medium text-xs cursor-pointer transition-colors"
          >
            <Download className="size-3.5 stroke-[2]" />
            <span>PDF Receipt</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onViewDocuments) {
                onViewDocuments(request);
              } else {
                setIsDocsOpen(true);
              }
            }}
            className="flex h-8.5 items-center gap-1 rounded-lg border border-slate-200/90 dark:border-white/10 px-2.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/[0.05] cursor-pointer transition-colors"
            title="View movement documents"
          >
            <FileText className="size-3.5" />
            <span>Docs</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectRequest(request)}
            className="flex h-8.5 items-center rounded-lg px-2 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-950 dark:hover:text-white cursor-pointer transition-colors"
          >
            Details
          </button>
        </div>
      </div>

      {/* Verified Movement Documents Modal */}
      <BookingDocumentsModal
        isOpen={isDocsOpen}
        onClose={() => setIsDocsOpen(false)}
        request={request}
        onDownloadPdf={handlePrint}
      />
    </>
  );
});
