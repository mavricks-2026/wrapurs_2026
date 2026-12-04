"use client";

import { useState } from "react";
import {
  createConfigFromPreset,
  DEFAULT_LIGHT_OPTIONS,
  GIFT_WRAP_PRICE_INR,
  normalizeRequirementsList,
  PERSONALIZATION_PRESETS,
  PREDEFINED_FRAME_SIZES,
  PREDEFINED_LIGHT_CHOICES,
  PREDEFINED_PRODUCT_COLORS,
  summarizeCustomizationConfig,
  type CustomizationField,
  type CustomizationFieldType,
  type ProductColorOption,
  type ProductCustomizationConfig,
  type ProductLightConfig,
  type ProductLightOption,
  type ProductSizeOption,
} from "@/config/personalization";

const fieldClasses =
  "rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13px] text-plum outline-none focus:border-brand";

export function CustomizationBuilder({
  value,
  onChange,
}: {
  value: ProductCustomizationConfig;
  onChange: (next: ProductCustomizationConfig) => void;
}) {
  const badges = summarizeCustomizationConfig(value);
  const requirements = value.requirements ?? [];
  const rows = requirements.length > 0 ? requirements : [""];
  const customFields = value.fields ?? [];
  const productColors = value.colors ?? [];
  const productSizes = value.sizes ?? [];
  const lightConfig: ProductLightConfig = value.light ?? {
    enabled: false,
    label: "Add LED light",
    options: [],
  };
  const [newColorName, setNewColorName] = useState("");
  const [newColorHex, setNewColorHex] = useState("#B96CB4");
  const [newSizeLabel, setNewSizeLabel] = useState("");
  const [newSizeDelta, setNewSizeDelta] = useState("");
  const [newLightLabel, setNewLightLabel] = useState("");
  const [newLightDelta, setNewLightDelta] = useState("");

  function clampDelta(raw: string): number {
    if (!raw.trim()) return 0;
    const num = Math.round(Number(raw) || 0);
    return Math.max(0, Math.min(100_000, num));
  }

  function togglePredefinedSize(preset: ProductSizeOption) {
    const exists = productSizes.some(
      (s) => s.label.toLowerCase() === preset.label.toLowerCase(),
    );
    const next = exists
      ? productSizes.filter((s) => s.label.toLowerCase() !== preset.label.toLowerCase())
      : [...productSizes, { label: preset.label, priceDeltaInr: preset.priceDeltaInr ?? 0, inStock: true }];
    onChange({ ...value, sizes: next });
  }

  function addCustomSize() {
    const cleanLabel = newSizeLabel.trim().slice(0, 60);
    if (!cleanLabel) return;
    const exists = productSizes.some(
      (s) => s.label.toLowerCase() === cleanLabel.toLowerCase(),
    );
    if (exists) return;
    onChange({
      ...value,
      sizes: [
        ...productSizes,
        { label: cleanLabel, priceDeltaInr: clampDelta(newSizeDelta), inStock: true },
      ],
    });
    setNewSizeLabel("");
    setNewSizeDelta("");
  }

  function updateSize(idx: number, patch: Partial<ProductSizeOption>) {
    const next = productSizes.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...value, sizes: next });
  }

  function removeSize(idx: number) {
    const next = productSizes.filter((_, i) => i !== idx);
    onChange({ ...value, sizes: next });
  }

  function updateLightConfig(patch: Partial<ProductLightConfig>) {
    onChange({
      ...value,
      light: {
        ...lightConfig,
        ...patch,
      },
    });
  }

  function togglePredefinedLight(preset: ProductLightOption) {
    const current = lightConfig.options ?? [];
    const exists = current.some(
      (o) => o.label.toLowerCase() === preset.label.toLowerCase(),
    );
    const next = exists
      ? current.filter((o) => o.label.toLowerCase() !== preset.label.toLowerCase())
      : [...current, { label: preset.label, priceDeltaInr: preset.priceDeltaInr ?? 0, inStock: true }];
    updateLightConfig({ enabled: true, options: next });
  }

  function addCustomLightOption() {
    const cleanLabel = newLightLabel.trim().slice(0, 60);
    if (!cleanLabel) return;
    const current = lightConfig.options ?? [];
    const exists = current.some(
      (o) => o.label.toLowerCase() === cleanLabel.toLowerCase(),
    );
    if (exists) return;
    updateLightConfig({
      enabled: true,
      options: [
        ...current,
        { label: cleanLabel, priceDeltaInr: clampDelta(newLightDelta), inStock: true },
      ],
    });
    setNewLightLabel("");
    setNewLightDelta("");
  }

  function updateLightOption(idx: number, patch: Partial<ProductLightOption>) {
    const next = (lightConfig.options ?? []).map((o, i) => (i === idx ? { ...o, ...patch } : o));
    updateLightConfig({ options: next });
  }

  function removeLightOption(idx: number) {
    const next = (lightConfig.options ?? []).filter((_, i) => i !== idx);
    updateLightConfig({ options: next });
  }

  function togglePredefinedColor(preset: ProductColorOption) {
    const exists = productColors.some(
      (c) => c.name.toLowerCase() === preset.name.toLowerCase(),
    );
    const next = exists
      ? productColors.filter((c) => c.name.toLowerCase() !== preset.name.toLowerCase())
      : [...productColors, { ...preset, inStock: true }];
    onChange({ ...value, colors: next });
  }

  function addCustomColor() {
    const cleanName = newColorName.trim().slice(0, 40);
    if (!cleanName) return;
    const exists = productColors.some(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase(),
    );
    if (exists) return;
    onChange({
      ...value,
      colors: [...productColors, { name: cleanName, hex: newColorHex, inStock: true }],
    });
    setNewColorName("");
  }

  function updateColor(idx: number, patch: Partial<ProductColorOption>) {
    const next = productColors.map((c, i) => (i === idx ? { ...c, ...patch } : c));
    onChange({ ...value, colors: next });
  }

  function removeColor(idx: number) {
    const next = productColors.filter((_, i) => i !== idx);
    onChange({ ...value, colors: next });
  }

  function updateRequirements(nextRows: string[]) {
    onChange({
      ...value,
      requirements: nextRows,
    });
  }

  function addCustomField(type: CustomizationFieldType) {
    const nextIdx = customFields.filter((f) => f.type === type).length + 1;
    const newField: CustomizationField =
      type === "photo"
        ? {
            id: `photo-${Date.now().toString(36)}-${nextIdx}`,
            type: "photo",
            label: `UPLOAD PHOTO ${nextIdx}`,
            required: true,
            info: "Max file size: 10 MB · Permitted file types: jpg, jpeg, png, webp, heic",
          }
        : {
            id: `text-${Date.now().toString(36)}-${nextIdx}`,
            type: "text",
            label: `ENTER NAME ${nextIdx}`,
            required: true,
            maxLength: 40,
            placeholder: "Enter name",
          };

    onChange({
      ...value,
      preset: "custom",
      // Auto-turn off legacy single photo/text when switching to separate custom slots
      ...(customFields.length === 0
        ? {
            photo: { ...value.photo, enabled: false, required: false },
            text: { ...value.text, enabled: false, required: false },
          }
        : {}),
      fields: [...customFields, newField],
    });
  }

  function updateCustomField(idx: number, patch: Partial<CustomizationField>) {
    const next = customFields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChange({ ...value, preset: "custom", fields: next });
  }

  function removeCustomField(idx: number) {
    const next = customFields.filter((_, i) => i !== idx);
    onChange({ ...value, preset: "custom", fields: next });
  }

  function moveCustomField(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= customFields.length) return;
    const next = [...customFields];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange({ ...value, preset: "custom", fields: next });
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Quick 1-click Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
          Quick presets:
        </span>
        {PERSONALIZATION_PRESETS.map((preset) => {
          const isActive = value.preset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.summary}
              onClick={() =>
                onChange({
                  ...createConfigFromPreset(preset.id),
                  requirements: value.requirements ?? [],
                  colors: value.colors ?? [],
                  sizes: value.sizes ?? [],
                  light: value.light,
                })
              }
              className={`rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                isActive
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-white text-plum hover:border-brand hover:text-brand"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] bg-section/70 px-3 py-2 text-[12px]">
        <span className="font-bold text-plum">Customer will see:</span>
        {badges.length > 0 ? (
          badges.map((badge) => (
            <span
              key={badge}
              className="rounded-full border border-line bg-white px-2.5 py-0.5 font-semibold text-brand-dark"
            >
              {badge}
            </span>
          ))
        ) : (
          <span className="font-semibold text-plum-muted">
            No custom inputs (direct Add to Cart)
          </span>
        )}
      </div>

      {/* Numbered Customer Requirements List */}
      <div className="flex flex-col gap-2 rounded-[12px] border border-brand/25 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="block text-[13.5px] font-bold text-plum">
              Requirements Checklist (Optional — shown on product page)
            </span>
            <span className="text-[11.5px] text-plum-muted">
              List what buyers need to prepare (e.g. 1. TWO CLEAR EYE IMAGE, 2. TWO NAME). Press Enter to add the next item.
            </span>
          </div>
          {rows.length < 15 ? (
            <button
              type="button"
              onClick={() => updateRequirements([...rows, ""])}
              className="rounded-full border border-brand px-3 py-1 text-[12px] font-bold text-brand hover:bg-section"
            >
              + Add Requirement
            </button>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          {rows.map((req, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-right font-mono text-[12.5px] font-bold text-brand-dark">
                {idx + 1}.
              </span>
              <input
                type="text"
                value={req}
                maxLength={160}
                placeholder={
                  idx === 0
                    ? "e.g. TWO CLEAR EYE IMAGE"
                    : idx === 1
                      ? "e.g. TWO NAME"
                      : "Enter requirement…"
                }
                onChange={(e) => {
                  const next = [...rows];
                  next[idx] = e.target.value;
                  updateRequirements(next);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (rows.length < 15) {
                      const next = [...rows];
                      next.splice(idx + 1, 0, "");
                      updateRequirements(next);
                    }
                  }
                }}
                onPaste={(e) => {
                  const text = e.clipboardData.getData("text");
                  if (!text.includes("\n")) return;
                  e.preventDefault();
                  const pasted = normalizeRequirementsList(text);
                  if (pasted.length === 0) return;
                  const before = rows.slice(0, idx).filter((r) => r.trim().length > 0);
                  const after = rows.slice(idx + 1).filter((r) => r.trim().length > 0);
                  updateRequirements([...before, ...pasted, ...after].slice(0, 15));
                }}
                className={`${fieldClasses} flex-1`}
              />
              {rows.length > 1 || req.trim() ? (
                <button
                  type="button"
                  aria-label={`Remove requirement ${idx + 1}`}
                  onClick={() => {
                    const next = rows.filter((_, i) => i !== idx);
                    updateRequirements(next);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-[14px] font-bold text-plum-muted hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  ×
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Separate Custom Photo & Text Fields Builder */}
      <div className="flex flex-col gap-2.5 rounded-[12px] border border-brand/25 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="block text-[13.5px] font-bold text-plum">
              Separate Upload &amp; Name Input Fields ({customFields.length})
            </span>
            <span className="text-[11.5px] text-plum-muted">
              Create individual labeled boxes (e.g. UPLOAD EYE PHOTO 1, UPLOAD EYE PHOTO 2, ENTER NAME 1, ENTER NAME 2).
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => addCustomField("photo")}
              disabled={customFields.length >= 15}
              className="rounded-full border border-brand px-3 py-1 text-[12px] font-bold text-brand hover:bg-section disabled:opacity-50"
            >
              + Add Photo Upload
            </button>
            <button
              type="button"
              onClick={() => addCustomField("text")}
              disabled={customFields.length >= 15}
              className="rounded-full border border-brand px-3 py-1 text-[12px] font-bold text-brand hover:bg-section disabled:opacity-50"
            >
              + Add Name / Text
            </button>
          </div>
        </div>

        {customFields.length > 0 ? (
          <div className="flex flex-col gap-2">
            {customFields.map((field, idx) => (
              <div
                key={field.id}
                className="flex flex-col gap-2 rounded-[10px] border border-line bg-surface/50 p-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-brand/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-brand-dark">
                    {field.type === "photo" ? "Photo Upload" : "Text Input"}
                  </span>
                  <input
                    type="text"
                    value={field.label}
                    maxLength={80}
                    placeholder={field.type === "photo" ? "UPLOAD EYE PHOTO 1" : "ENTER NAME 1"}
                    onChange={(e) => updateCustomField(idx, { label: e.target.value })}
                    className={`${fieldClasses} min-w-[180px] flex-1 font-semibold`}
                  />
                  <label className="flex cursor-pointer items-center gap-1 text-[12px] font-semibold text-brand-dark">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateCustomField(idx, { required: e.target.checked })}
                    />
                    Required *
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Move up"
                      disabled={idx === 0}
                      onClick={() => moveCustomField(idx, -1)}
                      className="rounded border border-line bg-white px-1.5 py-0.5 text-[11px] text-plum disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      disabled={idx === customFields.length - 1}
                      onClick={() => moveCustomField(idx, 1)}
                      className="rounded border border-line bg-white px-1.5 py-0.5 text-[11px] text-plum disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${field.label}`}
                      onClick={() => removeCustomField(idx)}
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white text-[13px] font-bold text-plum-muted hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                    >
                      ×
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={field.info ?? ""}
                    maxLength={200}
                    placeholder="Tooltip info (i) e.g. Max 10 MB, JPG/PNG"
                    onChange={(e) => updateCustomField(idx, { info: e.target.value })}
                    className={fieldClasses}
                  />
                  {field.type === "text" ? (
                    <input
                      type="text"
                      value={field.placeholder ?? ""}
                      maxLength={100}
                      placeholder="Placeholder (e.g. Enter name)"
                      onChange={(e) => updateCustomField(idx, { placeholder: e.target.value })}
                      className={fieldClasses}
                    />
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-plum-muted">
            No custom separate slots added — using standard Photo/Text controls below (or click <strong>2 Photos + 2 Names</strong> preset above).
          </p>
        )}
      </div>

      {/* Individual Input Toggles */}
      <div className="grid gap-3 md:grid-cols-2">
        {/* 1. Photo upload */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
              <input
                type="checkbox"
                checked={value.photo.enabled}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    photo: {
                      ...value.photo,
                      enabled: e.target.checked,
                      required: e.target.checked ? value.photo.required : false,
                    },
                  })
                }
              />
              Photo Upload
            </label>
            {value.photo.enabled ? (
              <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-brand-dark">
                <input
                  type="checkbox"
                  checked={value.photo.required}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      photo: { ...value.photo, required: e.target.checked },
                    })
                  }
                />
                Required
              </label>
            ) : null}
          </div>

          {value.photo.enabled ? (
            <div className="flex flex-col gap-2 border-t border-line/60 pt-2">
              <div className="flex items-center gap-2">
                <label className="text-[12px] font-semibold text-plum-muted">
                  Max photos (1–20):
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={value.photo.maxFiles}
                  onChange={(e) => {
                    const num = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                    onChange({
                      ...value,
                      preset: "custom",
                      photo: { ...value.photo, maxFiles: num },
                    });
                  }}
                  className={`${fieldClasses} w-20`}
                />
              </div>
              <input
                type="text"
                value={value.photo.label}
                maxLength={80}
                placeholder="Prompt label (e.g. Upload your photos)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    photo: { ...value.photo, label: e.target.value },
                  })
                }
                className={fieldClasses}
              />
              <input
                type="text"
                value={value.photo.hint}
                maxLength={120}
                placeholder="Helper tip (e.g. Clear portrait recommended)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    photo: { ...value.photo, hint: e.target.value },
                  })
                }
                className={fieldClasses}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Disabled — e.g. for Name Bracelets or ready-made items.
            </p>
          )}
        </div>

        {/* 2. Name / Text input */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
              <input
                type="checkbox"
                checked={value.text.enabled}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    text: {
                      ...value.text,
                      enabled: e.target.checked,
                      required: e.target.checked ? value.text.required : false,
                    },
                  })
                }
              />
              Name / Engraved Text
            </label>
            {value.text.enabled ? (
              <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-brand-dark">
                <input
                  type="checkbox"
                  checked={value.text.required}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      text: { ...value.text, required: e.target.checked },
                    })
                  }
                />
                Required
              </label>
            ) : null}
          </div>

          {value.text.enabled ? (
            <div className="flex flex-col gap-2 border-t border-line/60 pt-2">
              <div className="flex items-center gap-2">
                <label className="text-[12px] font-semibold text-plum-muted">
                  Max characters:
                </label>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={value.text.maxLength}
                  onChange={(e) => {
                    const num = Math.max(5, Math.min(200, Number(e.target.value) || 24));
                    onChange({
                      ...value,
                      preset: "custom",
                      text: { ...value.text, maxLength: num },
                    });
                  }}
                  className={`${fieldClasses} w-20`}
                />
              </div>
              <input
                type="text"
                value={value.text.label}
                maxLength={80}
                placeholder="Label (e.g. Name to engrave)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    text: { ...value.text, label: e.target.value },
                  })
                }
                className={fieldClasses}
              />
              <input
                type="text"
                value={value.text.placeholder}
                maxLength={100}
                placeholder="Example placeholder"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    text: { ...value.text, placeholder: e.target.value },
                  })
                }
                className={fieldClasses}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Disabled — customer will not be asked for engraving or custom text.
            </p>
          )}
        </div>

        {/* 3. Music / Song choice */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
              <input
                type="checkbox"
                checked={value.music.enabled}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    music: {
                      ...value.music,
                      enabled: e.target.checked,
                      required: e.target.checked ? value.music.required : false,
                    },
                  })
                }
              />
              Music / Song / Audio
            </label>
            {value.music.enabled ? (
              <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-brand-dark">
                <input
                  type="checkbox"
                  checked={value.music.required}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      music: { ...value.music, required: e.target.checked },
                    })
                  }
                />
                Required
              </label>
            ) : null}
          </div>

          {value.music.enabled ? (
            <div className="flex flex-col gap-2 border-t border-line/60 pt-2">
              <label className="flex cursor-pointer items-center gap-2 text-[12px] font-semibold text-plum">
                <input
                  type="checkbox"
                  checked={value.music.allowAudioUpload}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      music: { ...value.music, allowAudioUpload: e.target.checked },
                    })
                  }
                />
                Also allow audio / voice file upload (MP3 / M4A / WAV)
              </label>
              <input
                type="text"
                value={value.music.label}
                maxLength={80}
                placeholder="Label (e.g. Song name or Spotify link)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    music: { ...value.music, label: e.target.value },
                  })
                }
                className={fieldClasses}
              />
              <input
                type="text"
                value={value.music.placeholder}
                maxLength={100}
                placeholder="Example placeholder"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    music: { ...value.music, placeholder: e.target.value },
                  })
                }
                className={fieldClasses}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Enable for Spotify plaques, musical frames, or voice-note keepsakes.
            </p>
          )}
        </div>

        {/* 4. Notes */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
            <input
              type="checkbox"
              checked={value.notes.enabled}
              onChange={(e) =>
                onChange({
                  ...value,
                  preset: "custom",
                  notes: { ...value.notes, enabled: e.target.checked },
                })
              }
            />
            Special Layout / Gift Notes (optional box)
          </label>
          {value.notes.enabled ? (
            <div className="border-t border-line/60 pt-2">
              <input
                type="text"
                value={value.notes.label}
                maxLength={80}
                placeholder="Notes field label"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    notes: { ...value.notes, label: e.target.value },
                  })
                }
                className={`${fieldClasses} w-full`}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Disabled — keeps the form clean with no extra notes box.
            </p>
          )}
        </div>
      </div>

      {/* Product Color Swatches (Predefined + Custom) */}
      <div className="flex flex-col gap-2.5 rounded-[12px] border border-brand/25 bg-white p-3">
        <div>
          <span className="block text-[13.5px] font-bold text-plum">
            Product Colors (Optional — {productColors.length} selected)
          </span>
          <span className="text-[11.5px] text-plum-muted">
            Click predefined colors below or add a custom color so buyers can pick a color on the product page.
          </span>
        </div>

        {/* Predefined quick palette */}
        <div className="flex flex-wrap gap-1.5">
          {PREDEFINED_PRODUCT_COLORS.map((preset) => {
            const active = productColors.some(
              (c) => c.name.toLowerCase() === preset.name.toLowerCase(),
            );
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => togglePredefinedColor(preset)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                  active
                    ? "border-brand bg-brand/10 text-brand-dark"
                    : "border-line bg-surface/60 text-plum hover:border-brand"
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                  style={{ backgroundColor: preset.hex }}
                />
                <span>{preset.name}</span>
                {active ? <span className="text-[11px] font-bold">✓</span> : null}
              </button>
            );
          })}
        </div>

        {/* Custom color adder */}
        <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-2">
          <input
            type="color"
            value={newColorHex}
            onChange={(e) => setNewColorHex(e.target.value)}
            aria-label="Pick custom color"
            className="h-9 w-10 cursor-pointer rounded-[8px] border border-line bg-white p-0.5"
          />
          <input
            type="text"
            value={newColorName}
            maxLength={40}
            onChange={(e) => setNewColorName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomColor();
              }
            }}
            placeholder="Custom color name (e.g. Sage Green)"
            className={`${fieldClasses} min-w-[180px] flex-1`}
          />
          <button
            type="button"
            disabled={!newColorName.trim() || productColors.length >= 20}
            onClick={addCustomColor}
            className="rounded-full border border-brand px-3.5 py-1.5 text-[12px] font-bold text-brand hover:bg-section disabled:opacity-50"
          >
            + Add Custom Color
          </button>
        </div>

        {/* Selected colors management */}
        {productColors.length > 0 ? (
          <div className="flex flex-wrap gap-2 border-t border-line/60 pt-2">
            {productColors.map((color, idx) => (
              <div
                key={`${color.name}-${idx}`}
                className="flex items-center gap-2 rounded-full border border-line bg-surface/70 py-1 pl-2 pr-2.5 text-[12px]"
              >
                <input
                  type="color"
                  value={color.hex}
                  onChange={(e) => updateColor(idx, { hex: e.target.value })}
                  aria-label={`${color.name} swatch`}
                  className="h-5 w-5 cursor-pointer rounded-full border-0 bg-transparent p-0"
                />
                <span className="font-semibold text-plum">{color.name}</span>
                <label className="flex cursor-pointer items-center gap-1 text-[11px] text-plum-muted">
                  <input
                    type="checkbox"
                    checked={color.inStock !== false}
                    onChange={(e) => updateColor(idx, { inStock: e.target.checked })}
                  />
                  In stock
                </label>
                <button
                  type="button"
                  aria-label={`Remove ${color.name}`}
                  onClick={() => removeColor(idx)}
                  className="text-[13px] font-bold text-plum-muted hover:text-red-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Frame Sizes & LED Light Options (Admin Choice) */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-brand/25 bg-white p-3">
        <div>
          <span className="block text-[13.5px] font-bold text-plum">
            Frame Sizes &amp; Lights (Optional — {productSizes.length} size
            {productSizes.length === 1 ? "" : "s"}
            {lightConfig.enabled ? " · Light Enabled" : ""})
          </span>
          <span className="text-[11.5px] text-plum-muted">
            Add frame sizes (with optional extra price ₹) and choose whether customers can select LED light options.
          </span>
        </div>

        {/* Predefined Sizes quick picker */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] font-bold text-plum">Frame Sizes:</span>
          <div className="flex flex-wrap gap-1.5">
            {PREDEFINED_FRAME_SIZES.map((preset) => {
              const active = productSizes.some(
                (s) => s.label.toLowerCase() === preset.label.toLowerCase(),
              );
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => togglePredefinedSize(preset)}
                  className={`inline-flex items-center gap-1 rounded-[10px] border px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                    active
                      ? "border-brand bg-brand/10 text-brand-dark"
                      : "border-line bg-surface/60 text-plum hover:border-brand"
                  }`}
                >
                  <span>{preset.label}</span>
                  {active ? <span className="text-[11px] font-bold">✓</span> : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Size input */}
        <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-2">
          <input
            type="text"
            value={newSizeLabel}
            maxLength={60}
            onChange={(e) => setNewSizeLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSize();
              }
            }}
            placeholder="Custom size (e.g. 18 x 12 Inch (4 Partitions))"
            className={`${fieldClasses} min-w-[200px] flex-1`}
          />
          <input
            type="number"
            min={0}
            max={100000}
            value={newSizeDelta}
            onChange={(e) => setNewSizeDelta(e.target.value)}
            placeholder="+ ₹ extra (0)"
            aria-label="Extra price for size in rupees"
            className={`${fieldClasses} w-32`}
          />
          <button
            type="button"
            disabled={!newSizeLabel.trim() || productSizes.length >= 20}
            onClick={addCustomSize}
            className="rounded-full border border-brand px-3.5 py-1.5 text-[12px] font-bold text-brand hover:bg-section disabled:opacity-50"
          >
            + Add Size
          </button>
        </div>

        {/* Active Sizes list */}
        {productSizes.length > 0 ? (
          <div className="flex flex-col gap-1.5 border-t border-line/60 pt-2">
            {productSizes.map((size, idx) => (
              <div
                key={`${size.label}-${idx}`}
                className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line bg-surface/60 px-2.5 py-1.5 text-[12px]"
              >
                <input
                  type="text"
                  value={size.label}
                  maxLength={60}
                  onChange={(e) => updateSize(idx, { label: e.target.value })}
                  className={`${fieldClasses} min-w-[170px] flex-1 py-1 text-[12.5px] font-semibold`}
                />
                <label className="flex items-center gap-1 text-[11.5px] font-semibold text-plum-muted">
                  <span>+ ₹</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={size.priceDeltaInr ?? 0}
                    onChange={(e) =>
                      updateSize(idx, { priceDeltaInr: clampDelta(e.target.value) })
                    }
                    className={`${fieldClasses} w-20 py-1 text-[12px]`}
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-1 text-[11px] text-plum-muted">
                  <input
                    type="checkbox"
                    checked={size.inStock !== false}
                    onChange={(e) => updateSize(idx, { inStock: e.target.checked })}
                  />
                  In stock
                </label>
                <button
                  type="button"
                  aria-label={`Remove ${size.label}`}
                  onClick={() => removeSize(idx)}
                  className="text-[14px] font-bold text-plum-muted hover:text-red-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {/* LED Light toggle + options */}
        <div className="flex flex-col gap-2 border-t border-line pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-bold text-plum">
              <input
                type="checkbox"
                checked={lightConfig.enabled}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  updateLightConfig({
                    enabled,
                    label: lightConfig.label || "Add LED light",
                    options:
                      enabled && lightConfig.options.length === 0
                        ? DEFAULT_LIGHT_OPTIONS.map((o) => ({ ...o }))
                        : lightConfig.options,
                  });
                }}
              />
              Enable &ldquo;Add LED light&rdquo; / Light selector
            </label>
            {lightConfig.enabled ? (
              <input
                type="text"
                value={lightConfig.label ?? "Add LED light"}
                maxLength={60}
                onChange={(e) => updateLightConfig({ label: e.target.value })}
                placeholder="Selector label (e.g. Add LED light)"
                className={`${fieldClasses} w-48 py-1 text-[12px]`}
              />
            ) : null}
          </div>

          {lightConfig.enabled ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {PREDEFINED_LIGHT_CHOICES.map((preset) => {
                  const active = (lightConfig.options ?? []).some(
                    (o) => o.label.toLowerCase() === preset.label.toLowerCase(),
                  );
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => togglePredefinedLight(preset)}
                      className={`inline-flex items-center gap-1 rounded-[10px] border px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                        active
                          ? "border-brand bg-brand/10 text-brand-dark"
                          : "border-line bg-surface/60 text-plum hover:border-brand"
                      }`}
                    >
                      <span>{preset.label}</span>
                      {active ? <span className="text-[11px] font-bold">✓</span> : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newLightLabel}
                  maxLength={60}
                  onChange={(e) => setNewLightLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomLightOption();
                    }
                  }}
                  placeholder="Custom light choice (e.g. Golden Fairy LED)"
                  className={`${fieldClasses} min-w-[200px] flex-1`}
                />
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={newLightDelta}
                  onChange={(e) => setNewLightDelta(e.target.value)}
                  placeholder="+ ₹ extra (0)"
                  aria-label="Extra price for light option in rupees"
                  className={`${fieldClasses} w-32`}
                />
                <button
                  type="button"
                  disabled={!newLightLabel.trim() || lightConfig.options.length >= 12}
                  onClick={addCustomLightOption}
                  className="rounded-full border border-brand px-3.5 py-1.5 text-[12px] font-bold text-brand hover:bg-section disabled:opacity-50"
                >
                  + Add Light
                </button>
              </div>

              {lightConfig.options.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {lightConfig.options.map((opt, idx) => (
                    <div
                      key={`${opt.label}-${idx}`}
                      className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line bg-surface/60 px-2.5 py-1.5 text-[12px]"
                    >
                      <input
                        type="text"
                        value={opt.label}
                        maxLength={60}
                        onChange={(e) => updateLightOption(idx, { label: e.target.value })}
                        className={`${fieldClasses} min-w-[150px] flex-1 py-1 text-[12.5px] font-semibold`}
                      />
                      <label className="flex items-center gap-1 text-[11.5px] font-semibold text-plum-muted">
                        <span>+ ₹</span>
                        <input
                          type="number"
                          min={0}
                          max={100000}
                          value={opt.priceDeltaInr ?? 0}
                          onChange={(e) =>
                            updateLightOption(idx, { priceDeltaInr: clampDelta(e.target.value) })
                          }
                          className={`${fieldClasses} w-20 py-1 text-[12px]`}
                        />
                      </label>
                      <label className="flex cursor-pointer items-center gap-1 text-[11px] text-plum-muted">
                        <input
                          type="checkbox"
                          checked={opt.inStock !== false}
                          onChange={(e) => updateLightOption(idx, { inStock: e.target.checked })}
                        />
                        In stock
                      </label>
                      <button
                        type="button"
                        aria-label={`Remove ${opt.label}`}
                        onClick={() => removeLightOption(idx)}
                        className="text-[14px] font-bold text-plum-muted hover:text-red-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {/* Gift Wrap & Gift Message Toggles */}
      <div className="flex flex-wrap items-center gap-4 rounded-[12px] border border-line bg-white p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] font-bold text-plum">
            <input
              type="checkbox"
              checked={value.giftWrap?.enabled ?? true}
              onChange={(e) =>
                onChange({
                  ...value,
                  giftWrap: {
                    enabled: e.target.checked,
                    priceInr: value.giftWrap?.priceInr ?? null,
                  },
                })
              }
            />
            Show &ldquo;Gift Wrap&rdquo; toggle
          </label>
          {(value.giftWrap?.enabled ?? true) ? (
            <label className="flex items-center gap-1.5 text-[12px] font-semibold text-plum-muted">
              <span>Price (₹):</span>
              <input
                type="number"
                min={0}
                max={999}
                value={value.giftWrap?.priceInr ?? ""}
                placeholder={`Default (₹${GIFT_WRAP_PRICE_INR})`}
                onChange={(e) => {
                  const raw = e.target.value;
                  const parsed = raw === "" ? null : Math.min(999, Math.max(0, Math.round(Number(raw) || 0)));
                  onChange({
                    ...value,
                    giftWrap: {
                      enabled: true,
                      priceInr: parsed,
                    },
                  });
                }}
                className={`${fieldClasses} w-32`}
              />
            </label>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[13px] font-bold text-plum">
          <input
            type="checkbox"
            checked={value.giftMessage?.enabled ?? true}
            onChange={(e) =>
              onChange({
                ...value,
                giftMessage: { enabled: e.target.checked },
              })
            }
          />
          Show &ldquo;Gift Message&rdquo; toggle on product page
        </label>
      </div>
    </div>
  );
}
