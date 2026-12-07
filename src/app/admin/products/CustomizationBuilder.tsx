"use client";

import { useEffect, useState } from "react";
import {
  createConfigFromPreset,
  GIFT_WRAP_PRICE_INR,
  normalizeRequirementsList,
  PERSONALIZATION_PRESETS,
  resolveEffectiveOptionGroups,
  summarizeCustomizationConfig,
  type OptionGroupDisplayStyle,
  type ProductCustomizationConfig,
  type ProductOptionChoice,
  type ProductOptionGroup,
} from "@/config/personalization";
import type { GiftWrapOption } from "@/lib/gift-wrap";
import { FieldConfigEditor } from "./FieldConfigEditor";

const fieldClasses =
  "rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13px] text-plum outline-none focus:border-brand";

type DraftChoiceState = {
  label: string;
  useColor: boolean;
  colorHex: string;
  imageUrl: string;
  priceDelta: string;
};

const EMPTY_DRAFT_CHOICE: DraftChoiceState = {
  label: "",
  useColor: false,
  colorHex: "#B96CB4",
  imageUrl: "",
  priceDelta: "",
};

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
  const optionGroups = resolveEffectiveOptionGroups(value);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupStyle, setNewGroupStyle] = useState<OptionGroupDisplayStyle>("pills");
  const [drafts, setDrafts] = useState<Record<string, DraftChoiceState>>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [newWrapName, setNewWrapName] = useState("");
  const [newWrapColorHex, setNewWrapColorHex] = useState("#B96CB4");
  const [newWrapImageUrl, setNewWrapImageUrl] = useState("");
  const [activeTab, setActiveTab] = useState<"inputs" | "options" | "gift" | "templates">("inputs");
  const [savedTemplates, setSavedTemplates] = useState<
    { id: string; name: string; config: ProductCustomizationConfig }[]
  >([]);
  const [templateName, setTemplateName] = useState("");
  const [templateBusy, setTemplateBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/templates")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.templates) setSavedTemplates(data.templates);
      })
      .catch(() => {});
  }, []);

  async function saveAsTemplate() {
    const name = templateName.trim();
    if (!name) return;
    setTemplateBusy(true);
    try {
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, config: value }),
      });
      const data = await res.json();
      if (res.ok && data.template) {
        setSavedTemplates((prev) => [
          data.template,
          ...prev.filter((t) => t.id !== data.template.id),
        ]);
        setTemplateName("");
      }
    } finally {
      setTemplateBusy(false);
    }
  }

  const customWrapOptions = value.giftWrap?.options ?? [];

  function updateProductWrapOptions(nextOpts: GiftWrapOption[]) {
    onChange({
      ...value,
      giftWrap: {
        enabled: value.giftWrap?.enabled ?? true,
        priceInr: value.giftWrap?.priceInr ?? null,
        options: nextOpts,
      },
    });
  }

  function addProductWrapOption() {
    const cleanName = newWrapName.trim().slice(0, 60);
    if (!cleanName || customWrapOptions.length >= 20) return;
    if (customWrapOptions.some((o) => o.name.toLowerCase() === cleanName.toLowerCase())) return;
    const nextOption: GiftWrapOption = {
      id: `wrap-${Date.now().toString(36)}`,
      name: cleanName,
      colorHex: newWrapColorHex,
      ...(newWrapImageUrl ? { imageUrl: newWrapImageUrl } : {}),
    };
    updateProductWrapOptions([...customWrapOptions, nextOption]);
    setNewWrapName("");
    setNewWrapImageUrl("");
  }

  function clampDelta(raw: string): number {
    if (!raw.trim()) return 0;
    const num = Math.round(Number(raw) || 0);
    return Math.max(0, Math.min(100_000, num));
  }

  function updateOptionGroups(nextGroups: ProductOptionGroup[]) {
    onChange({
      ...value,
      optionGroups: nextGroups,
      // Clear legacy standalone sections once managed via unified optionGroups
      colors: [],
      sizes: [],
      light: { enabled: false, label: "Add LED light", options: [] },
    });
  }

  function addOptionGroup(
    name: string,
    style: OptionGroupDisplayStyle,
    initialOptions: ProductOptionChoice[] = [],
  ) {
    const cleanName = name.trim().slice(0, 60);
    if (!cleanName || optionGroups.length >= 15) return;
    const groupId = `group-${Date.now().toString(36)}-${optionGroups.length + 1}`;
    const nextGroup: ProductOptionGroup = {
      id: groupId,
      name: cleanName,
      style,
      required: true,
      options: initialOptions,
    };
    updateOptionGroups([...optionGroups, nextGroup]);
    setDrafts((prev) => ({
      ...prev,
      [groupId]: { ...EMPTY_DRAFT_CHOICE, useColor: style === "swatch" },
    }));
  }

  function updateGroup(groupIdx: number, patch: Partial<ProductOptionGroup>) {
    const next = optionGroups.map((g, i) => (i === groupIdx ? { ...g, ...patch } : g));
    updateOptionGroups(next);
  }

  function moveGroup(groupIdx: number, dir: -1 | 1) {
    const target = groupIdx + dir;
    if (target < 0 || target >= optionGroups.length) return;
    const next = [...optionGroups];
    [next[groupIdx], next[target]] = [next[target], next[groupIdx]];
    updateOptionGroups(next);
  }

  function removeGroup(groupIdx: number) {
    const next = optionGroups.filter((_, i) => i !== groupIdx);
    updateOptionGroups(next);
  }

  function getDraft(group: ProductOptionGroup): DraftChoiceState {
    return drafts[group.id] ?? { ...EMPTY_DRAFT_CHOICE, useColor: group.style === "swatch" };
  }

  function setDraft(groupId: string, patch: Partial<DraftChoiceState>, fallbackUseColor = false) {
    setDrafts((prev) => {
      const current = prev[groupId] ?? { ...EMPTY_DRAFT_CHOICE, useColor: fallbackUseColor };
      return { ...prev, [groupId]: { ...current, ...patch } };
    });
  }

  function addChoiceToGroup(groupIdx: number) {
    const group = optionGroups[groupIdx];
    if (!group || group.options.length >= 30) return;
    const draft = getDraft(group);
    const cleanLabel = draft.label.trim().slice(0, 60);
    if (!cleanLabel) return;
    const duplicate = group.options.some(
      (o) => o.label.toLowerCase() === cleanLabel.toLowerCase(),
    );
    if (duplicate) return;

    const newChoice: ProductOptionChoice = {
      id: `opt-${Date.now().toString(36)}-${group.options.length + 1}`,
      label: cleanLabel,
      ...(draft.useColor ? { colorHex: draft.colorHex } : {}),
      ...(draft.imageUrl ? { imageUrl: draft.imageUrl } : {}),
      priceDeltaInr: clampDelta(draft.priceDelta),
      inStock: true,
    };

    updateGroup(groupIdx, { options: [...group.options, newChoice] });
    setDrafts((prev) => ({
      ...prev,
      [group.id]: { ...EMPTY_DRAFT_CHOICE, useColor: draft.useColor, colorHex: draft.colorHex },
    }));
  }

  function updateChoice(groupIdx: number, optIdx: number, patch: Partial<ProductOptionChoice>) {
    const group = optionGroups[groupIdx];
    if (!group) return;
    const nextOpts = group.options.map((o, i) => (i === optIdx ? { ...o, ...patch } : o));
    updateGroup(groupIdx, { options: nextOpts });
  }

  function removeChoice(groupIdx: number, optIdx: number) {
    const group = optionGroups[groupIdx];
    if (!group) return;
    updateGroup(groupIdx, { options: group.options.filter((_, i) => i !== optIdx) });
  }

  function moveChoice(groupIdx: number, optIdx: number, dir: -1 | 1) {
    const group = optionGroups[groupIdx];
    if (!group) return;
    const target = optIdx + dir;
    if (target < 0 || target >= group.options.length) return;
    const nextOpts = [...group.options];
    [nextOpts[optIdx], nextOpts[target]] = [nextOpts[target], nextOpts[optIdx]];
    updateGroup(groupIdx, { options: nextOpts });
  }

  async function uploadSwatchImage(file: File, key: string, onSuccess: (url: string) => void) {
    setUploadingKey(key);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.url) {
        throw new Error(payload.message || "Could not upload design image.");
      }
      onSuccess(payload.url as string);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploadingKey(null);
    }
  }

  function updateRequirements(nextRows: string[]) {
    onChange({
      ...value,
      requirements: nextRows,
    });
  }

  const hasLegacyActive =
    customFields.length === 0 &&
    Boolean(
      value.photo?.enabled || value.text?.enabled || value.music?.enabled || value.notes?.enabled,
    );

  return (
    <div className="flex flex-col gap-3">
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

      {/* 4 Clean Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-line pb-2.5">
        {(
          [
            { id: "inputs", label: `1. Customer Inputs (${customFields.length})` },
            { id: "options", label: `2. Colors & Options (${optionGroups.length})` },
            { id: "gift", label: "3. Gift Wrap & Message" },
            {
              id: "templates",
              label: `4. Checklist & Templates (${requirements.filter(Boolean).length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
              activeTab === tab.id
                ? "bg-brand text-white shadow-soft"
                : "border border-line bg-white text-plum-muted hover:border-brand hover:text-brand"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "templates" ? (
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
                      ...(value.optionGroups !== undefined
                        ? { optionGroups: value.optionGroups }
                        : {}),
                      colors: value.colors ?? [],
                      sizes: value.sizes ?? [],
                      light: value.light,
                      ...(value.giftWrap ? { giftWrap: value.giftWrap } : {}),
                      ...(value.giftMessage ? { giftMessage: value.giftMessage } : {}),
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

          {/* Saved Reusable Templates */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line/80 bg-section/40 px-3 py-2">
            <span className="text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
              Saved Templates:
            </span>
            {savedTemplates.length > 0 ? (
              <select
                defaultValue=""
                onChange={(e) => {
                  const tpl = savedTemplates.find((t) => t.id === e.target.value);
                  if (tpl?.config) {
                    onChange(tpl.config);
                  }
                  e.target.value = "";
                }}
                className={fieldClasses}
              >
                <option value="" disabled>
                  Apply saved template…
                </option>
                {savedTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-[11.5px] text-plum-muted">None saved yet</span>
            )}
            <div className="ml-auto flex items-center gap-1.5">
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Template name…"
                className={fieldClasses}
              />
              <button
                type="button"
                disabled={templateBusy || !templateName.trim()}
                onClick={saveAsTemplate}
                className="rounded-full border border-brand px-3 py-1 text-[11.5px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:opacity-50"
              >
                {templateBusy ? "Saving…" : "Save as Template"}
              </button>
            </div>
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
        </div>
      ) : null}

      {activeTab === "inputs" ? (
        <div className="flex flex-col gap-3">
          {/* Dynamic Customer Input Fields Builder */}
          <FieldConfigEditor
            fields={customFields}
            onChange={(nextFields) => {
              const autoDisableLegacy = customFields.length === 0 && nextFields.length > 0;
              onChange({
                ...value,
                preset: "custom",
                ...(autoDisableLegacy
                  ? {
                      photo: { ...value.photo, enabled: false, required: false },
                      text: { ...value.text, enabled: false, required: false },
                    }
                  : {}),
                fields: nextFields,
              });
            }}
            onUploadAsset={uploadSwatchImage}
            uploadingKey={uploadingKey}
          />

          {/* Legacy Individual Input Toggles (Collapsed unless active) */}
          <details
            open={hasLegacyActive}
            className="rounded-[12px] border border-line bg-surface/40 px-3 py-2"
          >
            <summary className="cursor-pointer select-none text-[12px] font-bold text-plum-muted hover:text-plum">
              Legacy Quick Toggles (Photo / Name / Song / Notes — for older products)
            </summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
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
          </details>
        </div>
      ) : null}

      {/* Dynamic Product Option Groups (Colors, Uploaded Designs, Sizes, Lights, Any Custom Option) */}
      {activeTab === "options" ? (
      <div className="flex flex-col gap-3 rounded-[12px] border border-brand/25 bg-white p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="block text-[13.5px] font-bold text-plum">
              Product Options, Colors &amp; Designs (Optional — {optionGroups.length} group
              {optionGroups.length === 1 ? "" : "s"})
            </span>
            <span className="text-[11.5px] text-plum-muted">
              Add custom option groups for this product (e.g. Color / Uploaded Design, Frame Size, Add LED light, Finish) with optional uploaded photos and extra price ₹.
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={optionGroups.length >= 15}
              onClick={() => addOptionGroup("Color & Design", "swatch")}
              className="rounded-full border border-brand px-3 py-1 text-[11.5px] font-bold text-brand hover:bg-section disabled:opacity-50"
            >
              + Color / Design Group
            </button>
            <button
              type="button"
              disabled={optionGroups.length >= 15}
              onClick={() => addOptionGroup("Size", "pills")}
              className="rounded-full border border-brand px-3 py-1 text-[11.5px] font-bold text-brand hover:bg-section disabled:opacity-50"
            >
              + Size Group
            </button>
            <button
              type="button"
              disabled={optionGroups.length >= 15}
              onClick={() =>
                addOptionGroup("Add LED light", "pills", [
                  { id: `opt-yes-${Date.now().toString(36)}`, label: "Yes", priceDeltaInr: 0, inStock: true },
                  { id: `opt-no-${Date.now().toString(36)}`, label: "No", priceDeltaInr: 0, inStock: true },
                ])
              }
              className="rounded-full border border-brand px-3 py-1 text-[11.5px] font-bold text-brand hover:bg-section disabled:opacity-50"
            >
              + LED Light Group
            </button>
          </div>
        </div>

        {/* Create custom option group with any name */}
        <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-dashed border-brand/35 bg-surface/50 p-2.5">
          <input
            type="text"
            value={newGroupName}
            maxLength={60}
            onChange={(e) => setNewGroupName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (newGroupName.trim()) {
                  addOptionGroup(newGroupName, newGroupStyle);
                  setNewGroupName("");
                }
              }
            }}
            placeholder="Custom option group name (e.g. Paper Finish, Mug Size, Charm Style)"
            className={`${fieldClasses} min-w-[220px] flex-1`}
          />
          <select
            value={newGroupStyle}
            onChange={(e) => setNewGroupStyle(e.target.value as OptionGroupDisplayStyle)}
            aria-label="Option display style"
            className={`${fieldClasses} font-semibold`}
          >
            <option value="pills">Display as Buttons / Pills</option>
            <option value="swatch">Display as Swatches / Photos</option>
          </select>
          <button
            type="button"
            disabled={!newGroupName.trim() || optionGroups.length >= 15}
            onClick={() => {
              addOptionGroup(newGroupName, newGroupStyle);
              setNewGroupName("");
            }}
            className="rounded-full bg-brand px-4 py-1.5 text-[12px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
          >
            + Add Option Group
          </button>
        </div>

        {uploadError ? (
          <p className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-700">
            {uploadError}
          </p>
        ) : null}

        {optionGroups.length > 0 ? (
          <div className="flex flex-col gap-3">
            {optionGroups.map((group, gIdx) => {
              const draft = getDraft(group);
              const draftUploadKey = `draft-${group.id}`;
              return (
                <div
                  key={group.id}
                  className="flex flex-col gap-2.5 rounded-[12px] border border-line bg-surface/50 p-3"
                >
                  {/* Group header */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-line/70 pb-2">
                    <span className="font-mono text-[11px] font-bold uppercase text-brand-dark">
                      Option #{gIdx + 1}
                    </span>
                    <input
                      type="text"
                      value={group.name}
                      maxLength={60}
                      onChange={(e) => updateGroup(gIdx, { name: e.target.value })}
                      placeholder="Option group title"
                      className={`${fieldClasses} min-w-[160px] flex-1 font-bold`}
                    />
                    <select
                      value={group.style}
                      onChange={(e) =>
                        updateGroup(gIdx, { style: e.target.value as OptionGroupDisplayStyle })
                      }
                      className={`${fieldClasses} text-[12px] font-semibold`}
                    >
                      <option value="pills">Buttons / Pills</option>
                      <option value="swatch">Visual Swatches / Designs</option>
                    </select>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={gIdx === 0}
                        onClick={() => moveGroup(gIdx, -1)}
                        title="Move group up"
                        className="rounded border border-line bg-white px-2 py-1 text-[11px] font-bold text-plum disabled:opacity-35"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={gIdx === optionGroups.length - 1}
                        onClick={() => moveGroup(gIdx, 1)}
                        title="Move group down"
                        className="rounded border border-line bg-white px-2 py-1 text-[11px] font-bold text-plum disabled:opacity-35"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => removeGroup(gIdx)}
                        className="rounded-full border border-red-200 bg-white px-2.5 py-1 text-[11.5px] font-bold text-red-600 hover:bg-red-50"
                      >
                        Remove Group
                      </button>
                    </div>
                  </div>

                  {/* Existing options inside group */}
                  {group.options.length > 0 ? (
                    <div className="flex flex-col gap-1.5">
                      {group.options.map((opt, oIdx) => {
                        const optUploadKey = `${group.id}-${opt.id}`;
                        return (
                          <div
                            key={opt.id}
                            className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line bg-white px-2.5 py-2 text-[12px]"
                          >
                            {opt.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={opt.imageUrl}
                                alt={opt.label}
                                className="h-8 w-8 shrink-0 rounded-[8px] border border-line object-cover"
                              />
                            ) : opt.colorHex ? (
                              <span
                                className="h-7 w-7 shrink-0 rounded-full border border-black/20"
                                style={{ backgroundColor: opt.colorHex }}
                              />
                            ) : null}

                            <input
                              type="text"
                              value={opt.label}
                              maxLength={60}
                              onChange={(e) => updateChoice(gIdx, oIdx, { label: e.target.value })}
                              placeholder="Option label"
                              className={`${fieldClasses} min-w-[140px] flex-1 py-1 font-semibold`}
                            />

                            {/* Optional color swatch toggle + picker */}
                            <label className="flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-plum-muted">
                              <input
                                type="checkbox"
                                checked={Boolean(opt.colorHex)}
                                onChange={(e) =>
                                  updateChoice(gIdx, oIdx, {
                                    colorHex: e.target.checked ? opt.colorHex || "#111111" : undefined,
                                  })
                                }
                              />
                              <span>Color</span>
                            </label>
                            {opt.colorHex ? (
                              <input
                                type="color"
                                value={opt.colorHex}
                                onChange={(e) => updateChoice(gIdx, oIdx, { colorHex: e.target.value })}
                                aria-label={`${opt.label} color`}
                                className="h-7 w-8 cursor-pointer rounded border border-line bg-white p-0.5"
                              />
                            ) : null}

                            {/* Upload design / color image */}
                            <label className="cursor-pointer rounded-full border border-line bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-plum hover:border-brand hover:text-brand">
                              {uploadingKey === optUploadKey
                                ? "Uploading…"
                                : opt.imageUrl
                                  ? "Change Design Photo"
                                  : "+ Upload Design"}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (!file) return;
                                  void uploadSwatchImage(file, optUploadKey, (url) =>
                                    updateChoice(gIdx, oIdx, { imageUrl: url }),
                                  );
                                }}
                              />
                            </label>
                            {opt.imageUrl ? (
                              <button
                                type="button"
                                onClick={() => updateChoice(gIdx, oIdx, { imageUrl: undefined })}
                                className="text-[11px] font-semibold text-plum-muted underline hover:text-red-600"
                              >
                                Clear photo
                              </button>
                            ) : null}

                            {/* Extra price */}
                            <label className="flex items-center gap-1 text-[11px] font-semibold text-plum-muted">
                              <span>+ ₹</span>
                              <input
                                type="number"
                                min={0}
                                max={100000}
                                value={opt.priceDeltaInr ?? 0}
                                onChange={(e) =>
                                  updateChoice(gIdx, oIdx, {
                                    priceDeltaInr: clampDelta(e.target.value),
                                  })
                                }
                                className={`${fieldClasses} w-20 py-1 text-[12px]`}
                              />
                            </label>

                            <label className="flex cursor-pointer items-center gap-1 text-[11px] text-plum-muted">
                              <input
                                type="checkbox"
                                checked={opt.inStock !== false}
                                onChange={(e) =>
                                  updateChoice(gIdx, oIdx, { inStock: e.target.checked })
                                }
                              />
                              In stock
                            </label>

                            <button
                              type="button"
                              disabled={oIdx === 0}
                              onClick={() => moveChoice(gIdx, oIdx, -1)}
                              title="Move choice up"
                              className="rounded border border-line px-1.5 py-0.5 text-[11px] font-bold text-plum disabled:opacity-30"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={oIdx === group.options.length - 1}
                              onClick={() => moveChoice(gIdx, oIdx, 1)}
                              title="Move choice down"
                              className="rounded border border-line px-1.5 py-0.5 text-[11px] font-bold text-plum disabled:opacity-30"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${opt.label}`}
                              onClick={() => removeChoice(gIdx, oIdx)}
                              className="text-[14px] font-bold text-plum-muted hover:text-red-600"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[12px] text-plum-muted">
                      No choices added yet. Add a choice below (with optional color, uploaded design photo, and extra ₹).
                    </p>
                  )}

                  {/* Add new choice row */}
                  <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line/70 bg-white p-2">
                    <input
                      type="text"
                      value={draft.label}
                      maxLength={60}
                      onChange={(e) =>
                        setDraft(group.id, { label: e.target.value }, group.style === "swatch")
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addChoiceToGroup(gIdx);
                        }
                      }}
                      placeholder={
                        group.style === "swatch"
                          ? "Choice name (e.g. Walnut Wood, Rose Gold Foil)"
                          : "Choice label (e.g. 15 x 11 Inch, Yes, Large)"
                      }
                      className={`${fieldClasses} min-w-[180px] flex-1`}
                    />

                    <label className="flex cursor-pointer items-center gap-1 text-[11.5px] font-semibold text-plum-muted">
                      <input
                        type="checkbox"
                        checked={draft.useColor}
                        onChange={(e) =>
                          setDraft(
                            group.id,
                            { useColor: e.target.checked },
                            group.style === "swatch",
                          )
                        }
                      />
                      <span>Color</span>
                    </label>
                    {draft.useColor ? (
                      <input
                        type="color"
                        value={draft.colorHex}
                        onChange={(e) =>
                          setDraft(
                            group.id,
                            { colorHex: e.target.value },
                            group.style === "swatch",
                          )
                        }
                        aria-label="Pick option color"
                        className="h-8 w-9 cursor-pointer rounded border border-line bg-white p-0.5"
                      />
                    ) : null}

                    {draft.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={draft.imageUrl}
                        alt="Uploaded design preview"
                        className="h-8 w-8 shrink-0 rounded-[8px] border border-line object-cover"
                      />
                    ) : null}
                    <label className="cursor-pointer rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-semibold text-plum hover:border-brand">
                      {uploadingKey === draftUploadKey
                        ? "Uploading…"
                        : draft.imageUrl
                          ? "Change Photo"
                          : "+ Upload Color / Design"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          void uploadSwatchImage(file, draftUploadKey, (url) =>
                            setDraft(group.id, { imageUrl: url }, group.style === "swatch"),
                          );
                        }}
                      />
                    </label>

                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.priceDelta}
                      onChange={(e) =>
                        setDraft(
                          group.id,
                          { priceDelta: e.target.value },
                          group.style === "swatch",
                        )
                      }
                      placeholder="+ ₹ (0)"
                      aria-label="Extra price in rupees"
                      className={`${fieldClasses} w-24`}
                    />

                    <button
                      type="button"
                      disabled={!draft.label.trim() || group.options.length >= 30}
                      onClick={() => addChoiceToGroup(gIdx)}
                      className="rounded-full border border-brand px-3.5 py-1.5 text-[12px] font-bold text-brand hover:bg-section disabled:opacity-50"
                    >
                      + Add Choice
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
      ) : null}

      {/* Gift Wrap & Gift Message Toggles */}
      {activeTab === "gift" ? (
      <>
      <div className="flex flex-col gap-3 rounded-[12px] border border-brand/25 bg-white p-3">
        <div className="flex flex-wrap items-center gap-4">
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
                      ...(value.giftWrap?.options ? { options: value.giftWrap.options } : {}),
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
                    const parsed =
                      raw === "" ? null : Math.min(999, Math.max(0, Math.round(Number(raw) || 0)));
                    onChange({
                      ...value,
                      giftWrap: {
                        enabled: true,
                        priceInr: parsed,
                        ...(value.giftWrap?.options ? { options: value.giftWrap.options } : {}),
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

        {(value.giftWrap?.enabled ?? true) ? (
          <div className="flex flex-col gap-2 border-t border-line/70 pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="block text-[12.5px] font-bold text-plum">
                  Gift Wrap Paper Designs / Colors ({customWrapOptions.length} custom)
                </span>
                <span className="text-[11.5px] text-plum-muted">
                  {customWrapOptions.length > 0
                    ? "Customers choose from these product-specific paper designs or colors."
                    : "Optional: leave empty to use Store Settings defaults, or upload/add custom paper designs & colors for this product."}
                </span>
              </div>
              {customWrapOptions.length > 0 ? (
                <button
                  type="button"
                  onClick={() => updateProductWrapOptions([])}
                  className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-plum-muted hover:border-red-300 hover:text-red-600"
                >
                  Use Store Defaults
                </button>
              ) : null}
            </div>

            {customWrapOptions.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {customWrapOptions.map((opt, idx) => {
                  const wrapUploadKey = `product-wrap-${opt.id}`;
                  return (
                    <div
                      key={`${opt.id}-${idx}`}
                      className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line bg-surface/60 px-2.5 py-1.5 text-[12px]"
                    >
                      <input
                        type="color"
                        value={opt.colorHex}
                        onChange={(e) =>
                          updateProductWrapOptions(
                            customWrapOptions.map((item, i) =>
                              i === idx ? { ...item, colorHex: e.target.value } : item,
                            ),
                          )
                        }
                        aria-label={`${opt.name} color`}
                        className="h-7 w-7 shrink-0 cursor-pointer rounded-full border border-line bg-white p-0.5"
                      />
                      {opt.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={opt.imageUrl}
                          alt={opt.name}
                          className="h-8 w-8 shrink-0 rounded-[8px] border border-line bg-white object-cover"
                        />
                      ) : null}
                      <input
                        type="text"
                        maxLength={60}
                        value={opt.name}
                        onChange={(e) =>
                          updateProductWrapOptions(
                            customWrapOptions.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Paper design or color name"
                        className={`${fieldClasses} min-w-[160px] flex-1 py-1 font-semibold`}
                      />
                      <label className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-plum hover:border-brand hover:text-brand">
                        {uploadingKey === wrapUploadKey
                          ? "Uploading…"
                          : opt.imageUrl
                            ? "Change Paper Photo"
                            : "+ Upload Paper Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            void uploadSwatchImage(file, wrapUploadKey, (url) =>
                              updateProductWrapOptions(
                                customWrapOptions.map((item, i) =>
                                  i === idx ? { ...item, imageUrl: url } : item,
                                ),
                              ),
                            );
                          }}
                        />
                      </label>
                      {opt.imageUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateProductWrapOptions(
                              customWrapOptions.map((item, i) => {
                                if (i !== idx) return item;
                                const copy = { ...item };
                                delete copy.imageUrl;
                                return copy;
                              }),
                            )
                          }
                          className="text-[11px] font-semibold text-plum-muted underline hover:text-red-600"
                        >
                          Clear photo
                        </button>
                      ) : null}
                      <button
                        type="button"
                        aria-label={`Remove ${opt.name}`}
                        onClick={() =>
                          updateProductWrapOptions(
                            customWrapOptions.filter((_, i) => i !== idx),
                          )
                        }
                        className="text-[14px] font-bold text-plum-muted hover:text-red-600"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-dashed border-brand/35 bg-section/30 p-2">
              <input
                type="color"
                value={newWrapColorHex}
                onChange={(e) => setNewWrapColorHex(e.target.value)}
                aria-label="Pick gift wrap color"
                className="h-8 w-8 shrink-0 cursor-pointer rounded-full border border-line bg-white p-0.5"
              />
              <input
                type="text"
                maxLength={60}
                value={newWrapName}
                onChange={(e) => setNewWrapName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addProductWrapOption();
                  }
                }}
                placeholder="Wrap design or color name (e.g. Floral Gold Foil, Velvet Red)"
                className={`${fieldClasses} min-w-[200px] flex-1`}
              />
              {newWrapImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={newWrapImageUrl}
                  alt="New wrap paper design preview"
                  className="h-8 w-8 shrink-0 rounded-[8px] border border-line bg-white object-cover"
                />
              ) : null}
              <label className="cursor-pointer rounded-full border border-line bg-white px-3 py-1.5 text-[11.5px] font-semibold text-plum hover:border-brand">
                {uploadingKey === "product-wrap-new"
                  ? "Uploading…"
                  : newWrapImageUrl
                    ? "Change Photo"
                    : "+ Upload Paper Photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    void uploadSwatchImage(file, "product-wrap-new", (url) =>
                      setNewWrapImageUrl(url),
                    );
                  }}
                />
              </label>
              <button
                type="button"
                disabled={!newWrapName.trim() || customWrapOptions.length >= 20}
                onClick={addProductWrapOption}
                className="rounded-full border border-brand px-3.5 py-1.5 text-[12px] font-bold text-brand hover:bg-section disabled:opacity-50"
              >
                + Add Wrap Design
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* WhatsApp "Book Now" Button Toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-brand/25 bg-white p-3">
        <label className="flex cursor-pointer items-center gap-2 text-[13px] font-bold text-plum">
          <input
            type="checkbox"
            checked={value.whatsappBooking?.enabled ?? true}
            onChange={(e) =>
              onChange({
                ...value,
                whatsappBooking: {
                  enabled: e.target.checked,
                  label: value.whatsappBooking?.label || "Book Now on WhatsApp",
                },
              })
            }
          />
          <span>Show &ldquo;Book Now&rdquo; WhatsApp Button</span>
        </label>
        {(value.whatsappBooking?.enabled ?? true) ? (
          <input
            type="text"
            value={value.whatsappBooking?.label ?? "Book Now on WhatsApp"}
            maxLength={60}
            onChange={(e) =>
              onChange({
                ...value,
                whatsappBooking: {
                  enabled: true,
                  label: e.target.value,
                },
              })
            }
            placeholder="Book Now on WhatsApp"
            className={fieldClasses}
          />
        ) : null}
      </div>
      </>
      ) : null}
    </div>
  );
}
