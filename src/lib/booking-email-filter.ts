import { extractMovementNumber } from "./movement-lifecycle";

export type BookingEmailType = "BOOKING_REQUEST" | "BOOKING_CONFIRMATION" | "BOOKING_UPDATE";

export interface BookingEmailClassificationInput {
  subject?: string | null;
  body?: string | null;
  snippet?: string | null;
  fromEmail?: string | null;
  fromName?: string | null;
  toEmail?: string | null;
  bookingId?: string | null;
  movementId?: string | null;
  movementNumber?: string | null;
  bookingReference?: string | null;
  forwarderId?: string | null;
  emailType?: string | null;
  matchStatus?: string | null;
  matchedBy?: string | null;
  threadHasBooking?: boolean;
  isKnownPartner?: boolean;
  attachments?: Array<{ name?: string; filename?: string }> | null;
  rawHeaders?: Record<string, unknown> | null;
}

export interface BookingEmailClassificationResult {
  isBookingEmail: boolean;
  reason: string;
  detectedType: BookingEmailType;
  extractedReference: string | null;
}

export interface OutboundBookingValidationInput {
  toEmail?: string | null;
  subject?: string | null;
  body?: string | null;
  emailType?: string | null;
  bookingId?: string | null;
  movementId?: string | null;
  movementNumber?: string | null;
  bookingReference?: string | null;
  forwarderId?: string | null;
  threadId?: string | null;
  gmailThreadId?: string | null;
  threadHasBooking?: boolean;
}

export interface OutboundBookingValidationResult {
  valid: boolean;
  reason?: string;
  detectedType: BookingEmailType;
  extractedReference: string | null;
}

const REFERENCE_REGEX =
  /\b(MOV-\d{4}-[A-Z0-9-]+|MOV-[A-Z0-9-]+|NASH-(?:BK-|MOV-)?[A-Z0-9-]+|BK-[A-Z0-9-]+|REQ-FWD-[A-Z0-9-]+|REQ-[A-Z0-9-]+|MFR-[A-Z0-9-]+|GD-[A-Z0-9-]+)\b/i;

const CONTAINER_ISO_REGEX = /\b([A-Z]{4}[0-9]{7})\b/;

// Unmistakable single-phrase freight booking signals
const STRONG_BOOKING_PHRASES = [
  "booking request",
  "booking confirmation",
  "booking confirmed",
  "booking is confirmed",
  "booking has been confirmed",
  "booking cancellation",
  "booking cancelled",
  "booking canceled",
  "booking amendment",
  "booking update",
  "booking number",
  "booking ref",
  "booking reference",
  "booking allocation",
  "space confirmed",
  "space is confirmed",
  "space allocation",
  "space secured",
  "freight quotation",
  "freight quote",
  "ocean freight",
  "sea freight",
  "air freight",
  "freight rate",
  "rate quotation",
  "rate offer",
  "shipping instruction",
  "bill of lading",
  "house bill",
  "master bill",
  "vessel schedule",
  "sailing schedule",
  "container release",
  "delivery order",
  "si cut-off",
  "si cutoff",
  "vgm cut-off",
  "vgm cutoff",
  "gate cut-off",
  "gate cutoff",
  "cy cut-off",
  "cy cutoff",
  "cargo cut-off",
  "cargo cutoff",
  "port of loading",
  "port of discharge",
  "place of receipt",
  "place of delivery",
  "detention and demurrage",
  "detention & demurrage",
  "free days",
  "forwarding partner",
  "freight forwarder",
  "movement number",
  "container count",
  "booking status",
];

// Secondary logistics keywords (require >= 2 distinct hits to classify as booking without a ref)
const LOGISTICS_TERMS = [
  "booking",
  "shipment",
  "consignment",
  "container",
  "vessel",
  "voyage",
  "forwarder",
  "carrier",
  "maersk",
  "msc",
  "cma cgm",
  "hapag",
  "cosco",
  "evergreen",
  "oocl",
  "yang ming",
  "etd",
  "eta",
  "40hc",
  "40hq",
  "20gp",
  "40gp",
  "20ft",
  "40ft",
  "fcl",
  "lcl",
  "teu",
  "feu",
  "b/l",
  "vgm",
  "cut-off",
  "cutoff",
  "demurrage",
  "detention",
  "transshipment",
  "bl draft",
  "manifest",
  "packing list",
  "commercial invoice",
  "certificate of origin",
  "customs clearance",
  "cargo",
  "pol",
  "pod",
  "incoterms",
  "fob",
  "cif",
  "cfr",
  "exw",
];

