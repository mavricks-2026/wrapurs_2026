/**
 * custom-fields.ts — Schema, presets, validation, conditional visibility,
 * pricing calculation, and display formatting for all 32 dynamic WrapUrs
 * customer personalization input field types and their 20 configuration fields.
 */

export const FIELD_INPUT_TYPES = [
  "text",
  "textarea",
  "number",
  "image_single",
  "image_multi",
  "file_single",
  "file_multi",
  "select",
  "multiselect",
  "searchable_select",
  "radio",
  "checkbox",
  "checkbox_group",
  "toggle",
  "color_picker",
  "color_swatches",
  "image_swatches",
  "font_picker",
  "date",
  "time",
  "datetime",
  "url",
  "audio",
  "video",
  "location",
  "range",
  "repeatable_group",
  "image_cropper",
  "signature",
  "dependent_select",
  "email",
  "phone",
] as const;

export type FieldInputType = (typeof FIELD_INPUT_TYPES)[number];

export type FieldInputMeta = {
  type: FieldInputType;
  label: string;
  category: "text_date" | "choices_visual" | "media_canvas" | "structured";
  example: string;
  supportsOptions?: boolean;
  supportsPlaceholder?: boolean;
  supportsMinMax?: boolean;
  supportsPattern?: boolean;
};

export const FIELD_TYPE_CATALOG: FieldInputMeta[] = [
  { type: "text", label: "Single-line text", category: "text_date", example: "Name, initials, title", supportsPlaceholder: true, supportsMinMax: true, supportsPattern: true },
  { type: "textarea", label: "Multi-line text (Textarea)", category: "text_date", example: "Personal message, letter", supportsPlaceholder: true, supportsMinMax: true, supportsPattern: true },
  { type: "number", label: "Number input", category: "text_date", example: "Age, weight, measurements", supportsPlaceholder: true, supportsMinMax: true },
  { type: "email", label: "Email input", category: "text_date", example: "Digital gift delivery", supportsPlaceholder: true },
  { type: "phone", label: "Phone number input", category: "text_date", example: "Recipient contact number", supportsPlaceholder: true },
  { type: "url", label: "URL input", category: "text_date", example: "Spotify link, QR code link", supportsPlaceholder: true },
  { type: "location", label: "Location input", category: "text_date", example: "Star map, location frame", supportsPlaceholder: true },
  { type: "range", label: "Range slider", category: "text_date", example: "Design size, adjustments", supportsMinMax: true },
  { type: "date", label: "Date picker", category: "text_date", example: "Birthday, anniversary" },
  { type: "time", label: "Time picker", category: "text_date", example: "Birth time" },
  { type: "datetime", label: "Date and time picker", category: "text_date", example: "Special moment" },

  { type: "select", label: "Dropdown (Single select)", category: "choices_visual", example: "Size, material, phone model", supportsOptions: true, supportsPlaceholder: true },
  { type: "multiselect", label: "Dropdown (Multi-select)", category: "choices_visual", example: "Multiple accessories", supportsOptions: true, supportsMinMax: true },
  { type: "searchable_select", label: "Searchable dropdown", category: "choices_visual", example: "Phone model selection", supportsOptions: true, supportsPlaceholder: true },
  { type: "dependent_select", label: "Dependent dropdown", category: "choices_visual", example: "Phone brand → Phone model", supportsOptions: true },
  { type: "radio", label: "Radio buttons", category: "choices_visual", example: "Shape, design, print type", supportsOptions: true },
  { type: "checkbox", label: "Checkbox", category: "choices_visual", example: "Additional customization" },
  { type: "checkbox_group", label: "Checkbox group", category: "choices_visual", example: "Hamper item selection", supportsOptions: true, supportsMinMax: true },
  { type: "toggle", label: "Toggle switch", category: "choices_visual", example: "Enable/disable option" },
  { type: "color_picker", label: "Colour picker", category: "choices_visual", example: "Custom colour" },
  { type: "color_swatches", label: "Colour swatches", category: "choices_visual", example: "Custom colour swatches", supportsOptions: true },
  { type: "image_swatches", label: "Image swatches", category: "choices_visual", example: "Visual design selection", supportsOptions: true },
  { type: "font_picker", label: "Font picker", category: "choices_visual", example: "Engraving font style", supportsOptions: true },

  { type: "image_single", label: "Single image upload", category: "media_canvas", example: "Photo mug, photo frame" },
  { type: "image_multi", label: "Multiple image upload", category: "media_canvas", example: "Photo collage, scrapbook", supportsMinMax: true },
  { type: "image_cropper", label: "Image cropper", category: "media_canvas", example: "Photo positioning & cropping" },
  { type: "file_single", label: "Single file upload", category: "media_canvas", example: "Logo, PDF, artwork" },
  { type: "file_multi", label: "Multiple file upload", category: "media_canvas", example: "Multiple design files", supportsMinMax: true },
  { type: "audio", label: "Audio upload", category: "media_canvas", example: "Voice message gift" },
  { type: "video", label: "Video upload", category: "media_canvas", example: "Video QR code gift" },
  { type: "signature", label: "Signature / Drawing pad", category: "media_canvas", example: "Handwritten signature, drawing" },

  { type: "repeatable_group", label: "Repeatable input group", category: "structured", example: "Multiple names, photo captions", supportsMinMax: true },
];

