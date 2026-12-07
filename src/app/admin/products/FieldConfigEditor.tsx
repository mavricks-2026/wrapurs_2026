"use client";

import { useState } from "react";
import {
  CURATED_FONT_OPTIONS,
  FIELD_TYPE_CATALOG,
  isChoiceFieldType,
  slugifyFieldKey,
  type ConditionOperator,
  type CustomizationField,
  type FieldChoiceOption,
  type FieldInputType,
  type RepeatableSubField,
} from "@/config/personalization";

const fieldClasses =
  "rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13px] text-plum outline-none focus:border-brand";

const CATEGORY_LABELS: Record<
  "text_date" | "choices_visual" | "media_canvas" | "structured",
  string
> = {
  text_date: "Text, Contact & Dates",
  choices_visual: "Choices, Colours & Fonts",
  media_canvas: "Media, Files, Cropper & Signature",
  structured: "Structured / Repeatable",
};

const QUICK_ADD_TYPES: { type: FieldInputType; label: string }[] = [
  { type: "image_single", label: "+ Photo Upload" },
  { type: "image_multi", label: "+ Multi-Photo" },
  { type: "text", label: "+ Name / Text" },
  { type: "textarea", label: "+ Long Note" },
  { type: "select", label: "+ Dropdown" },
  { type: "date", label: "+ Date" },
];