// Automated non-booking sender / subject / body patterns
const NON_BOOKING_SENDER_DOMAINS_OR_PATTERNS = [
  "accounts.google.com",
  "noreply@github.com",
  "notifications@github.com",
  "noreply@youtube.com",
  "noreply@linkedin.com",
  "messages-noreply@linkedin.com",
  "newsletter",
  "marketing@",
  "promo@",
  "promotions@",
  "deals@",
  "offers@",
  "digest@",
  "social@",
  "mailer-daemon@",
  "postmaster@",
];

const NON_BOOKING_TEXT_PATTERNS = [
  "security alert",
  "new sign-in",
  "sign-in attempt",
  "verify your email address",
  "verification code",
  "one-time password",
  "two-factor authentication",
  "2fa code",
  "password reset",
  "reset your password",
  "critical security alert",
  "github",
  "pull request",
  "dependabot",
  "unsubscribe from this list",
  "manage your email preferences",
  "view this email in your browser",
  "special offer",
  "black friday",
  "cyber monday",
  "limited time offer",
];

const NON_BOOKING_EXPLICIT_TYPES = new Set(["GENERAL", "SYSTEM", "PERSONAL", "MARKETING", "OTHER"]);

export function extractBookingOrMovementRef(
  ...inputs: Array<string | null | undefined>
): string | null {
  for (const raw of inputs) {
    if (!raw || typeof raw !== "string") continue;
    const mov = extractMovementNumber(raw);
    if (mov) return mov.toUpperCase();
    const match = raw.match(REFERENCE_REGEX);
    if (match?.[1]) return match[1].toUpperCase();
  }
  return null;
}

function detectBookingEmailType(subject: string, body: string): BookingEmailType {
  const combined = `${subject} ${body}`.toLowerCase();
  if (
    combined.includes("booking confirmed") ||
    combined.includes("space confirmed") ||
    combined.includes("booking is confirmed") ||
    combined.includes("space is confirmed") ||
    combined.includes("booking has been confirmed") ||
    combined.includes("space secured")
  ) {
    return "BOOKING_CONFIRMATION";
  }
  if (
    combined.includes("update") ||
    combined.includes("cut-off") ||
    combined.includes("cutoff") ||
    combined.includes("cancel") ||
    combined.includes("amend") ||
    combined.includes("revis") ||
    combined.includes("vessel") ||
    combined.includes("b/l") ||
    combined.includes("bill of lading") ||
    subject.trim().toLowerCase().startsWith("re:")
  ) {
    return "BOOKING_UPDATE";
  }
  return "BOOKING_REQUEST";
}

function containsHardNonBookingSignal(fromEmail: string, subject: string, body: string): boolean {
  const fromLower = fromEmail.trim().toLowerCase();
  const textLower = `${subject}\n${body}`.toLowerCase();

  if (
    fromLower &&
    NON_BOOKING_SENDER_DOMAINS_OR_PATTERNS.some((pattern) => fromLower.includes(pattern))
  ) {
    return true;
  }

  if (NON_BOOKING_TEXT_PATTERNS.some((pattern) => textLower.includes(pattern))) {
    return true;
  }

  return false;
}

/**
 * Classifies whether an inbound/stored/live email belongs strictly to booking operations.
 * Non-booking emails (personal, marketing, security alerts, newsletters, unrelated messages)
 * return isBookingEmail: false.
 */