export type FieldChoiceOption = {
  id: string;
  label: string;
  value: string;
  parentValue?: string;
  colorHex?: string;
  imageUrl?: string;
  priceDeltaInr?: number;
  inStock?: boolean;
};

export type RepeatableSubField = {
  id: string;
  key: string;
  label: string;
  type: "text" | "number" | "select" | "image_single";
  placeholder?: string;
  required?: boolean;
  options?: string[];
};

export type FieldValidationRules = {
  pattern?: string;
  acceptedExtensions?: string;
  aspectRatio?: string;
  step?: number;
  parentLabel?: string;
  childLabel?: string;
};

export type ConditionOperator = "equals" | "not_equals" | "contains" | "not_empty";

export type FieldCondition = {
  fieldKey: string;
  operator: ConditionOperator;
  value?: string;
};

export type CustomizationField = {
  id: string;
  key: string;
  type: FieldInputType;
  label: string;
  required: boolean;
  enabled?: boolean;
  sortOrder?: number;
  placeholder?: string;
  helpText?: string;
  /** Legacy alias kept in sync with `helpText` for existing components. */
  info?: string;
  defaultValue?: string;
  minLimit?: number;
  maxLimit?: number;
  /** Legacy alias kept for single-line / textarea max characters. */
  maxLength?: number;
  options?: FieldChoiceOption[];
  subFields?: RepeatableSubField[];
  additionalPriceInr?: number;
  validation?: FieldValidationRules;
  customErrorMessage?: string;
  referenceImageUrl?: string;
  condition?: FieldCondition;
  showInPreview?: boolean;
  showInCart?: boolean;
  showInOrderDetails?: boolean;
};

export const CURATED_FONT_OPTIONS: { label: string; value: string; cssFamily: string }[] = [
  { label: "Classic Serif", value: "Classic Serif", cssFamily: "Georgia, 'Times New Roman', serif" },
  { label: "Royal Garamond", value: "Royal Garamond", cssFamily: "'Cormorant Garamond', Georgia, serif" },
  { label: "Romantic Script", value: "Romantic Script", cssFamily: "'Brush Script MT', 'Segoe Script', cursive" },
  { label: "Modern Clean", value: "Modern Clean", cssFamily: "system-ui, -apple-system, sans-serif" },
  { label: "Playful Hand", value: "Playful Hand", cssFamily: "'Comic Sans MS', 'Segoe Print', cursive" },
  { label: "Bold Vintage Mono", value: "Bold Vintage Mono", cssFamily: "'IBM Plex Mono', ui-monospace, monospace" },
];

export const FONT_FAMILY_MAP: Record<string, string> = Object.fromEntries(
  CURATED_FONT_OPTIONS.map((f) => [f.value.toLowerCase(), f.cssFamily]),
);