export function FieldConfigEditor({
  fields,
  onChange,
  onUploadAsset,
  uploadingKey,
  disableLegacyPhotoText,
}: {
  fields: CustomizationField[];
  onChange: (nextFields: CustomizationField[]) => void;
  onUploadAsset: (file: File, key: string, onSuccess: (url: string) => void) => Promise<void>;
  uploadingKey: string | null;
  disableLegacyPhotoText?: () => void;
}) {
  const [selectedNewType, setSelectedNewType] = useState<FieldInputType>("text");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [newOptLabels, setNewOptLabels] = useState<Record<string, string>>({});
  const [newOptParents, setNewOptParents] = useState<Record<string, string>>({});
  const [newOptPrices, setNewOptPrices] = useState<Record<string, string>>({});
  const [newOptColors, setNewOptColors] = useState<Record<string, string>>({});
  const [newOptImages, setNewOptImages] = useState<Record<string, string>>({});

  function createDefaultField(type: FieldInputType): CustomizationField {
    const meta = FIELD_TYPE_CATALOG.find((m) => m.type === type);
    const idx = fields.length + 1;
    const baseLabel = meta?.label ? `${meta.label} ${idx}` : `Custom Field ${idx}`;
    const id = `${type}-${Date.now().toString(36)}-${idx}`;
    const defaultOptions: FieldChoiceOption[] | undefined =
      type === "font_picker"
        ? CURATED_FONT_OPTIONS.map((f, i) => ({
            id: `font-${i + 1}`,
            label: f.label,
            value: f.value,
            priceDeltaInr: 0,
            inStock: true,
          }))
        : undefined;

    const defaultSubFields: RepeatableSubField[] | undefined =
      type === "repeatable_group"
        ? [
            {
              id: `sub-1-${Date.now().toString(36)}`,
              key: "name",
              label: "Name",
              type: "text",
              placeholder: "Enter name",
              required: true,
            },
            {
              id: `sub-2-${Date.now().toString(36)}`,
              key: "caption",
              label: "Caption",
              type: "text",
              placeholder: "Optional caption",
              required: false,
            },
          ]
        : undefined;

    return {
      id,
      key: slugifyFieldKey(`${type}_${idx}`, `field_${idx}`),
      type,
      label: baseLabel,
      required: true,
      enabled: true,
      sortOrder: fields.length,
      showInPreview: true,
      showInCart: true,
      showInOrderDetails: true,
      ...(meta?.supportsPlaceholder ? { placeholder: meta.example } : {}),
      ...(type === "text" ? { maxLength: 40, maxLimit: 40 } : {}),
      ...(type === "textarea" ? { maxLength: 300, maxLimit: 300 } : {}),
      ...(type === "range" ? { minLimit: 1, maxLimit: 100, defaultValue: "50" } : {}),
      ...(defaultOptions ? { options: defaultOptions } : {}),
      ...(defaultSubFields ? { subFields: defaultSubFields } : {}),
    };
  }

  function addField(type: FieldInputType) {
    if (fields.length >= 30) return;
    if (fields.length === 0) disableLegacyPhotoText?.();
    const created = createDefaultField(type);
    onChange([...fields, created]);
    setExpandedId(created.id);
  }

  function updateField(idx: number, patch: Partial<CustomizationField>) {
    const next = fields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChange(next);
  }

  function removeField(idx: number) {
    const next = fields
      .filter((_, i) => i !== idx)
      .map((f, i) => ({ ...f, sortOrder: i }));
    onChange(next);
  }

  function moveField(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next.map((f, i) => ({ ...f, sortOrder: i })));
  }

  function addChoiceOption(idx: number, field: CustomizationField) {
    const label = (newOptLabels[field.id] ?? "").trim().slice(0, 80);
    if (!label) return;
    const current = field.options ?? [];
    if (current.length >= 100) return;

    const parentValue = (newOptParents[field.id] ?? "").trim().slice(0, 80) || undefined;
    const rawPrice = Number(newOptPrices[field.id] ?? 0);
    const priceDeltaInr = Number.isFinite(rawPrice)
      ? Math.max(0, Math.min(100_000, Math.round(rawPrice)))
      : 0;
    const colorHex = newOptColors[field.id] || undefined;
    const imageUrl = newOptImages[field.id] || undefined;

    const nextOpt: FieldChoiceOption = {
      id: `opt-${Date.now().toString(36)}-${current.length + 1}`,
      label,
      value: label,
      ...(parentValue ? { parentValue } : {}),
      ...(colorHex ? { colorHex } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      priceDeltaInr,
      inStock: true,
    };

    updateField(idx, { options: [...current, nextOpt] });
    setNewOptLabels((p) => ({ ...p, [field.id]: "" }));
    setNewOptPrices((p) => ({ ...p, [field.id]: "" }));
    setNewOptImages((p) => ({ ...p, [field.id]: "" }));
  }

  const categories: ("text_date" | "choices_visual" | "media_canvas" | "structured")[] = [
    "text_date",
    "choices_visual",
    "media_canvas",
    "structured",
  ];

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-brand/25 bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="block text-[13.5px] font-bold text-plum">
            What Buyers Fill / Upload ({fields.length})
          </span>
          <span className="text-[11.5px] text-plum-muted">
            Click a quick button below to ask the customer for a photo, name, note, or choice.
          </span>
        </div>

        {/* Categorized more-types selector + Add button */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={selectedNewType}
            onChange={(e) => setSelectedNewType(e.target.value as FieldInputType)}
            aria-label="Choose specialized input type"
            className={`${fieldClasses} max-w-[210px] text-[12px] font-semibold`}
          >
            {categories.map((cat) => (
              <optgroup key={cat} label={CATEGORY_LABELS[cat]}>
                {FIELD_TYPE_CATALOG.filter((m) => m.category === cat).map((meta) => (
                  <option key={meta.type} value={meta.type}>
                    {meta.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            type="button"
            disabled={fields.length >= 30}
            onClick={() => addField(selectedNewType)}
            className="rounded-full border border-brand bg-white px-3 py-1 text-[12px] font-bold text-brand hover:bg-brand hover:text-white disabled:opacity-50"
          >
            + Add Type
          </button>
        </div>
      </div>

      {/* Quick-add common types */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wide text-plum-muted">
          Quick add:
        </span>
        {QUICK_ADD_TYPES.map((q) => (
          <button
            key={q.type}
            type="button"
            disabled={fields.length >= 30}
            onClick={() => addField(q.type)}
            className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-plum hover:border-brand hover:text-brand disabled:opacity-50"
          >
            {q.label}
          </button>
        ))}
      </div>

      {fields.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          {fields.map((field, idx) => {
            const isExpanded = expandedId === field.id;
            const meta = FIELD_TYPE_CATALOG.find((m) => m.type === field.type);
            const showOptionsEditor = isChoiceFieldType(field.type);
            const siblingFields = fields.filter((other) => other.id !== field.id);

            return (
              <div
                key={field.id}
                className={`flex flex-col gap-2.5 rounded-[12px] border p-3 transition-colors ${
                  field.enabled === false
                    ? "border-line/70 bg-surface/30 opacity-75"
                    : "border-line bg-surface/60"
                }`}
              >
                {/* Primary row */}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex cursor-pointer items-center gap-1 text-[11px] font-bold text-plum-muted">
                    <input
                      type="checkbox"
                      checked={field.enabled !== false}
                      onChange={(e) => updateField(idx, { enabled: e.target.checked })}
                      title="Enable or disable this field"
                    />
                    <span>#{idx + 1}</span>
                  </label>

                  <input
                    type="text"
                    value={field.label}
                    maxLength={80}
                    placeholder="Field label"
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    className={`${fieldClasses} min-w-[160px] flex-1 font-semibold`}
                  />

                  <select
                    value={field.type}
                    onChange={(e) => updateField(idx, { type: e.target.value as FieldInputType })}
                    aria-label="Field type"
                    className={`${fieldClasses} max-w-[190px] text-[12px] font-semibold`}
                  >
                    {categories.map((cat) => (
                      <optgroup key={cat} label={CATEGORY_LABELS[cat]}>
                        {FIELD_TYPE_CATALOG.filter((m) => m.category === cat).map((m) => (
                          <option key={m.type} value={m.type}>
                            {m.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>

                  <label className="flex cursor-pointer items-center gap-1 text-[12px] font-semibold text-brand-dark">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateField(idx, { required: e.target.checked })}
                    />
                    Req *
                  </label>

                  <label className="flex items-center gap-1 text-[11.5px] font-semibold text-plum-muted">
                    <span>+ ₹</span>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={field.additionalPriceInr ?? 0}
                      onChange={(e) =>
                        updateField(idx, {
                          additionalPriceInr: Math.max(
                            0,
                            Math.min(100_000, Math.round(Number(e.target.value) || 0)),
                          ),
                        })
                      }
                      aria-label="Additional price in rupees"
                      className={`${fieldClasses} w-16 py-1 text-[12px]`}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : field.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                      isExpanded
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-white text-plum hover:border-brand"
                    }`}
                  >
                    {isExpanded ? "Hide Settings" : "Settings"}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveField(idx, -1)}
                      title="Move up"
                      className="rounded border border-line bg-white px-1.5 py-0.5 text-[11px] disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === fields.length - 1}
                      onClick={() => moveField(idx, 1)}
                      title="Move down"
                      className="rounded border border-line bg-white px-1.5 py-0.5 text-[11px] disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${field.label}`}
                      onClick={() => removeField(idx)}
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white text-[13px] font-bold text-plum-muted hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                    >
                      ×
                    </button>
                  </div>
                </div>

                {/* Quick summary pills */}
                {(field.condition?.fieldKey || field.options?.length || field.referenceImageUrl) ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-plum-muted">
                    {field.options?.length ? (
                      <span className="rounded bg-white px-2 py-0.5 font-semibold">
                        {field.options.length} choices
                      </span>
                    ) : null}
                    {field.condition?.fieldKey ? (
                      <span className="rounded bg-brand/10 px-2 py-0.5 font-semibold text-brand-dark">
                        Conditional
                      </span>
                    ) : null}
                    {field.referenceImageUrl ? (
                      <span className="rounded bg-white px-2 py-0.5 font-semibold text-emerald-700">
                        ✓ Guide image attached
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {/* Expanded Simple + Collapsible Advanced Drawer */}
                {isExpanded ? (
                  <div className="flex flex-col gap-3 rounded-[10px] border border-line bg-white p-3">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                        Placeholder (Hint inside box)
                        <input
                          type="text"
                          value={field.placeholder ?? ""}
                          maxLength={120}
                          placeholder={meta?.example || "e.g. Enter name to engrave…"}
                          onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                          className={fieldClasses}
                        />
                      </label>

                      <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                        Help Note for Buyer (Optional)
                        <input
                          type="text"
                          value={field.helpText ?? field.info ?? ""}
                          maxLength={240}
                          placeholder="e.g. Upload a clear front-facing photo"
                          onChange={(e) =>
                            updateField(idx, {
                              helpText: e.target.value,
                              info: e.target.value,
                            })
                          }
                          className={fieldClasses}
                        />
                      </label>
                    </div>

                    {/* Type-specific settings */}
                    {field.type === "file_single" || field.type === "file_multi" ? (
                      <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                        Allowed Extensions (comma-separated, e.g. .pdf,.svg,.png,.zip)
                        <input
                          type="text"
                          value={field.validation?.acceptedExtensions ?? ""}
                          placeholder=".pdf,.svg,.png,.jpg,.docx,.zip"
                          onChange={(e) =>
                            updateField(idx, {
                              validation: {
                                ...field.validation,
                                acceptedExtensions: e.target.value,
                              },
                            })
                          }
                          className={fieldClasses}
                        />
                      </label>
                    ) : null}

                    {field.type === "image_cropper" ? (
                      <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                        Crop Aspect Ratio
                        <select
                          value={field.validation?.aspectRatio ?? "1:1"}
                          onChange={(e) =>
                            updateField(idx, {
                              validation: { ...field.validation, aspectRatio: e.target.value },
                            })
                          }
                          className={fieldClasses}
                        >
                          <option value="1:1">1:1 Square</option>
                          <option value="4:5">4:5 Portrait Frame</option>
                          <option value="16:9">16:9 Wide Frame</option>
                          <option value="free">Free Aspect Ratio</option>
                        </select>
                      </label>
                    ) : null}

                    {field.type === "dependent_select" ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                          Parent Label (Level 1)
                          <input
                            type="text"
                            value={field.validation?.parentLabel ?? "Brand"}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: { ...field.validation, parentLabel: e.target.value },
                              })
                            }
                            className={fieldClasses}
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                          Child Label (Level 2)
                          <input
                            type="text"
                            value={field.validation?.childLabel ?? "Model"}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: { ...field.validation, childLabel: e.target.value },
                              })
                            }
                            className={fieldClasses}
                          />
                        </label>
                      </div>
                    ) : null}

                    {/* Options Editor (Dropdowns, Radio, Checkboxes, Swatches, Fonts) */}
                    {showOptionsEditor ? (
                      <div className="flex flex-col gap-2 rounded-[10px] border border-brand/25 bg-surface/50 p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] font-bold text-plum">
                            Available Options ({field.options?.length ?? 0})
                          </span>
                          {field.type === "font_picker" ? (
                            <button
                              type="button"
                              onClick={() =>
                                updateField(idx, {
                                  options: CURATED_FONT_OPTIONS.map((f, i) => ({
                                    id: `font-${i + 1}`,
                                    label: f.label,
                                    value: f.value,
                                    priceDeltaInr: 0,
                                    inStock: true,
                                  })),
                                })
                              }
                              className="rounded-full border border-brand px-2.5 py-0.5 text-[11px] font-bold text-brand hover:bg-section"
                            >
                              Load Curated Fonts
                            </button>
                          ) : null}
                        </div>

                        {(field.options ?? []).map((opt, oIdx) => (
                          <div
                            key={opt.id}
                            className="flex flex-wrap items-center gap-1.5 rounded border border-line bg-white px-2 py-1.5 text-[12px]"
                          >
                            {opt.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={opt.imageUrl}
                                alt={opt.label}
                                className="h-7 w-7 rounded object-cover"
                              />
                            ) : opt.colorHex ? (
                              <span
                                className="h-6 w-6 rounded-full border border-black/15"
                                style={{ backgroundColor: opt.colorHex }}
                              />
                            ) : null}
                            <input
                              type="text"
                              value={opt.label}
                              placeholder="Option label"
                              onChange={(e) => {
                                const nextOpts = (field.options ?? []).map((o, oi) =>
                                  oi === oIdx
                                    ? { ...o, label: e.target.value, value: e.target.value }
                                    : o,
                                );
                                updateField(idx, { options: nextOpts });
                              }}
                              className={`${fieldClasses} min-w-[120px] flex-1 py-1 font-semibold`}
                            />
                            {field.type === "dependent_select" ? (
                              <input
                                type="text"
                                value={opt.parentValue ?? ""}
                                placeholder="Parent (e.g. Apple)"
                                onChange={(e) => {
                                  const nextOpts = (field.options ?? []).map((o, oi) =>
                                    oi === oIdx ? { ...o, parentValue: e.target.value } : o,
                                  );
                                  updateField(idx, { options: nextOpts });
                                }}
                                className={`${fieldClasses} w-32 py-1 text-[11.5px]`}
                              />
                            ) : null}
                            {field.type === "color_swatches" || field.type === "image_swatches" ? (
                              <>
                                <input
                                  type="color"
                                  value={opt.colorHex ?? "#B96CB4"}
                                  onChange={(e) => {
                                    const nextOpts = (field.options ?? []).map((o, oi) =>
                                      oi === oIdx ? { ...o, colorHex: e.target.value } : o,
                                    );
                                    updateField(idx, { options: nextOpts });
                                  }}
                                  className="h-7 w-7 cursor-pointer rounded border border-line bg-white p-0.5"
                                />
                                <label className="cursor-pointer rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold hover:border-brand">
                                  {uploadingKey === `opt-${field.id}-${opt.id}`
                                    ? "…"
                                    : opt.imageUrl
                                      ? "Change Photo"
                                      : "+ Photo"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!file) return;
                                      void onUploadAsset(
                                        file,
                                        `opt-${field.id}-${opt.id}`,
                                        (url) => {
                                          const nextOpts = (field.options ?? []).map((o, oi) =>
                                            oi === oIdx ? { ...o, imageUrl: url } : o,
                                          );
                                          updateField(idx, { options: nextOpts });
                                        },
                                      );
                                    }}
                                  />
                                </label>
                              </>
                            ) : null}
                            <label className="flex items-center gap-1 text-[11px] text-plum-muted">
                              <span>+ ₹</span>
                              <input
                                type="number"
                                min={0}
                                max={100000}
                                value={opt.priceDeltaInr ?? 0}
                                onChange={(e) => {
                                  const nextOpts = (field.options ?? []).map((o, oi) =>
                                    oi === oIdx
                                      ? {
                                          ...o,
                                          priceDeltaInr: Math.max(
                                            0,
                                            Math.round(Number(e.target.value) || 0),
                                          ),
                                        }
                                      : o,
                                  );
                                  updateField(idx, { options: nextOpts });
                                }}
                                className={`${fieldClasses} w-16 py-0.5 text-[11.5px]`}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updateField(idx, {
                                  options: (field.options ?? []).filter((_, oi) => oi !== oIdx),
                                })
                              }
                              className="px-1 text-[13px] font-bold text-plum-muted hover:text-red-600"
                            >
                              ×
                            </button>
                          </div>
                        ))}

                        {/* Add new option row */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            value={newOptLabels[field.id] ?? ""}
                            placeholder={
                              field.type === "dependent_select"
                                ? "Child option (e.g. iPhone 15)"
                                : "New option label"
                            }
                            onChange={(e) =>
                              setNewOptLabels((p) => ({ ...p, [field.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addChoiceOption(idx, field);
                              }
                            }}
                            className={`${fieldClasses} min-w-[140px] flex-1`}
                          />
                          {field.type === "dependent_select" ? (
                            <input
                              type="text"
                              value={newOptParents[field.id] ?? ""}
                              placeholder="Parent (e.g. Apple)"
                              onChange={(e) =>
                                setNewOptParents((p) => ({ ...p, [field.id]: e.target.value }))
                              }
                              className={`${fieldClasses} w-32`}
                            />
                          ) : null}
                          {field.type === "color_swatches" || field.type === "image_swatches" ? (
                            <>
                              <input
                                type="color"
                                value={newOptColors[field.id] ?? "#B96CB4"}
                                onChange={(e) =>
                                  setNewOptColors((p) => ({ ...p, [field.id]: e.target.value }))
                                }
                                className="h-8 w-8 cursor-pointer rounded border border-line bg-white p-0.5"
                              />
                              <label className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-brand">
                                {uploadingKey === `new-opt-${field.id}`
                                  ? "…"
                                  : newOptImages[field.id]
                                    ? "✓ Photo"
                                    : "+ Photo"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = "";
                                    if (!file) return;
                                    void onUploadAsset(
                                      file,
                                      `new-opt-${field.id}`,
                                      (url) =>
                                        setNewOptImages((p) => ({ ...p, [field.id]: url })),
                                    );
                                  }}
                                />
                              </label>
                            </>
                          ) : null}
                          <input
                            type="number"
                            min={0}
                            max={100000}
                            value={newOptPrices[field.id] ?? ""}
                            placeholder="+ ₹"
                            onChange={(e) =>
                              setNewOptPrices((p) => ({ ...p, [field.id]: e.target.value }))
                            }
                            className={`${fieldClasses} w-16`}
                          />
                          <button
                            type="button"
                            onClick={() => addChoiceOption(idx, field)}
                            className="rounded-full border border-brand px-3 py-1 text-[11.5px] font-bold text-brand hover:bg-section"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {/* Repeatable sub-fields editor */}
                    {field.type === "repeatable_group" ? (
                      <div className="flex flex-col gap-2 rounded-[10px] border border-brand/25 bg-surface/50 p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-bold text-plum">
                            Sub-fields inside each repeated row ({field.subFields?.length ?? 0})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextSubs = [
                                ...(field.subFields ?? []),
                                {
                                  id: `sub-${Date.now().toString(36)}`,
                                  key: `item_${(field.subFields?.length ?? 0) + 1}`,
                                  label: `Item ${(field.subFields?.length ?? 0) + 1}`,
                                  type: "text" as const,
                                  required: false,
                                },
                              ];
                              updateField(idx, { subFields: nextSubs });
                            }}
                            className="rounded-full border border-brand px-2.5 py-0.5 text-[11px] font-bold text-brand"
                          >
                            + Add Sub-field
                          </button>
                        </div>
                        {(field.subFields ?? []).map((sub, sIdx) => (
                          <div key={sub.id} className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={sub.label}
                              placeholder="Sub-field label"
                              onChange={(e) => {
                                const nextSubs = (field.subFields ?? []).map((s, si) =>
                                  si === sIdx
                                    ? {
                                        ...s,
                                        label: e.target.value,
                                        key: slugifyFieldKey(e.target.value, `sub_${si + 1}`),
                                      }
                                    : s,
                                );
                                updateField(idx, { subFields: nextSubs });
                              }}
                              className={`${fieldClasses} min-w-[130px] flex-1 py-1`}
                            />
                            <select
                              value={sub.type}
                              onChange={(e) => {
                                const nextSubs = (field.subFields ?? []).map((s, si) =>
                                  si === sIdx
                                    ? {
                                        ...s,
                                        type: e.target.value as RepeatableSubField["type"],
                                      }
                                    : s,
                                );
                                updateField(idx, { subFields: nextSubs });
                              }}
                              className={`${fieldClasses} py-1 text-[11.5px]`}
                            >
                              <option value="text">Text</option>
                              <option value="number">Number</option>
                              <option value="image_single">Photo Upload</option>
                            </select>
                            <label className="flex items-center gap-1 text-[11px]">
                              <input
                                type="checkbox"
                                checked={Boolean(sub.required)}
                                onChange={(e) => {
                                  const nextSubs = (field.subFields ?? []).map((s, si) =>
                                    si === sIdx ? { ...s, required: e.target.checked } : s,
                                  );
                                  updateField(idx, { subFields: nextSubs });
                                }}
                              />
                              Req
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updateField(idx, {
                                  subFields: (field.subFields ?? []).filter((_, si) => si !== sIdx),
                                })
                              }
                              className="px-1 font-bold text-plum-muted hover:text-red-600"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {/* Reference image + Conditional Visibility + Technical Settings */}
                    <details className="rounded-[10px] border border-line/80 bg-surface/40 p-2.5">
                      <summary className="cursor-pointer select-none text-[12px] font-bold text-plum-muted hover:text-plum">
                        Advanced Options (Field Key, Limits, Regex, Guide Photo, Conditions &amp; Visibility)
                      </summary>
                      <div className="mt-3 flex flex-col gap-3">
                        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                          <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                            Field Key
                            <input
                              type="text"
                              value={field.key}
                              maxLength={48}
                              onChange={(e) =>
                                updateField(idx, {
                                  key: slugifyFieldKey(e.target.value, `field_${idx + 1}`),
                                })
                              }
                              className={fieldClasses}
                            />
                          </label>
                          <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                            Default Value
                            <input
                              type="text"
                              value={field.defaultValue ?? ""}
                              maxLength={200}
                              placeholder="Optional pre-filled value"
                              onChange={(e) => updateField(idx, { defaultValue: e.target.value })}
                              className={fieldClasses}
                            />
                          </label>
                          <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                            Custom Error Message
                            <input
                              type="text"
                              value={field.customErrorMessage ?? ""}
                              maxLength={160}
                              placeholder="Custom validation message"
                              onChange={(e) =>
                                updateField(idx, { customErrorMessage: e.target.value })
                              }
                              className={fieldClasses}
                            />
                          </label>
                          <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                            Min Limit
                            <input
                              type="number"
                              min={0}
                              max={1000000}
                              value={field.minLimit ?? ""}
                              placeholder="None"
                              onChange={(e) => {
                                const raw = e.target.value;
                                updateField(idx, {
                                  minLimit:
                                    raw === ""
                                      ? undefined
                                      : Math.max(0, Math.round(Number(raw) || 0)),
                                });
                              }}
                              className={fieldClasses}
                            />
                          </label>
                          <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                            Max Limit
                            <input
                              type="number"
                              min={1}
                              max={1000000}
                              value={field.maxLimit ?? field.maxLength ?? ""}
                              placeholder="Auto"
                              onChange={(e) => {
                                const raw = e.target.value;
                                const val =
                                  raw === ""
                                    ? undefined
                                    : Math.max(1, Math.round(Number(raw) || 1));
                                updateField(idx, { maxLimit: val, maxLength: val });
                              }}
                              className={fieldClasses}
                            />
                          </label>
                          <label className="flex flex-col gap-1 text-[11.5px] font-bold text-plum-muted">
                            Regex Pattern
                            <input
                              type="text"
                              value={field.validation?.pattern ?? ""}
                              maxLength={200}
                              placeholder="e.g. ^[A-Z0-9]+$"
                              onChange={(e) =>
                                updateField(idx, {
                                  validation: { ...field.validation, pattern: e.target.value },
                                })
                              }
                              className={fieldClasses}
                            />
                          </label>
                        </div>

                        {/* Reference image + Conditional Visibility */}
                        <div className="grid gap-2.5 sm:grid-cols-2">
                      <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line bg-surface/40 p-2">
                        <span className="text-[11.5px] font-bold text-plum">Reference Image:</span>
                        {field.referenceImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={field.referenceImageUrl}
                            alt="Reference"
                            className="h-8 w-8 rounded border border-line object-cover"
                          />
                        ) : null}
                        <label className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-brand">
                          {uploadingKey === `ref-${field.id}`
                            ? "Uploading…"
                            : field.referenceImageUrl
                              ? "Change Guide Photo"
                              : "+ Upload Guide Photo"}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file) return;
                              void onUploadAsset(file, `ref-${field.id}`, (url) =>
                                updateField(idx, { referenceImageUrl: url }),
                              );
                            }}
                          />
                        </label>
                        {field.referenceImageUrl ? (
                          <button
                            type="button"
                            onClick={() => updateField(idx, { referenceImageUrl: undefined })}
                            className="text-[11px] font-semibold text-red-600 underline"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] border border-line bg-surface/40 p-2">
                        <span className="text-[11.5px] font-bold text-plum">Show Only If:</span>
                        <select
                          value={field.condition?.fieldKey ?? ""}
                          onChange={(e) => {
                            const key = e.target.value;
                            updateField(idx, {
                              condition: key
                                ? {
                                    fieldKey: key,
                                    operator: field.condition?.operator ?? "equals",
                                    value: field.condition?.value ?? "",
                                  }
                                : undefined,
                            });
                          }}
                          className={`${fieldClasses} max-w-[140px] py-1 text-[11.5px]`}
                        >
                          <option value="">Always visible</option>
                          {siblingFields.map((s) => (
                            <option key={s.id} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                        {field.condition?.fieldKey ? (
                          <>
                            <select
                              value={field.condition.operator}
                              onChange={(e) =>
                                updateField(idx, {
                                  condition: {
                                    ...field.condition!,
                                    operator: e.target.value as ConditionOperator,
                                  },
                                })
                              }
                              className={`${fieldClasses} py-1 text-[11.5px]`}
                            >
                              <option value="not_empty">is filled</option>
                              <option value="equals">equals</option>
                              <option value="not_equals">not equals</option>
                              <option value="contains">contains</option>
                            </select>
                            {field.condition.operator !== "not_empty" ? (
                              <input
                                type="text"
                                value={field.condition.value ?? ""}
                                placeholder="value"
                                onChange={(e) =>
                                  updateField(idx, {
                                    condition: { ...field.condition!, value: e.target.value },
                                  })
                                }
                                className={`${fieldClasses} w-24 py-1 text-[11.5px]`}
                              />
                            ) : null}
                          </>
                        ) : null}
                      </div>
                    </div>

                    {/* Visibility flags */}
                    <div className="flex flex-wrap items-center gap-4 border-t border-line/60 pt-2 text-[11.5px] font-semibold text-plum">
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={field.showInPreview !== false}
                          onChange={(e) => updateField(idx, { showInPreview: e.target.checked })}
                        />
                        Show in product preview
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={field.showInCart !== false}
                          onChange={(e) => updateField(idx, { showInCart: e.target.checked })}
                        />
                        Show in cart
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={field.showInOrderDetails !== false}
                          onChange={(e) =>
                            updateField(idx, { showInOrderDetails: e.target.checked })
                          }
                        />
                        Show in order details
                      </label>
                    </div>
                      </div>
                    </details>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-[12px] text-plum-muted">
          No custom input fields added yet — use the dropdown or quick-add buttons above (or toggle basic controls below).
        </p>
      )}
    </div>
  );
}
