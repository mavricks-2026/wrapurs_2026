/**
 * personalization.ts — shared schema, presets, normalization helpers, and
 * sensible built-in defaults describing what customer inputs a product asks for
 * (Photos, Name/Text, Music/Song, Layout Notes).
 *
 * Pure TypeScript so both client components (Admin ProductForm, PDP
 * PersonalizeCard) and server services can share one source of truth.
 */

export type PersonalizationPresetId =
  | "custom"
  | "name-only"
  | "single-photo"
  | "album"
  | "photo-music"
  | "none";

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
      };
  }
}

export const PERSONALIZATION_PRESETS: PersonalizationPresetOption[] = [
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
    (config.requirements?.length ?? 0) > 0
  );
}

/** Concise badge label list for Admin Tables & Product Forms. */
export function summarizeCustomizationConfig(config: ProductCustomizationConfig): string[] {
  const parts: string[] = [];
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
