"use client";

import { useState } from "react";
import type { CustomizationField } from "@/config/personalization";
import { Icon } from "@/components/ui/Icon";

const inputClasses =
  "w-full rounded-[12px] border border-line bg-white px-4 py-3 font-body text-[15px] text-plum shadow-soft outline-none transition-all placeholder:text-plum-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/20";

export function ScalarFieldInput({
  field,
  value,
  onChange,
}: {
  field: CustomizationField;
  value: string;
  onChange: (next: string) => void;
}) {
  const [locating, setLocating] = useState(false);

  if (field.type === "textarea") {
    const maxLen = field.maxLimit ?? field.maxLength ?? 500;
    return (
      <div className="flex flex-col gap-1">
        <textarea
          id={`dyn-${field.id}`}
          rows={3}
          maxLength={maxLen}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
        <span className="text-right font-body text-[11.5px] text-plum-muted">
          {value.length} / {maxLen} chars
        </span>
      </div>
    );
  }

  if (field.type === "number") {
    return (
      <input
        id={`dyn-${field.id}`}
        type="number"
        min={field.minLimit}
        max={field.maxLimit}
        step={field.validation?.step ?? 1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder || "Enter number"}
        className={inputClasses}
      />
    );
  }

  if (field.type === "range") {
    const min = field.minLimit ?? 0;
    const max = field.maxLimit ?? 100;
    const step = field.validation?.step ?? 1;
    const current = value === "" ? String(min) : value;
    return (
      <div className="flex items-center gap-3 rounded-[12px] border border-line bg-surface/60 px-4 py-2.5">
        <span className="font-mono text-[12px] font-bold text-plum-muted">{min}</span>
        <input
          id={`dyn-${field.id}`}
          type="range"
          min={min}
          max={max}
          step={step}
          value={current}
          onChange={(e) => onChange(e.target.value)}
          className="h-2 flex-1 cursor-pointer accent-brand"
        />
        <span className="min-w-[44px] rounded-full bg-brand px-2.5 py-0.5 text-center font-mono text-[12px] font-bold text-white">
          {current}
        </span>
      </div>
    );
  }

  if (field.type === "date" || field.type === "time" || field.type === "datetime") {
    const inputType =
      field.type === "datetime"
        ? "datetime-local"
        : field.type === "time"
          ? "time"
          : "date";
    return (
      <input
        id={`dyn-${field.id}`}
        type={inputType}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClasses}
      />
    );
  }

  if (field.type === "location") {
    return (
      <div className="flex flex-wrap gap-2">
        <input
          id={`dyn-${field.id}`}
          type="text"
          maxLength={200}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || "City, place or coordinates (e.g. Mumbai, 19.07° N)"}
          className={`${inputClasses} min-w-[200px] flex-1`}
        />
        {typeof navigator !== "undefined" && "geolocation" in navigator ? (
          <button
            type="button"
            disabled={locating}
            onClick={() => {
              setLocating(true);
              navigator.geolocation.getCurrentPosition(
                (pos) => {
                  const lat = pos.coords.latitude.toFixed(4);
                  const lng = pos.coords.longitude.toFixed(4);
                  onChange(`${lat}° N, ${lng}° E`);
                  setLocating(false);
                },
                () => setLocating(false),
                { timeout: 6000 },
              );
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-[12px] border border-brand bg-white px-3.5 py-2 font-body text-[12.5px] font-semibold text-brand hover:bg-section disabled:opacity-60"
          >
            <Icon name="my_location" className="text-[16px]" />
            {locating ? "Locating…" : "Pin GPS"}
          </button>
        ) : null}
      </div>
    );
  }

  const htmlType =
    field.type === "email"
      ? "email"
      : field.type === "phone"
        ? "tel"
        : field.type === "url"
          ? "url"
          : "text";

  return (
    <input
      id={`dyn-${field.id}`}
      type={htmlType}
      inputMode={field.type === "phone" ? "tel" : undefined}
      maxLength={field.maxLimit ?? field.maxLength ?? 160}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
      className={inputClasses}
    />
  );
}