const CHOICE_TYPES = new Set<FieldInputType>([
  "select",
  "multiselect",
  "searchable_select",
  "dependent_select",
  "radio",
  "checkbox_group",
  "color_swatches",
  "image_swatches",
  "font_picker",
]);

const MULTI_CHOICE_TYPES = new Set<FieldInputType>(["multiselect", "checkbox_group"]);
const MEDIA_TYPES = new Set<FieldInputType>([
  "image_single",
  "image_multi",
  "image_cropper",
  "file_single",
  "file_multi",
  "audio",
  "video",
  "signature",
]);
const MULTI_MEDIA_TYPES = new Set<FieldInputType>(["image_multi", "file_multi"]);

export function isChoiceFieldType(type: FieldInputType): boolean {
  return CHOICE_TYPES.has(type);
}

export function isMultiChoiceFieldType(type: FieldInputType): boolean {
  return MULTI_CHOICE_TYPES.has(type);
}

export function isMediaFieldType(type: FieldInputType): boolean {
  return MEDIA_TYPES.has(type);
}

export function isMultiMediaFieldType(type: FieldInputType): boolean {
  return MULTI_MEDIA_TYPES.has(type);
}

export function normalizeFieldType(raw: unknown): FieldInputType {
  if (raw === "photo") return "image_single";
  if (typeof raw === "string" && (FIELD_INPUT_TYPES as readonly string[]).includes(raw)) {
    return raw as FieldInputType;
  }
  return "text";
}

export function slugifyFieldKey(raw: string, fallback = "field"): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
  return cleaned || fallback;
}

function clampNum(raw: unknown, min: number, max: number): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return undefined;
  return Math.max(min, Math.min(max, Math.round(num)));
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

