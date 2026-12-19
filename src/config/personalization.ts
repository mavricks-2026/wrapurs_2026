/**
 * personalization.ts — shared schema, presets, normalization helpers, and
 * sensible built-in defaults describing what customer inputs a product asks for
 * (Photos, Name/Text, Music/Song, Layout Notes).
 *
 * Pure TypeScript so both client components (Admin ProductForm, PDP
 * PersonalizeCard) and server services can share one source of truth.
 */

import { normalizeGiftWrapOptions, type GiftWrapOption } from "@/lib/gift-wrap";
import {
  FIELD_TYPE_CATALOG,
  normalizeCustomFields,
  type CustomizationField,
  type FieldInputType,
} from "@/config/custom-fields";

export * from "@/config/custom-fields";

export const GIFT_WRAP_PRICE_INR = 30;

export type PersonalizationPresetId =
  | "custom"
  | "name-only"
  | "single-photo"
  | "two-photos-two-names"
  | "album"
  | "photo-music"
  | "none";

export type CustomizationFieldType = FieldInputType;

export type ProductColorOption = {
  name: string;
  hex: string;
  inStock?: boolean;
};

export type ProductSizeOption = {
  label: string;
  priceDeltaInr?: number;
  inStock?: boolean;
};

export type ProductLightOption = {
  label: string;
  priceDeltaInr?: number;
  inStock?: boolean;
};

export type ProductLightConfig = {
  enabled: boolean;
  label?: string;
  options: ProductLightOption[];
};

export type OptionGroupDisplayStyle = "pills" | "swatch";

export type ProductOptionChoice = {
  id: string;
  label: string;
  colorHex?: string;
  imageUrl?: string;
  priceDeltaInr?: number;
  inStock?: boolean;
};

export type ProductOptionGroup = {
  id: string;
  name: string;
  style: OptionGroupDisplayStyle;
  required?: boolean;
  options: ProductOptionChoice[];
};

export type SelectedOptionEntry = {
  group: string;
  label: string;
  imageUrl?: string;
};

/** Parse JSON-encoded `personalization.selectedOptions` safely. */
export function parseSelectedOptions(raw: unknown): SelectedOptionEntry[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is { group: string; label: string; imageUrl?: string } =>
          Boolean(
            e &&
              typeof e === "object" &&
              typeof (e as { group?: unknown }).group === "string" &&
              typeof (e as { label?: unknown }).label === "string",
          ),
      )
      .map((e) => ({
        group: e.group.trim(),
        label: e.label.trim(),
        ...(typeof e.imageUrl === "string" && /^(\/|https:\/\/)/i.test(e.imageUrl)
          ? { imageUrl: e.imageUrl }
          : {}),
      }))
      .filter((e) => e.group && e.label)
      .slice(0, 15);
  } catch {
    return [];
  }
}

export const PREDEFINED_FRAME_SIZES: ProductSizeOption[] = [
  { label: "10 x 8 Inch", priceDeltaInr: 0, inStock: true },
  { label: "15 x 11 Inch (2 Partitions)", priceDeltaInr: 0, inStock: true },
  { label: "21 x 11 Inch (3 Partitions)", priceDeltaInr: 0, inStock: true },
  { label: "6 x 8 Inch", priceDeltaInr: 0, inStock: true },
  { label: "8 x 12 Inch", priceDeltaInr: 0, inStock: true },
  { label: "12 x 18 Inch", priceDeltaInr: 0, inStock: true },
  { label: "A4 Frame", priceDeltaInr: 0, inStock: true },
  { label: "A3 Frame", priceDeltaInr: 0, inStock: true },
];

export const DEFAULT_LIGHT_OPTIONS: ProductLightOption[] = [
  { label: "Yes", priceDeltaInr: 0, inStock: true },
  { label: "No", priceDeltaInr: 0, inStock: true },
];