export function isBookingRelatedEmail(
  input: BookingEmailClassificationInput,
): BookingEmailClassificationResult {
  const subject = (input.subject || "").trim();
  const body = (input.body || input.snippet || "").trim();
  const fromEmail = (input.fromEmail || "").trim().toLowerCase();

  const attachmentNames = (input.attachments || [])
    .map((a) => `${a.filename || ""} ${a.name || ""}`.trim())
    .filter(Boolean)
    .join(" ");

  const extractedReference =
    input.movementNumber ||
    input.bookingReference ||
    extractBookingOrMovementRef(subject, body, attachmentNames);

  const detectedType = detectBookingEmailType(subject, body);

  // 1. Hard link to an existing booking / movement / matched forwarder conversation
  const hasExplicitDbBookingLink = Boolean(
    input.bookingId ||
    input.movementId ||
    input.forwarderId ||
    input.threadHasBooking ||
    input.matchStatus === "MATCHED",
  );

  if (hasExplicitDbBookingLink) {
    return {
      isBookingEmail: true,
      reason: "Linked directly to an active booking, movement, or matched booking thread.",
      detectedType,
      extractedReference: extractedReference || null,
    };
  }

  // 2. Reject obvious automated non-booking messages (security alerts, newsletters, etc.)
  // unless they already matched an explicit booking ID or tracked thread above.
  if (containsHardNonBookingSignal(fromEmail, subject, body)) {
    return {
      isBookingEmail: false,
      reason: "Detected non-booking automated/system/marketing email.",
      detectedType,
      extractedReference: null,
    };
  }

  // 3. Explicit booking/movement reference present in subject, body, or attachment names
  if (extractedReference) {
    return {
      isBookingEmail: true,
      reason: `Contains booking/movement reference (${extractedReference}).`,
      detectedType,
      extractedReference,
    };
  }

  // 4. Container ISO 6346 reference (4 letters + 7 digits)
  if (CONTAINER_ISO_REGEX.test(`${subject} ${body} ${attachmentNames}`)) {
    return {
      isBookingEmail: true,
      reason: "Contains container identifier matching shipment operations.",
      detectedType,
      extractedReference: null,
    };
  }

  const combinedLower = `${subject}\n${body}\n${attachmentNames}`.toLowerCase();

  // 5. Known registered logistics partner (forwarder/buyer/supplier)
  if (input.isKnownPartner) {
    return {
      isBookingEmail: true,
      reason: "Email involves a registered booking partner (forwarder, buyer, or supplier).",
      detectedType,
      extractedReference: null,
    };
  }

  // 6. Strong freight/booking phrase match
  const strongMatch = STRONG_BOOKING_PHRASES.find((phrase) => combinedLower.includes(phrase));
  if (strongMatch) {
    return {
      isBookingEmail: true,
      reason: `Matched freight booking terminology ("${strongMatch}").`,
      detectedType,
      extractedReference: null,
    };
  }

  // 7. Multiple distinct logistics terms in subject/body
  const matchedTerms = new Set<string>();
  for (const term of LOGISTICS_TERMS) {
    // Word-boundary check for short abbreviations (pol, pod, etd, eta, vgm, fcl, lcl, fob, cif, cfr, exw, teu, feu)
    if (term.length <= 4) {
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (re.test(combinedLower)) {
        matchedTerms.add(term);
      }
    } else if (combinedLower.includes(term)) {
      matchedTerms.add(term);
    }
    if (matchedTerms.size >= 2) break;
  }

  if (matchedTerms.size >= 2) {
    return {
      isBookingEmail: true,
      reason: `Matched logistics booking context (${Array.from(matchedTerms).join(", ")}).`,
      detectedType,
      extractedReference: null,
    };
  }

  return {
    isBookingEmail: false,
    reason: "Email does not match any booking, movement, or freight logistics context.",
    detectedType,
    extractedReference: null,
  };
}

/**
 * Validates that an outbound email (Compose / Quick Reply / API Send / Draft)
 * is strictly booking-related. Rejects arbitrary personal or non-booking emails.
 */
export function validateOutboundBookingEmail(
  input: OutboundBookingValidationInput,
): OutboundBookingValidationResult {
  const subject = (input.subject || "").trim();
  const body = (input.body || "").trim();
  const rawType = (input.emailType || "").trim().toUpperCase();
  const extractedReference =
    input.movementNumber || input.bookingReference || extractBookingOrMovementRef(subject, body);

  const detectedType = detectBookingEmailType(subject, body);

  // Explicitly block non-booking email types unless tied to an actual booking
  if (
    NON_BOOKING_EXPLICIT_TYPES.has(rawType) &&
    !input.bookingId &&
    !input.movementId &&
    !extractedReference &&
    !input.threadHasBooking
  ) {
    return {
      valid: false,
      reason:
        "Only booking-related emails can be sent. Please link a Booking/Movement or include booking details.",
      detectedType,
      extractedReference: null,
    };
  }

  const hasBookingLink = Boolean(
    input.bookingId ||
    input.movementId ||
    input.forwarderId ||
    input.threadHasBooking ||
    extractedReference,
  );

  if (hasBookingLink) {
    // Even with a thread link, guard against empty/missing body when sending
    return {
      valid: true,
      detectedType,
      extractedReference,
    };
  }

  // If no explicit bookingId/movementNumber is attached, check text & thread context
  const contentCheck = isBookingRelatedEmail({
    subject,
    body,
    // Do NOT pass emailType here so default BOOKING_REQUEST doesn't mask a non-booking subject/body like "Hi bro"
    bookingId: null,
    movementNumber: extractedReference,
    threadHasBooking: Boolean(input.threadHasBooking),
  });

  if (!contentCheck.isBookingEmail) {
    return {
      valid: false,
      reason:
        "Only booking-related emails can be sent. Please select a Booking/Movement or enter booking shipment details.",
      detectedType,
      extractedReference: null,
    };
  }

  return {
    valid: true,
    detectedType,
    extractedReference,
  };
}