function normalizeChoiceOptions(raw: unknown): FieldChoiceOption[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const out: FieldChoiceOption[] = [];
  for (let i = 0; i < raw.length && out.length < 100; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") continue;
    const o = entry as Record<string, unknown>;
    const label = typeof o.label === "string" ? o.label.trim().slice(0, 80) : "";
    if (!label) continue;
    const id = cleanSafeId(o.id, `opt-${i + 1}`, seenIds);
    const value =
      typeof o.value === "string" && o.value.trim() ? o.value.trim().slice(0, 80) : label;
    const parentValue =
      typeof o.parentValue === "string" && o.parentValue.trim()
        ? o.parentValue.trim().slice(0, 80)
        : undefined;
    const rawHex = typeof o.colorHex === "string" ? o.colorHex.trim() : "";
    const colorHex = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/.test(rawHex) ? rawHex : undefined;
    const rawImg = typeof o.imageUrl === "string" ? o.imageUrl.trim().slice(0, 500) : "";
    const imageUrl = /^(\/|https:\/\/)/i.test(rawImg) ? rawImg : undefined;
    const priceDeltaInr = clampNum(o.priceDeltaInr, 0, 100_000) ?? 0;
    const inStock = typeof o.inStock === "boolean" ? o.inStock : true;
    out.push({
      id,
      label,
      value,
      ...(parentValue ? { parentValue } : {}),
      ...(colorHex ? { colorHex } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      priceDeltaInr,
      inStock,
    });
  }
  return out;
}

function normalizeSubFields(raw: unknown): RepeatableSubField[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const out: RepeatableSubField[] = [];
  for (let i = 0; i < raw.length && out.length < 8; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") continue;
    const s = entry as Record<string, unknown>;
    const label = typeof s.label === "string" ? s.label.trim().slice(0, 60) : "";
    if (!label) continue;
    const id = cleanSafeId(s.id, `sub-${i + 1}`, seenIds);
    const key = slugifyFieldKey(
      typeof s.key === "string" && s.key.trim() ? s.key : label,
      `sub_${i + 1}`,
    );
    const type: RepeatableSubField["type"] =
      s.type === "number" || s.type === "select" || s.type === "image_single"
        ? s.type
        : "text";
    const placeholder =
      typeof s.placeholder === "string" && s.placeholder.trim()
        ? s.placeholder.trim().slice(0, 80)
        : undefined;
    const required = typeof s.required === "boolean" ? s.required : false;
    const options = Array.isArray(s.options)
      ? s.options
          .filter((v): v is string => typeof v === "string" && Boolean(v.trim()))
          .map((v) => v.trim().slice(0, 60))
          .slice(0, 30)
      : undefined;
    out.push({
      id,
      key,
      label,
      type,
      required,
      ...(placeholder ? { placeholder } : {}),
      ...(options && options.length > 0 ? { options } : {}),
    });
  }
  return out;
}

export function normalizeCustomFields(raw: unknown): CustomizationField[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const fields: CustomizationField[] = [];

  for (let i = 0; i < raw.length && fields.length < 30; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") continue;
    const f = entry as Record<string, unknown>;
    const type = normalizeFieldType(f.type);
    const defaultLabel =
      type === "image_single" || type === "image_multi" || type === "image_cropper"
        ? `UPLOAD PHOTO ${fields.length + 1}`
        : `ENTER FIELD ${fields.length + 1}`;
    const label =
      typeof f.label === "string" && f.label.trim()
        ? f.label.trim().slice(0, 80)
        : defaultLabel;

    const id = cleanSafeId(f.id, `field-${i + 1}`, seenIds);
    let key = slugifyFieldKey(
      typeof f.key === "string" && f.key.trim() ? f.key : label,
      `field_${i + 1}`,
    );
    if (seenKeys.has(key)) {
      let s = 2;
      while (seenKeys.has(`${key}_${s}`)) s += 1;
      key = `${key}_${s}`;
    }
    seenKeys.add(key);

    const helpText =
      typeof f.helpText === "string" && f.helpText.trim()
        ? f.helpText.trim().slice(0, 240)
        : typeof f.info === "string" && f.info.trim()
          ? f.info.trim().slice(0, 240)
          : undefined;
    const placeholder =
      typeof f.placeholder === "string" && f.placeholder.trim()
        ? f.placeholder.trim().slice(0, 120)
        : undefined;
    const defaultValue =
      typeof f.defaultValue === "string" && f.defaultValue.trim()
        ? f.defaultValue.trim().slice(0, 200)
        : undefined;

    const minLimit = clampNum(f.minLimit, 0, 1_000_000);
    const maxLimit =
      clampNum(f.maxLimit, 1, 1_000_000) ??
      (type === "text" || type === "textarea"
        ? clampNum(f.maxLength, 1, 5000) ?? (type === "text" ? 40 : 500)
        : undefined);
    const maxLength =
      type === "text" || type === "textarea" ? maxLimit : clampNum(f.maxLength, 1, 5000);

    const options = normalizeChoiceOptions(f.options);
    const subFields =
      type === "repeatable_group" ? normalizeSubFields(f.subFields) : undefined;
    const additionalPriceInr = clampNum(f.additionalPriceInr, 0, 100_000) ?? 0;

    const rawVal =
      f.validation && typeof f.validation === "object" && !Array.isArray(f.validation)
        ? (f.validation as Record<string, unknown>)
        : null;
    const validation: FieldValidationRules | undefined = rawVal
      ? {
          ...(typeof rawVal.pattern === "string" && rawVal.pattern.trim()
            ? { pattern: rawVal.pattern.trim().slice(0, 200) }
            : {}),
          ...(typeof rawVal.acceptedExtensions === "string" && rawVal.acceptedExtensions.trim()
            ? { acceptedExtensions: rawVal.acceptedExtensions.trim().slice(0, 120) }
            : {}),
          ...(typeof rawVal.aspectRatio === "string" && rawVal.aspectRatio.trim()
            ? { aspectRatio: rawVal.aspectRatio.trim().slice(0, 20) }
            : {}),
          ...(clampNum(rawVal.step, 1, 10000) ? { step: clampNum(rawVal.step, 1, 10000) } : {}),
          ...(typeof rawVal.parentLabel === "string" && rawVal.parentLabel.trim()
            ? { parentLabel: rawVal.parentLabel.trim().slice(0, 40) }
            : {}),
          ...(typeof rawVal.childLabel === "string" && rawVal.childLabel.trim()
            ? { childLabel: rawVal.childLabel.trim().slice(0, 40) }
            : {}),
        }
      : undefined;

    const customErrorMessage =
      typeof f.customErrorMessage === "string" && f.customErrorMessage.trim()
        ? f.customErrorMessage.trim().slice(0, 160)
        : undefined;
    const rawRef =
      typeof f.referenceImageUrl === "string" ? f.referenceImageUrl.trim().slice(0, 500) : "";
    const referenceImageUrl = /^(\/|https:\/\/)/i.test(rawRef) ? rawRef : undefined;

    const rawCond =
      f.condition && typeof f.condition === "object" && !Array.isArray(f.condition)
        ? (f.condition as Record<string, unknown>)
        : null;
    const condKey =
      rawCond && typeof rawCond.fieldKey === "string" ? rawCond.fieldKey.trim().slice(0, 48) : "";
    const condOp: ConditionOperator =
      rawCond &&
      (rawCond.operator === "equals" ||
        rawCond.operator === "not_equals" ||
        rawCond.operator === "contains" ||
        rawCond.operator === "not_empty")
        ? rawCond.operator
        : "not_empty";
    const condition: FieldCondition | undefined = condKey
      ? {
          fieldKey: condKey,
          operator: condOp,
          ...(typeof rawCond?.value === "string" ? { value: rawCond.value.slice(0, 100) } : {}),
        }
      : undefined;

    fields.push({
      id,
      key,
      type,
      label,
      required: typeof f.required === "boolean" ? f.required : true,
      enabled: typeof f.enabled === "boolean" ? f.enabled : true,
      sortOrder: clampNum(f.sortOrder, 0, 1000) ?? i,
      ...(placeholder ? { placeholder } : {}),
      ...(helpText ? { helpText, info: helpText } : {}),
      ...(defaultValue ? { defaultValue } : {}),
      ...(minLimit !== undefined ? { minLimit } : {}),
      ...(maxLimit !== undefined ? { maxLimit } : {}),
      ...(maxLength !== undefined ? { maxLength } : {}),
      ...(options.length > 0 ? { options } : {}),
      ...(subFields && subFields.length > 0 ? { subFields } : {}),
      ...(additionalPriceInr > 0 ? { additionalPriceInr } : {}),
      ...(validation && Object.keys(validation).length > 0 ? { validation } : {}),
      ...(customErrorMessage ? { customErrorMessage } : {}),
      ...(referenceImageUrl ? { referenceImageUrl } : {}),
      ...(condition ? { condition } : {}),
      showInPreview: typeof f.showInPreview === "boolean" ? f.showInPreview : true,
      showInCart: typeof f.showInCart === "boolean" ? f.showInCart : true,
      showInOrderDetails: typeof f.showInOrderDetails === "boolean" ? f.showInOrderDetails : true,
    });
  }

  return fields.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

export function getDefaultValueForField(field: CustomizationField): string {
  if (field.defaultValue !== undefined && field.defaultValue !== "") return field.defaultValue;
  if (field.type === "range") return String(field.minLimit ?? 0);
  if (field.type === "color_picker") return "#B96CB4";
  if (field.type === "checkbox" || field.type === "toggle") return "false";
  return "";
}

/** Parse JSON array strings safely (used by multi-select, checkbox_group, multi-uploads). */
export function parseStringArray(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  if (raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((v): v is string => typeof v === "string" && Boolean(v.trim()));
      }
    } catch {
      return [];
    }
  }
  return raw ? [raw] : [];
}