export const PREDEFINED_LIGHT_CHOICES: ProductLightOption[] = [
  { label: "Yes", priceDeltaInr: 0, inStock: true },
  { label: "No", priceDeltaInr: 0, inStock: true },
  { label: "Warm White LED", priceDeltaInr: 0, inStock: true },
  { label: "Cool White LED", priceDeltaInr: 0, inStock: true },
  { label: "Multicolor RGB LED", priceDeltaInr: 0, inStock: true },
  { label: "No Light", priceDeltaInr: 0, inStock: true },
];

export const PREDEFINED_PRODUCT_COLORS: ProductColorOption[] = [
  { name: "Black", hex: "#111111", inStock: true },
  { name: "Crimson Red", hex: "#9E0B0F", inStock: true },
  { name: "Sky Blue", hex: "#82B1F9", inStock: true },
  { name: "Amber Orange", hex: "#F5820D", inStock: true },
  { name: "Silver Grey", hex: "#C8CDD4", inStock: true },
  { name: "Blush Pink", hex: "#F6D6DE", inStock: true },
  { name: "White", hex: "#FFFFFF", inStock: true },
  { name: "Rose Gold", hex: "#E0A899", inStock: true },
  { name: "Gold", hex: "#D4AF37", inStock: true },
  { name: "Navy Blue", hex: "#1E3A5F", inStock: true },
  { name: "Lavender", hex: "#B96CB4", inStock: true },
  { name: "Emerald Green", hex: "#1F7A59", inStock: true },
  { name: "Walnut Brown", hex: "#6B4226", inStock: true },
  { name: "Pine Wood", hex: "#C8A27A", inStock: true },
];

export type ProductCustomizationConfig = {
  preset?: PersonalizationPresetId;
  photo: {
    enabled: boolean;
    required: boolean;
    maxFiles: number;
    label: string;
    hint: string;
  };
  text: {
    enabled: boolean;
    required: boolean;
    maxLength: number;
    label: string;
    placeholder: string;
  };
  music: {
    enabled: boolean;
    required: boolean;
    allowAudioUpload: boolean;
    label: string;
    placeholder: string;
  };
  notes: {
    enabled: boolean;
    label: string;
  };
  requirements?: string[];
  fields?: CustomizationField[];
  optionGroups?: ProductOptionGroup[];
  colors?: ProductColorOption[];
  sizes?: ProductSizeOption[];
  light?: ProductLightConfig;
  giftWrap?: {
    enabled: boolean;
    priceInr?: number | null;
    options?: GiftWrapOption[];
  };
  giftMessage?: {
    enabled: boolean;
  };
  whatsappBooking?: {
    enabled: boolean;
    label?: string;
  };
};

export type PersonalizationPresetOption = {
  id: Exclude<PersonalizationPresetId, "custom">;
  label: string;
  summary: string;
  config: ProductCustomizationConfig;
};

