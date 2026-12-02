export type DeliverySettings = {
  leadDays: number;
  shippingNote: string;
  blockedPincodes: string[];
};

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  leadDays: 5,
  shippingNote: "Express insured shipping",
  blockedPincodes: [],
};

const INDIAN_PINCODE_REGEX = /^[1-9]\d{5}$/;

const POSTAL_REGION_BY_FIRST_DIGIT: Record<string, string> = {
  "1": "North India",
  "2": "North India",
  "3": "West India",
  "4": "West & Central India",
  "5": "South India",
  "6": "South India",
  "7": "East & North-East India",
  "8": "East India",
  "9": "Army Postal Service",
};

/** Clamps configured delivery lead days to a safe integer between 1 and 30. */
export function clampLeadDays(raw: unknown, fallback = DEFAULT_DELIVERY_SETTINGS.leadDays): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(30, Math.max(1, Math.round(num)));
}

/** Parses and normalizes blocked pincode / 3-to-6 digit prefix entries. */
export function normalizeBlockedPincodes(raw: unknown): string[] {
  const tokens: string[] = Array.isArray(raw)
    ? raw.map((item) => (typeof item === "string" ? item : String(item ?? "")))
    : typeof raw === "string"
      ? raw.split(/[\s,;]+/)
      : [];

  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const token of tokens) {
    const digits = token.replace(/\D/g, "").slice(0, 6);
    if (digits.length >= 3 && digits.length <= 6 && !seen.has(digits)) {
      seen.add(digits);
      cleaned.push(digits);
    }
    if (cleaned.length >= 200) break;
  }
  return cleaned;
}

export function normalizeDeliverySettings(raw?: Partial<DeliverySettings> | null): DeliverySettings {
  const note =
    typeof raw?.shippingNote === "string" && raw.shippingNote.trim()
      ? raw.shippingNote.trim().slice(0, 120)
      : DEFAULT_DELIVERY_SETTINGS.shippingNote;

  return {
    leadDays: clampLeadDays(raw?.leadDays, DEFAULT_DELIVERY_SETTINGS.leadDays),
    shippingNote: note,
    blockedPincodes: normalizeBlockedPincodes(raw?.blockedPincodes),
  };
}

/** Formats "today + leadDays" as e.g. "Wednesday, 15 Oct". */
export function formatEstimatedDeliveryDate(leadDays = DEFAULT_DELIVERY_SETTINGS.leadDays): string {
  const days = clampLeadDays(leadDays);
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(d);
}

export type PincodeCheckResult =
  | {
      status: "available";
      pincode: string;
      region: string;
      estimatedDate: string;
      shippingNote: string;
    }
  | {
      status: "invalid" | "unavailable";
      pincode: string;
      message: string;
    };

/** Validates a 6-digit Indian pincode and checks delivery serviceability against Admin Settings. */
export function checkPincodeDelivery(
  rawPincode: string,
  settings: DeliverySettings = DEFAULT_DELIVERY_SETTINGS,
): PincodeCheckResult {
  const pincode = rawPincode.replace(/\D/g, "");

  if (!pincode) {
    return {
      status: "invalid",
      pincode,
      message: "Please enter your 6-digit pincode to check delivery.",
    };
  }

  if (!INDIAN_PINCODE_REGEX.test(pincode)) {
    return {
      status: "invalid",
      pincode,
      message: "Please enter a valid 6-digit Indian pincode (e.g. 560001).",
    };
  }

  const normalized = normalizeDeliverySettings(settings);
  const isBlocked = normalized.blockedPincodes.some((rule) =>
    rule.length === 6 ? rule === pincode : pincode.startsWith(rule),
  );

  if (isBlocked) {
    return {
      status: "unavailable",
      pincode,
      message: `Delivery is currently unavailable for pincode ${pincode}. Please try another pincode or contact support.`,
    };
  }

  const region = POSTAL_REGION_BY_FIRST_DIGIT[pincode[0]] ?? "India";

  return {
    status: "available",
    pincode,
    region,
    estimatedDate: formatEstimatedDeliveryDate(normalized.leadDays),
    shippingNote: normalized.shippingNote,
  };
}