/** Parse repeatable_group rows JSON safely. */
export function parseRepeatableRows(raw: string | undefined): Record<string, string>[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row): row is Record<string, string> =>
        Boolean(row && typeof row === "object" && !Array.isArray(row)),
    );
  } catch {
    return [];
  }
}

export function isFieldValueFilled(field: CustomizationField, raw: string | undefined): boolean {
  const val = (raw ?? "").trim();
  if (!val) return false;
  if (field.type === "checkbox" || field.type === "toggle") return val === "true";
  if (isMultiChoiceFieldType(field.type) || isMultiMediaFieldType(field.type)) {
    return parseStringArray(val).length > 0;
  }
  if (field.type === "repeatable_group") {
    return parseRepeatableRows(val).length > 0;
  }
  if (field.type === "dependent_select") {
    try {
      const parsed = JSON.parse(val) as { parent?: string; child?: string };
      return Boolean(parsed?.parent && parsed?.child);
    } catch {
      return false;
    }
  }
  return true;
}

export function evaluateFieldCondition(
  field: CustomizationField,
  valuesById: Record<string, string>,
  allFields: CustomizationField[],
): boolean {
  if (field.enabled === false) return false;
  if (!field.condition?.fieldKey) return true;

  const targetField = allFields.find(
    (f) => f.key === field.condition?.fieldKey || f.id === field.condition?.fieldKey,
  );
  if (!targetField) return true;

  const targetVal = valuesById[targetField.id] ?? "";
  const targetFilled = isFieldValueFilled(targetField, targetVal);
  const expected = (field.condition.value ?? "").trim().toLowerCase();
  const actualLower = targetVal.trim().toLowerCase();

  switch (field.condition.operator) {
    case "not_empty":
      return targetFilled;
    case "equals":
      return actualLower === expected;
    case "not_equals":
      return actualLower !== expected;
    case "contains":
      return actualLower.includes(expected);
    default:
      return true;
  }
}