export function createConfigFromPreset(
  preset: Exclude<PersonalizationPresetId, "custom">,
): ProductCustomizationConfig {
  switch (preset) {
    case "name-only":
      return {
        preset: "name-only",
        photo: {
          enabled: false,
          required: false,
          maxFiles: 1,
          label: "Upload your photo",
          hint: "Clear portrait recommended",
        },
        text: {
          enabled: true,
          required: true,
          maxLength: 24,
          label: "Name or text to engrave",
          placeholder: "e.g. Aarav or Meera",
        },
        music: {
          enabled: false,
          required: false,
          allowAudioUpload: false,
          label: "Song name or Spotify / YouTube link",
          placeholder: "e.g. Tum Hi Ho — Arijit Singh or Spotify link",
        },
        notes: {
          enabled: true,
          label: "Font / engraving notes (optional)",
        },
        requirements: [],
      };

    case "album":
      return {
        preset: "album",
        photo: {
          enabled: true,
          required: true,
          maxFiles: 15,
          label: "Upload your photos for the keepsake",
          hint: "Select multiple photos (JPG, PNG, WEBP up to 10 MB each)",
        },
        text: {
          enabled: true,
          required: false,
          maxLength: 60,
          label: "Cover title, names, or special date",
          placeholder: "e.g. Our Forever Album · 14.02.2025",
        },
        music: {
          enabled: false,
          required: false,
          allowAudioUpload: false,
          label: "Song name or Spotify / YouTube link",
          placeholder: "e.g. Perfect — Ed Sheeran or Spotify link",
        },
        notes: {
          enabled: true,
          label: "Page order or caption notes (optional)",
        },
        requirements: [],
      };

    case "photo-music":
      return {
        preset: "photo-music",
        photo: {
          enabled: true,
          required: true,
          maxFiles: 1,
          label: "Upload your photo",
          hint: "Clear portrait or couple photo recommended",
        },
        text: {
          enabled: true,
          required: false,
          maxLength: 50,
          label: "Names, caption, or date",
          placeholder: "e.g. Rohan & Ananya · Our Song",
        },
        music: {
          enabled: true,
          required: true,
          allowAudioUpload: true,
          label: "Song name, artist, or Spotify / YouTube link",
          placeholder: "Paste Spotify link or type song name & artist",
        },
        notes: {
          enabled: true,
          label: "Layout or timestamp notes (optional)",
        },
        requirements: [],
      };

    case "none":
      return {
        preset: "none",
        photo: {
          enabled: false,
          required: false,
          maxFiles: 1,
          label: "Upload your photo",
          hint: "Clear portrait recommended",
        },
        text: {
          enabled: false,
          required: false,
          maxLength: 40,
          label: "Name or message",
          placeholder: "e.g. Happy Birthday!",
        },
        music: {
          enabled: false,
          required: false,
          allowAudioUpload: false,
          label: "Song name or Spotify / YouTube link",
          placeholder: "Paste Spotify link or song title",
        },
        notes: {
          enabled: false,
          label: "Gift message (optional)",
        },
        requirements: [],
        fields: [],
        giftWrap: { enabled: true },
        giftMessage: { enabled: true },
      };

    case "two-photos-two-names":
      return {
        preset: "two-photos-two-names",
        photo: {
          enabled: false,
          required: false,
          maxFiles: 1,
          label: "Upload your photo",
          hint: "Clear portrait recommended",
        },
        text: {
          enabled: false,
          required: false,
          maxLength: 40,
          label: "Name or text",
          placeholder: "e.g. Aarav & Meera",
        },
        music: {
          enabled: false,
          required: false,
          allowAudioUpload: false,
          label: "Song name or Spotify / YouTube link",
          placeholder: "Paste Spotify link or song title",
        },
        notes: {
          enabled: false,
          label: "Layout notes (optional)",
        },
        requirements: [],
        fields: [
          {
            id: "photo-1",
            key: "upload_eye_photo_1",
            type: "image_single",
            label: "UPLOAD EYE PHOTO 1",
            required: true,
            info: "Max file size: 10 MB · Permitted file types: jpg, jpeg, png, webp, heic",
            helpText: "Max file size: 10 MB · Permitted file types: jpg, jpeg, png, webp, heic",
          },
          {
            id: "photo-2",
            key: "upload_eye_photo_2",
            type: "image_single",
            label: "UPLOAD EYE PHOTO 2",
            required: true,
            info: "Max file size: 10 MB · Permitted file types: jpg, jpeg, png, webp, heic",
            helpText: "Max file size: 10 MB · Permitted file types: jpg, jpeg, png, webp, heic",
          },
          {
            id: "name-1",
            key: "enter_name_1",
            type: "text",
            label: "ENTER NAME 1",
            required: true,
            maxLength: 40,
            maxLimit: 40,
            placeholder: "Enter first name",
          },
          {
            id: "name-2",
            key: "enter_name_2",
            type: "text",
            label: "ENTER NAME 2",
            required: true,
            maxLength: 40,
            maxLimit: 40,
            placeholder: "Enter second name",
          },
        ],
        giftWrap: { enabled: true },
        giftMessage: { enabled: true },
      };

    case "single-photo":
    default:
      return {
        preset: "single-photo",
        photo: {
          enabled: true,
          required: true,
          maxFiles: 1,
          label: "Upload your photo for keepsake crafting",
          hint: "Clear portrait recommended",
        },
        text: {
          enabled: true,
          required: false,
          maxLength: 40,
          label: "Names or commemorative message",
          placeholder: "e.g. Aarav & Meera · 14.02.2024",
        },
        music: {
          enabled: false,
          required: false,
          allowAudioUpload: false,
          label: "Song name or Spotify / YouTube link",
          placeholder: "Paste Spotify link or type song title",
        },
        notes: {
          enabled: true,
          label: "Layout notes (optional)",
        },
        requirements: [],
        fields: [],
        giftWrap: { enabled: true },
        giftMessage: { enabled: true },
      };
  }
}

