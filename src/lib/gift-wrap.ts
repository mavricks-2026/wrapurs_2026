export type GiftWrapOption = {
  id: string;
  name: string;
  colorHex: string;
  imageUrl?: string;
};

export type GiftWrapSettings = {
  priceInr: number;
  options: GiftWrapOption[];
};

export const DEFAULT_GIFT_WRAP_OPTIONS: GiftWrapOption[] = [
  { id: "wrap-rose-gold", name: "Royal Rose & Gold", colorHex: "#D95D7A" },
  { id: "wrap-lavender", name: "Lavender Satin", colorHex: "#B96CB4" },
  { id: "wrap-midnight", name: "Midnight Black & Gold", colorHex: "#1F1F24" },
  { id: "wrap-kraft", name: "Kraft Botanical", colorHex: "#C8A27A" },
  { id: "wrap-crimson", name: "Crimson Velvet", colorHex: "#9E0B0F" },
];

export const DEFAULT_GIFT_WRAP_SETTINGS: GiftWrapSettings = {
  priceInr: 30,
  options: DEFAULT_GIFT_WRAP_OPTIONS,
};

export function clampGiftWrapPrice(raw: unknown, fallback = DEFAULT_GIFT_WRAP_SETTINGS.priceInr): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(999, Math.max(0, Math.round(num)));
}

export function normalizeGiftWrapOptions(raw: unknown): GiftWrapOption[] {
  if (!Array.isArray(raw)) return DEFAULT_GIFT_WRAP_OPTIONS;
  const seen = new Set<string>();
  const out: GiftWrapOption[] = [];
  for (let i = 0; i < raw.length && out.length < 20; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") continue;
    const o = entry as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name.trim().slice(0, 60) : "";
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const id =
      typeof o.id === "string" && o.id.trim()
        ? o.id.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40)
        : `wrap-${i + 1}`;
    const rawHex = typeof o.colorHex === "string" ? o.colorHex.trim() : "";
    const colorHex = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/.test(rawHex) ? rawHex : "#B96CB4";
    const rawImage = typeof o.imageUrl === "string" ? o.imageUrl.trim().slice(0, 500) : "";
    const imageUrl =
      rawImage && (rawImage.startsWith("/") || /^https?:\/\//i.test(rawImage))
        ? rawImage
        : undefined;

    out.push({
      id: id || `wrap-${i + 1}`,
      name,
      colorHex,
      ...(imageUrl ? { imageUrl } : {}),
    });
  }
  return out;
}

export function normalizeGiftWrapSettings(raw?: Partial<GiftWrapSettings> | null): GiftWrapSettings {
  return {
    priceInr: clampGiftWrapPrice(raw?.priceInr, DEFAULT_GIFT_WRAP_SETTINGS.priceInr),
    options:
      raw && raw.options !== undefined
        ? normalizeGiftWrapOptions(raw.options)
        : DEFAULT_GIFT_WRAP_OPTIONS,
  };
}