export function computeFieldPriceDelta(field: CustomizationField, rawValue: string | undefined): number {
  if (field.enabled === false) return 0;
  const filled = isFieldValueFilled(field, rawValue);
  if (!filled) return 0;

  let total = field.additionalPriceInr ?? 0;
  const options = field.options ?? [];
  if (options.length > 0 && isChoiceFieldType(field.type)) {
    if (isMultiChoiceFieldType(field.type)) {
      const selected = parseStringArray(rawValue);
      for (const item of selected) {
        const opt = options.find(
          (o) => (o.value === item || o.label === item) && o.inStock !== false,
        );
        if (opt?.priceDeltaInr) total += opt.priceDeltaInr;
      }
    } else if (field.type === "dependent_select") {
      try {
        const parsed = JSON.parse(rawValue ?? "{}") as { parent?: string; child?: string };
        const opt = options.find(
          (o) =>
            (o.value === parsed.child || o.label === parsed.child) &&
            (!parsed.parent || o.parentValue === parsed.parent) &&
            o.inStock !== false,
        );
        if (opt?.priceDeltaInr) total += opt.priceDeltaInr;
      } catch {
        // ignore invalid json
      }
    } else {
      const opt = options.find(
        (o) => (o.value === rawValue || o.label === rawValue) && o.inStock !== false,
      );
      if (opt?.priceDeltaInr) total += opt.priceDeltaInr;
    }
  }
  return total;
}

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateDynamicField(
  field: CustomizationField,
  rawValue: string | undefined,
): string | null {
  const errFallback = (msg: string) => field.customErrorMessage?.trim() || msg;
  const val = (rawValue ?? "").trim();
  const filled = isFieldValueFilled(field, rawValue);

  if (field.required && !filled) {
    if (field.type === "checkbox" || field.type === "toggle") {
      return errFallback(`Please enable "${field.label}" to continue.`);
    }
    return errFallback(`Please complete "${field.label}" before adding to cart.`);
  }
  if (!filled) return null;

  if (isMultiChoiceFieldType(field.type) || isMultiMediaFieldType(field.type)) {
    const items = parseStringArray(val);
    if (field.minLimit && items.length < field.minLimit) {
      return errFallback(`Please select/upload at least ${field.minLimit} item(s) for "${field.label}".`);
    }
    if (field.maxLimit && items.length > field.maxLimit) {
      return errFallback(`At most ${field.maxLimit} item(s) allowed for "${field.label}".`);
    }
    return null;
  }

  if (field.type === "repeatable_group") {
    const rows = parseRepeatableRows(val);
    if (field.minLimit && rows.length < field.minLimit) {
      return errFallback(`Add at least ${field.minLimit} entry in "${field.label}".`);
    }
    for (let i = 0; i < rows.length; i += 1) {
      for (const sub of field.subFields ?? []) {
        if (sub.required && !(rows[i][sub.key] ?? "").trim()) {
          return errFallback(`Fill in "${sub.label}" in row ${i + 1} of "${field.label}".`);
        }
      }
    }
    return null;
  }

  if (field.type === "number" || field.type === "range") {
    const num = Number(val);
    if (!Number.isFinite(num)) return errFallback(`Enter a valid number for "${field.label}".`);
    if (field.minLimit !== undefined && num < field.minLimit) {
      return errFallback(`"${field.label}" must be at least ${field.minLimit}.`);
    }
    if (field.maxLimit !== undefined && num > field.maxLimit) {
      return errFallback(`"${field.label}" must be ${field.maxLimit} or less.`);
    }
    return null;
  }

  if (field.type === "email" && !SIMPLE_EMAIL_RE.test(val)) {
    return errFallback(`Enter a valid email address for "${field.label}".`);
  }

  if (field.type === "phone" && val.replace(/\D/g, "").length < 7) {
    return errFallback(`Enter a valid phone number for "${field.label}".`);
  }

  if (field.type === "url") {
    try {
      const parsed = new URL(/^https?:\/\//i.test(val) ? val : `https://${val}`);
      if (!parsed.hostname.includes(".")) throw new Error("invalid");
    } catch {
      return errFallback(`Enter a valid link URL for "${field.label}".`);
    }
  }

  if (field.type === "text" || field.type === "textarea") {
    if (field.minLimit !== undefined && val.length < field.minLimit) {
      return errFallback(`"${field.label}" requires at least ${field.minLimit} characters.`);
    }
    if (field.maxLimit !== undefined && val.length > field.maxLimit) {
      return errFallback(`"${field.label}" must be at most ${field.maxLimit} characters.`);
    }
  }

  if (field.validation?.pattern) {
    try {
      const re = new RegExp(field.validation.pattern);
      if (!re.test(val)) {
        return errFallback(`"${field.label}" does not match the required format.`);
      }
    } catch {
      // ignore invalid admin regex safely
    }
  }

  return null;
}

export function formatDynamicFieldDisplay(
  field: CustomizationField,
  rawValue: string | undefined,
): string {
  if (!rawValue) return "";
  if (field.type === "checkbox" || field.type === "toggle") {
    return rawValue === "true" ? "Yes" : "No";
  }
  if (field.type === "dependent_select") {
    try {
      const parsed = JSON.parse(rawValue) as { parent?: string; child?: string };
      return [parsed.parent, parsed.child].filter(Boolean).join(" → ");
    } catch {
      return rawValue;
    }
  }
  if (isMultiChoiceFieldType(field.type)) {
    return parseStringArray(rawValue).join(", ");
  }
  if (isMultiMediaFieldType(field.type)) {
    const urls = parseStringArray(rawValue);
    return `${urls.length} file${urls.length === 1 ? "" : "s"} uploaded`;
  }
  if (field.type === "repeatable_group") {
    const rows = parseRepeatableRows(rawValue);
    return rows
      .map((row, idx) => {
        const vals = Object.values(row).filter(Boolean).join(" / ");
        return `#${idx + 1}: ${vals}`;
      })
      .join(" | ");
  }
  return rawValue;
}

export type SubmittedCustomFieldEntry = {
  id?: string;
  key?: string;
  label: string;
  type: string;
  value: string;
  displayValue?: string;
  showInPreview?: boolean;
  showInCart?: boolean;
  showInOrderDetails?: boolean;
};

/** Parse `personalization.customFields` safely across Cart, Checkout & Admin Orders. */
export function parseSubmittedCustomFields(raw: unknown): SubmittedCustomFieldEntry[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is SubmittedCustomFieldEntry =>
        Boolean(
          e &&
            typeof e === "object" &&
            typeof (e as { label?: unknown }).label === "string" &&
            typeof (e as { value?: unknown }).value === "string",
        ),
    );
  } catch {
    return [];
  }
}