export const PERSONALIZATION_PRESETS: PersonalizationPresetOption[] = [
  {
    id: "two-photos-two-names",
    label: "2 Photos + 2 Names",
    summary: "Separate Upload Photo 1 & 2 + Enter Name 1 & 2 slots (ideal for Eye Frames & couple gifts).",
    config: createConfigFromPreset("two-photos-two-names"),
  },
  {
    id: "name-only",
    label: "Name / Text Only",
    summary: "No photo upload needed — asks customer for name or engraving text.",
    config: createConfigFromPreset("name-only"),
  },
  {
    id: "single-photo",
    label: "Photo + Name",
    summary: "1 photo upload + optional name/message & notes.",
    config: createConfigFromPreset("single-photo"),
  },
  {
    id: "album",
    label: "Multi-Photo Album",
    summary: "Allows uploading multiple photos (up to 15) + cover title.",
    config: createConfigFromPreset("album"),
  },
  {
    id: "photo-music",
    label: "Photo + Music",
    summary: "Photo upload + Song Name / Spotify link / Audio upload + caption.",
    config: createConfigFromPreset("photo-music"),
  },
  {
    id: "none",
    label: "No Inputs Needed",
    summary: "Ready-to-ship item — customer goes straight to Add to Cart.",
    config: createConfigFromPreset("none"),
  },
];

export const DEFAULT_CUSTOMIZATION_CONFIG: ProductCustomizationConfig =
  createConfigFromPreset("single-photo");

/**
 * Default input behavior for built-in catalog products so name jewelry asks
 * for names, albums ask for multiple photos, and Spotify plaques ask for photo + music.
 */
export const BUILTIN_SLUG_PRESETS: Record<
  string,
  Exclude<PersonalizationPresetId, "custom">
> = {
  "name-bracelet": "name-only",
  "helmet-name-keychain": "name-only",
  "name-keychain": "name-only",
  "wooden-engraved-watch": "name-only",
  "personalized-leather-wallet": "name-only",
  "custom-spotify-plaque": "photo-music",
  "photo-album": "album",
  "accordion-memory-book": "album",
  "hexagon-explosion-box": "album",
  "polaroid-glow-string-kit": "album",
  "luxury-chocolate-rose-hamper": "none",
  "mini-mens-hamper": "none",
  "mini-gift-hamper": "none",
  "wish-pearl-necklace-kit": "none",
  "wish-pearl-necklace-box": "none",
  "vintage-wax-seal-kit": "none",
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function cleanString(value: unknown, maxLen: number, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

export function normalizeRequirementsList(raw: unknown): string[] {
  const lines = Array.isArray(raw)
    ? raw.map((item) => (typeof item === "string" ? item : String(item ?? "")))
    : typeof raw === "string"
      ? raw.split(/\r?\n/)
      : [];

  return lines
    .map((line) =>
      line
        .trim()
        .replace(/^(?:\d+[.)]\s*|[-•]\s+)/, "")
        .trim()
        .slice(0, 160),
    )
    .filter(Boolean)
    .slice(0, 15);
}

export function normalizeProductColors(raw: unknown): ProductColorOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const colors: ProductColorOption[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const c = entry as Record<string, unknown>;
    const name = typeof c.name === "string" ? c.name.trim().slice(0, 40) : "";
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const rawHex = typeof c.hex === "string" ? c.hex.trim() : "";
    const hex = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/.test(rawHex) ? rawHex : "#111111";
    const inStock = typeof c.inStock === "boolean" ? c.inStock : true;
    colors.push({ name, hex, inStock });
    if (colors.length >= 20) break;
  }
  return colors;
}

