"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CURATED_FONT_OPTIONS,
  FONT_FAMILY_MAP,
  parseStringArray,
  type CustomizationField,
} from "@/config/personalization";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

const inputClasses =
  "w-full rounded-[12px] border border-line bg-white px-4 py-3 font-body text-[14.5px] text-plum shadow-soft outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand/20";

export function ChoiceFieldInput({
  field,
  value,
  onChange,
}: {
  field: CustomizationField;
  value: string;
  onChange: (next: string) => void;
}) {
  const options = useMemo(() => field.options ?? [], [field.options]);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // 1. Toggle switch
  if (field.type === "toggle") {
    const on = value === "true";
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(on ? "false" : "true")}
        className="inline-flex w-fit items-center gap-2.5 text-left"
      >
        <span
          className={cn(
            "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors",
            on ? "bg-brand" : "bg-line",
          )}
        >
          <span
            className={cn(
              "h-5 w-5 rounded-full bg-white shadow transition-transform",
              on ? "translate-x-5" : "translate-x-0",
            )}
          />
        </span>
        <span
          className={cn(
            "font-body text-[13.5px] font-semibold",
            on ? "text-brand-dark" : "text-plum-muted",
          )}
        >
          {on ? "Yes" : "No"}
        </span>
      </button>
    );
  }

  // 2. Single Checkbox
  if (field.type === "checkbox") {
    const checked = value === "true";
    return (
      <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-line bg-surface/50 px-3.5 py-2.5 font-body text-[14px] font-semibold text-plum">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked ? "true" : "false")}
          className="h-4 w-4 accent-brand"
        />
        <span>{field.placeholder || `Yes, enable ${field.label}`}</span>
      </label>
    );
  }

  // 3. Colour picker
  if (field.type === "color_picker") {
    const hex = value || "#B96CB4";
    return (
      <div className="flex items-center gap-3 rounded-[12px] border border-line bg-white px-3.5 py-2 shadow-soft">
        <input
          id={`dyn-${field.id}`}
          type="color"
          value={hex}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-line bg-transparent p-0.5"
        />
        <span className="font-mono text-[13px] font-bold uppercase text-plum">{hex}</span>
      </div>
    );
  }

  // 4. Dropdown (Single select)
  if (field.type === "select") {
    return (
      <select
        id={`dyn-${field.id}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClasses}
      >
        <option value="">{field.placeholder || `Select ${field.label}…`}</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.value} disabled={opt.inStock === false}>
            {opt.label}
            {opt.priceDeltaInr ? ` (+ ₹${opt.priceDeltaInr})` : ""}
            {opt.inStock === false ? " (Out of stock)" : ""}
          </option>
        ))}
      </select>
    );
  }

  // 5. Searchable dropdown
  if (field.type === "searchable_select") {
    const filtered = options.filter((o) =>
      o.label.toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          className={`${inputClasses} flex items-center justify-between text-left`}
        >
          <span className={value ? "font-semibold text-plum" : "text-plum-muted/70"}>
            {value || field.placeholder || `Search & select ${field.label}…`}
          </span>
          <Icon name={dropdownOpen ? "expand_less" : "expand_more"} className="text-[20px]" />
        </button>
        {dropdownOpen ? (
          <div className="mt-1.5 rounded-[14px] border border-brand/30 bg-white p-2.5 shadow-card">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type to search options…"
              className="mb-2 w-full rounded-[10px] border border-line px-3 py-1.5 font-body text-[13.5px] outline-none focus:border-brand"
            />
            <div className="max-h-48 space-y-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="px-2 py-2 text-center text-[12.5px] text-plum-muted">
                  No matching options
                </p>
              ) : (
                filtered.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.inStock === false}
                    onClick={() => {
                      onChange(opt.value);
                      setDropdownOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13.5px] transition-colors",
                      value === opt.value
                        ? "bg-brand text-white font-bold"
                        : "text-plum hover:bg-section",
                    )}
                  >
                    <span>{opt.label}</span>
                    {opt.priceDeltaInr ? (
                      <span className="text-[12px] opacity-85">+ ₹{opt.priceDeltaInr}</span>
                    ) : null}
                  </button>
                ))
              )}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  // 6. Dependent dropdown (Parent -> Child)
  if (field.type === "dependent_select") {
    let parsed: { parent?: string; child?: string } = {};
    try {
      parsed = value ? (JSON.parse(value) as { parent?: string; child?: string }) : {};
    } catch {
      parsed = {};
    }
    const parentChoices = Array.from(
      new Set(options.map((o) => o.parentValue?.trim()).filter(Boolean) as string[]),
    );
    const childChoices = options.filter(
      (o) => !parsed.parent || o.parentValue?.trim() === parsed.parent,
    );

    return (
      <div className="grid gap-2.5 sm:grid-cols-2">
        <select
          value={parsed.parent ?? ""}
          aria-label={field.validation?.parentLabel || "Select category"}
          onChange={(e) =>
            onChange(JSON.stringify({ parent: e.target.value, child: "" }))
          }
          className={inputClasses}
        >
          <option value="">
            Select {field.validation?.parentLabel || "Brand"}…
          </option>
          {parentChoices.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={parsed.child ?? ""}
          disabled={parentChoices.length > 0 && !parsed.parent}
          aria-label={field.validation?.childLabel || "Select option"}
          onChange={(e) =>
            onChange(JSON.stringify({ parent: parsed.parent ?? "", child: e.target.value }))
          }
          className={`${inputClasses} disabled:opacity-60`}
        >
          <option value="">
            Select {field.validation?.childLabel || "Model"}…
          </option>
          {childChoices.map((opt) => (
            <option key={opt.id} value={opt.value} disabled={opt.inStock === false}>
              {opt.label}
              {opt.priceDeltaInr ? ` (+ ₹${opt.priceDeltaInr})` : ""}
            </option>
          ))}
        </select>
      </div>
    );
  }

  // 7. Dropdown (Multi-select) & Checkbox Group
  if (field.type === "multiselect" || field.type === "checkbox_group") {
    const selected = parseStringArray(value);
    const toggleItem = (optVal: string) => {
      const exists = selected.includes(optVal);
      const next = exists ? selected.filter((v) => v !== optVal) : [...selected, optVal];
      onChange(JSON.stringify(next));
    };

    return (
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const checked = selected.includes(opt.value);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={opt.inStock === false}
              onClick={() => toggleItem(opt.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[10px] border px-3 py-2 font-body text-[13px] font-semibold transition-all",
                checked
                  ? "border-brand bg-section text-brand-dark ring-1 ring-brand"
                  : "border-line bg-white text-plum hover:border-brand",
                opt.inStock === false && "cursor-not-allowed opacity-50 line-through",
              )}
            >
              <Icon
                name={checked ? "check_box" : "check_box_outline_blank"}
                className="text-[18px] text-brand"
              />
              <span>{opt.label}</span>
              {opt.priceDeltaInr ? (
                <span className="text-[11.5px] text-plum-muted">(+ ₹{opt.priceDeltaInr})</span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  // 8. Radio buttons
  if (field.type === "radio") {
    return (
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <motion.button
              key={opt.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              disabled={opt.inStock === false}
              onClick={() => onChange(opt.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 font-body text-[13.5px] font-semibold transition-all",
                active
                  ? "border-plum bg-plum text-white shadow-soft"
                  : "border-line bg-white text-plum hover:border-brand",
                opt.inStock === false && "cursor-not-allowed opacity-50 line-through",
              )}
            >
              <span>{opt.label}</span>
              {opt.priceDeltaInr ? (
                <span className={active ? "text-white/85" : "text-plum-muted"}>
                  (+ ₹{opt.priceDeltaInr})
                </span>
              ) : null}
            </motion.button>
          );
        })}
      </div>
    );
  }

  // 9. Font Picker
  if (field.type === "font_picker") {
    const fontChoices =
      options.length > 0
        ? options
        : CURATED_FONT_OPTIONS.map((f, i) => ({
            id: `font-${i}`,
            label: f.label,
            value: f.value,
            priceDeltaInr: 0,
            inStock: true,
          }));
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {fontChoices.map((opt) => {
          const active = value === opt.value;
          const cssFont = FONT_FAMILY_MAP[opt.label.toLowerCase()] ?? "inherit";
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.value)}
              className={cn(
                "flex items-center justify-between rounded-[12px] border px-3.5 py-2.5 text-left transition-all",
                active
                  ? "border-brand bg-section ring-1 ring-brand shadow-soft"
                  : "border-line bg-white hover:border-brand/60",
              )}
            >
              <div>
                <p style={{ fontFamily: cssFont }} className="text-[17px] leading-snug text-plum">
                  Forever Yours
                </p>
                <p className="text-[11px] font-semibold text-plum-muted">{opt.label}</p>
              </div>
              {opt.priceDeltaInr ? (
                <span className="text-[11.5px] font-bold text-brand-dark">
                  + ₹{opt.priceDeltaInr}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  // 10. Colour Swatches & Image Swatches
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {options.map((opt) => {
        const active = value === opt.value;
        const available = opt.inStock !== false;
        const useImage = field.type === "image_swatches" || Boolean(opt.imageUrl);

        if (useImage && opt.imageUrl) {
          return (
            <motion.button
              key={opt.id}
              type="button"
              disabled={!available}
              whileTap={available ? { scale: 0.94 } : undefined}
              onClick={() => onChange(opt.value)}
              title={`${opt.label}${opt.priceDeltaInr ? ` (+ ₹${opt.priceDeltaInr})` : ""}`}
              className={cn(
                "flex items-center gap-2 rounded-[12px] border p-1.5 pr-3 transition-all",
                active
                  ? "border-brand bg-section ring-1 ring-brand shadow-soft"
                  : "border-line bg-white hover:border-brand",
                !available && "cursor-not-allowed opacity-50 line-through",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={opt.imageUrl}
                alt={opt.label}
                className="h-9 w-9 rounded-[8px] border border-line object-cover"
              />
              <span className="text-[12.5px] font-semibold text-plum">{opt.label}</span>
              {opt.priceDeltaInr ? (
                <span className="text-[11px] font-bold text-brand-dark">
                  + ₹{opt.priceDeltaInr}
                </span>
              ) : null}
            </motion.button>
          );
        }

        return (
          <motion.button
            key={opt.id}
            type="button"
            disabled={!available}
            whileTap={available ? { scale: 0.9 } : undefined}
            onClick={() => onChange(opt.value)}
            title={opt.label}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-all",
              active
                ? "border-plum bg-plum text-white shadow-soft"
                : "border-line bg-white text-plum hover:border-brand",
              !available && "cursor-not-allowed opacity-50 line-through",
            )}
          >
            <span
              className="h-4 w-4 rounded-full border border-black/15"
              style={{ backgroundColor: opt.colorHex ?? "#B96CB4" }}
            />
            <span>{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