function normalizeLabeledPricedOptions(
  raw: unknown,
  maxItems = 20,
): { label: string; priceDeltaInr: number; inStock: boolean }[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const items: { label: string; priceDeltaInr: number; inStock: boolean }[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const label = typeof item.label === "string" ? item.label.trim().slice(0, 60) : "";
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const priceDeltaInr = clampInt(item.priceDeltaInr, 0, 100_000, 0);
    const inStock = typeof item.inStock === "boolean" ? item.inStock : true;
    items.push({ label, priceDeltaInr, inStock });
    if (items.length >= maxItems) break;
  }
  return items;
}

export function normalizeProductSizes(raw: unknown): ProductSizeOption[] {
  return normalizeLabeledPricedOptions(raw, 20);
}

export function normalizeProductLight(
  raw: unknown,
  fallback?: ProductLightConfig,
): ProductLightConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return fallback
      ? {
          enabled: Boolean(fallback.enabled),
          label: cleanString(fallback.label, 60, "Add LED light"),
          options: normalizeLabeledPricedOptions(fallback.options, 12),
        }
      : { enabled: false, label: "Add LED light", options: [] };
  }
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === "boolean" ? obj.enabled : Boolean(fallback?.enabled);
  const label = cleanString(obj.label, 60, fallback?.label || "Add LED light");
  const normalizedOptions = normalizeLabeledPricedOptions(obj.options, 12);
  const options =
    enabled && normalizedOptions.length === 0
      ? DEFAULT_LIGHT_OPTIONS.map((o) => ({ ...o }))
      : normalizedOptions;
  return { enabled, label, options };
}

function cleanSafeId(raw: unknown, fallback: string, seen: Set<string>): string {
  let id =
    typeof raw === "string" && raw.trim()
      ? raw.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48)
      : fallback;
  if (!id || seen.has(id)) {
    id = fallback;
    let suffix = 1;
    while (seen.has(id)) {
      suffix += 1;
      id = `${fallback}-${suffix}`;
    }
  }
  seen.add(id);
  return id;
}

export function normalizeProductOptionGroups(raw: unknown): ProductOptionGroup[] {
  if (!Array.isArray(raw)) return [];
  const seenGroupIds = new Set<string>();
  const groups: ProductOptionGroup[] = [];

  for (let i = 0; i < raw.length && groups.length < 15; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const g = entry as Record<string, unknown>;
    const name = typeof g.name === "string" ? g.name.trim().slice(0, 60) : "";
    if (!name) continue;

    const id = cleanSafeId(g.id, `group-${i + 1}`, seenGroupIds);
    const style: OptionGroupDisplayStyle = g.style === "swatch" ? "swatch" : "pills";
    const required = typeof g.required === "boolean" ? g.required : true;

    const rawOptions = Array.isArray(g.options) ? g.options : [];
    const seenOptionIds = new Set<string>();
    const seenLabels = new Set<string>();
    const options: ProductOptionChoice[] = [];

    for (let j = 0; j < rawOptions.length && options.length < 30; j += 1) {
      const optEntry = rawOptions[j];
      if (!optEntry || typeof optEntry !== "object" || Array.isArray(optEntry)) continue;
      const o = optEntry as Record<string, unknown>;
      const label = typeof o.label === "string" ? o.label.trim().slice(0, 60) : "";
      if (!label) continue;
      const labelKey = label.toLowerCase();
      if (seenLabels.has(labelKey)) continue;
      seenLabels.add(labelKey);

      const optId = cleanSafeId(o.id, `opt-${j + 1}`, seenOptionIds);
      const rawHex = typeof o.colorHex === "string" ? o.colorHex.trim() : "";
      const colorHex = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/.test(rawHex)
        ? rawHex
        : undefined;
      const rawImg = typeof o.imageUrl === "string" ? o.imageUrl.trim().slice(0, 500) : "";
      const imageUrl = /^(\/|https:\/\/)/i.test(rawImg) ? rawImg : undefined;
      const priceDeltaInr = clampInt(o.priceDeltaInr, 0, 100_000, 0);
      const inStock = typeof o.inStock === "boolean" ? o.inStock : true;

      options.push({
        id: optId,
        label,
        ...(colorHex ? { colorHex } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        priceDeltaInr,
        inStock,
      });
    }

    groups.push({ id, name, style, required, options });
  }

  return groups;
}

/**
 * Resolves unified `optionGroups` for storefront & pricing, falling back cleanly
 * to legacy `colors`, `sizes`, and `light` fields on pre-existing products.
 */
export function resolveEffectiveOptionGroups(
  config: ProductCustomizationConfig,
): ProductOptionGroup[] {
  if (config.optionGroups !== undefined) {
    return config.optionGroups;
  }

  const groups: ProductOptionGroup[] = [];
  if (config.colors && config.colors.length > 0) {
    groups.push({
      id: "legacy-colors",
      name: "Color",
      style: "swatch",
      required: true,
      options: config.colors.map((c, idx) => ({
        id: `color-${idx + 1}`,
        label: c.name,
        colorHex: c.hex,
        priceDeltaInr: 0,
        inStock: c.inStock !== false,
      })),
    });
  }
  if (config.sizes && config.sizes.length > 0) {
    groups.push({
      id: "legacy-sizes",
      name: "Size",
      style: "pills",
      required: true,
      options: config.sizes.map((s, idx) => ({
        id: `size-${idx + 1}`,
        label: s.label,
        priceDeltaInr: s.priceDeltaInr ?? 0,
        inStock: s.inStock !== false,
      })),
    });
  }
  if (config.light?.enabled && config.light.options.length > 0) {
    groups.push({
      id: "legacy-light",
      name: config.light.label || "Add LED light",
      style: "pills",
      required: true,
      options: config.light.options.map((o, idx) => ({
        id: `light-${idx + 1}`,
        label: o.label,
        priceDeltaInr: o.priceDeltaInr ?? 0,
        inStock: o.inStock !== false,
      })),
    });
  }
  return groups;
}

export function normalizeCustomizationConfig(
  raw: unknown,
  fallback: ProductCustomizationConfig = DEFAULT_CUSTOMIZATION_CONFIG,
): ProductCustomizationConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return fallback;
  }

  const obj = raw as Record<string, unknown>;
  const validPresets: PersonalizationPresetId[] = [
    "custom",
    "name-only",
    "single-photo",
    "two-photos-two-names",
    "album",
    "photo-music",
    "none",
  ];
  const preset: PersonalizationPresetId = validPresets.includes(
    obj.preset as PersonalizationPresetId,
  )
    ? (obj.preset as PersonalizationPresetId)
    : "custom";

  const photoObj =
    obj.photo && typeof obj.photo === "object" && !Array.isArray(obj.photo)
      ? (obj.photo as Record<string, unknown>)
      : {};
  const textObj =
    obj.text && typeof obj.text === "object" && !Array.isArray(obj.text)
      ? (obj.text as Record<string, unknown>)
      : {};
  const musicObj =
    obj.music && typeof obj.music === "object" && !Array.isArray(obj.music)
      ? (obj.music as Record<string, unknown>)
      : {};
  const notesObj =
    obj.notes && typeof obj.notes === "object" && !Array.isArray(obj.notes)
      ? (obj.notes as Record<string, unknown>)
      : {};

  const photoEnabled =
    typeof photoObj.enabled === "boolean" ? photoObj.enabled : fallback.photo.enabled;
  const textEnabled =
    typeof textObj.enabled === "boolean" ? textObj.enabled : fallback.text.enabled;
  const musicEnabled =
    typeof musicObj.enabled === "boolean" ? musicObj.enabled : fallback.music.enabled;
  const notesEnabled =
    typeof notesObj.enabled === "boolean" ? notesObj.enabled : fallback.notes.enabled;

  return {
    preset,
    photo: {
      enabled: photoEnabled,
      required:
        photoEnabled && typeof photoObj.required === "boolean"
          ? photoObj.required
          : photoEnabled
            ? fallback.photo.required
            : false,
      maxFiles: clampInt(photoObj.maxFiles, 1, 20, fallback.photo.maxFiles),
      label: cleanString(photoObj.label, 80, fallback.photo.label),
      hint: cleanString(photoObj.hint, 120, fallback.photo.hint),
    },
    text: {
      enabled: textEnabled,
      required:
        textEnabled && typeof textObj.required === "boolean"
          ? textObj.required
          : textEnabled
            ? fallback.text.required
            : false,
      maxLength: clampInt(textObj.maxLength, 5, 200, fallback.text.maxLength),
      label: cleanString(textObj.label, 80, fallback.text.label),
      placeholder: cleanString(textObj.placeholder, 100, fallback.text.placeholder),
    },
    music: {
      enabled: musicEnabled,
      required:
        musicEnabled && typeof musicObj.required === "boolean"
          ? musicObj.required
          : musicEnabled
            ? fallback.music.required
            : false,
      allowAudioUpload:
        musicEnabled && typeof musicObj.allowAudioUpload === "boolean"
          ? musicObj.allowAudioUpload
          : musicEnabled
            ? fallback.music.allowAudioUpload
            : false,
      label: cleanString(musicObj.label, 80, fallback.music.label),
      placeholder: cleanString(musicObj.placeholder, 100, fallback.music.placeholder),
    },
    notes: {
      enabled: notesEnabled,
      label: cleanString(notesObj.label, 80, fallback.notes.label),
    },
    requirements:
      obj.requirements !== undefined
        ? normalizeRequirementsList(obj.requirements)
        : normalizeRequirementsList(fallback.requirements),
    fields:
      obj.fields !== undefined
        ? normalizeCustomFields(obj.fields)
        : normalizeCustomFields(fallback.fields),
    ...(obj.optionGroups !== undefined
      ? { optionGroups: normalizeProductOptionGroups(obj.optionGroups) }
      : fallback.optionGroups !== undefined
        ? { optionGroups: normalizeProductOptionGroups(fallback.optionGroups) }
        : {}),
    colors:
      obj.colors !== undefined
        ? normalizeProductColors(obj.colors)
        : normalizeProductColors(fallback.colors),
    sizes:
      obj.sizes !== undefined
        ? normalizeProductSizes(obj.sizes)
        : normalizeProductSizes(fallback.sizes),
    light: normalizeProductLight(obj.light, fallback.light),
    giftWrap: {
      enabled:
        obj.giftWrap &&
        typeof obj.giftWrap === "object" &&
        !Array.isArray(obj.giftWrap) &&
        typeof (obj.giftWrap as Record<string, unknown>).enabled === "boolean"
          ? Boolean((obj.giftWrap as Record<string, unknown>).enabled)
          : (fallback.giftWrap?.enabled ?? true),
      priceInr: (() => {
        if (
          !obj.giftWrap ||
          typeof obj.giftWrap !== "object" ||
          Array.isArray(obj.giftWrap)
        ) {
          return fallback.giftWrap?.priceInr ?? null;
        }
        const rawPrice = (obj.giftWrap as Record<string, unknown>).priceInr;
        if (rawPrice === undefined || rawPrice === null || rawPrice === "") {
          return null;
        }
        const parsed = typeof rawPrice === "number" ? rawPrice : Number(rawPrice);
        return Number.isFinite(parsed)
          ? Math.min(999, Math.max(0, Math.round(parsed)))
          : null;
      })(),
      ...(() => {
        const rawOpts =
          obj.giftWrap &&
          typeof obj.giftWrap === "object" &&
          !Array.isArray(obj.giftWrap)
            ? (obj.giftWrap as Record<string, unknown>).options
            : undefined;
        if (Array.isArray(rawOpts)) {
          return { options: normalizeGiftWrapOptions(rawOpts) };
        }
        if (fallback.giftWrap?.options) {
          return { options: normalizeGiftWrapOptions(fallback.giftWrap.options) };
        }
        return {};
      })(),
    },
    giftMessage: {
      enabled:
        obj.giftMessage &&
        typeof obj.giftMessage === "object" &&
        !Array.isArray(obj.giftMessage) &&
        typeof (obj.giftMessage as Record<string, unknown>).enabled === "boolean"
          ? Boolean((obj.giftMessage as Record<string, unknown>).enabled)
          : (fallback.giftMessage?.enabled ?? true),
    },
    whatsappBooking: {
      enabled:
        obj.whatsappBooking &&
        typeof obj.whatsappBooking === "object" &&
        !Array.isArray(obj.whatsappBooking) &&
        typeof (obj.whatsappBooking as Record<string, unknown>).enabled === "boolean"
          ? Boolean((obj.whatsappBooking as Record<string, unknown>).enabled)
          : (fallback.whatsappBooking?.enabled ?? true),
      label:
        obj.whatsappBooking &&
        typeof obj.whatsappBooking === "object" &&
        !Array.isArray(obj.whatsappBooking) &&
        typeof (obj.whatsappBooking as Record<string, unknown>).label === "string" &&
        (obj.whatsappBooking as Record<string, unknown>).label
          ? String((obj.whatsappBooking as Record<string, unknown>).label).trim().slice(0, 60)
          : (fallback.whatsappBooking?.label ?? "Book Now on WhatsApp"),
    },
  };
}

export function getDefaultCustomizationForSlug(slug: string): ProductCustomizationConfig {
  const preset = BUILTIN_SLUG_PRESETS[slug];
  return preset ? createConfigFromPreset(preset) : DEFAULT_CUSTOMIZATION_CONFIG;
}

export function hasAnyCustomizationInput(config: ProductCustomizationConfig): boolean {
  return (
    config.photo.enabled ||
    config.text.enabled ||
    config.music.enabled ||
    config.notes.enabled ||
    (config.requirements?.length ?? 0) > 0 ||
    (config.fields?.length ?? 0) > 0 ||
    Boolean(config.giftWrap?.enabled) ||
    Boolean(config.giftMessage?.enabled)
  );
}

/** Concise badge label list for Admin Tables & Product Forms. */
export function summarizeCustomizationConfig(config: ProductCustomizationConfig): string[] {
  const parts: string[] = [];
  const effectiveGroups = resolveEffectiveOptionGroups(config);
  for (const g of effectiveGroups) {
    if (g.options.length > 0) {
      parts.push(`${g.name} (${g.options.length})`);
    }
  }
  const enabledFields = (config.fields ?? []).filter((f) => f.enabled !== false);
  if (enabledFields.length > 0) {
    const labelMap = new Map(FIELD_TYPE_CATALOG.map((m) => [m.type, m.label]));
    parts.push(`${enabledFields.length} Custom Input${enabledFields.length === 1 ? "" : "s"}`);
    if (enabledFields.length <= 3) {
      for (const f of enabledFields) {
        parts.push(`${f.label} (${labelMap.get(f.type) ?? f.type})`);
      }
    }
  }
  if (config.requirements && config.requirements.length > 0) {
    parts.push(
      `${config.requirements.length} requirement${config.requirements.length === 1 ? "" : "s"}`,
    );
  }
  if (config.photo.enabled) {
    parts.push(
      config.photo.maxFiles > 1
        ? `Photos (up to ${config.photo.maxFiles}${config.photo.required ? ", req" : ""})`
        : `Photo${config.photo.required ? " (req)" : ""}`,
    );
  }
  if (config.text.enabled) {
    parts.push(`Name/Text${config.text.required ? " (req)" : ""}`);
  }
  if (config.music.enabled) {
    parts.push(
      `Music${config.music.allowAudioUpload ? " + Audio" : ""}${config.music.required ? " (req)" : ""}`,
    );
  }
  if (config.notes.enabled) {
    parts.push("Notes");
  }
  return parts;
}

/** Products with mandatory input must be configured on their detail page. */
export function requiresPersonalization(config: ProductCustomizationConfig | undefined): boolean {
  if (!config) return false;
  return (config.photo.enabled && config.photo.required) ||
    (config.text.enabled && config.text.required) ||
    (config.music.enabled && config.music.required) ||
    (config.fields ?? []).some(field => field.enabled !== false && field.required) ||
    resolveEffectiveOptionGroups(config).some(group => group.required);
}
