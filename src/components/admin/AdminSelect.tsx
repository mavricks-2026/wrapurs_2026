"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export type AdminSelectOption = {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
};

/**
 * AdminSelect — WrapUrs-themed custom dropdown replacing browser-native <select>.
 * Supports grouped options, optional search for long lists, keyboard Escape,
 * and hidden input `name` for GET filter forms.
 */
export function AdminSelect({
  value,
  defaultValue = "",
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
  searchable,
  name,
  ariaLabel,
  className = "",
  triggerClassName = "",
}: {
  value?: string;
  defaultValue?: string;
  onChange?: (nextValue: string) => void;
  options: AdminSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  name?: string;
  ariaLabel?: string;
  className?: string;
  triggerClassName?: string;
}) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = value !== undefined ? value : internalValue;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  const showSearch = searchable ?? options.length >= 10;
  const selected = options.find((o) => o.value === currentValue);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.group && o.group.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const grouped = useMemo(() => {
    const sections: { group: string | null; items: AdminSelectOption[] }[] = [];
    for (const item of filtered) {
      const g = item.group ?? null;
      const existing = sections.find((s) => s.group === g);
      if (existing) {
        existing.items.push(item);
      } else {
        sections.push({ group: g, items: [item] });
      }
    }
    return sections;
  }, [filtered]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {name ? <input type="hidden" name={name} value={currentValue} /> : null}
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          if (!disabled) {
            setOpen((v) => !v);
            setQuery("");
          }
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-[12px] border bg-white px-3.5 py-2 text-left text-[13.5px] font-medium text-plum transition-all outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          open
            ? "border-brand ring-2 ring-brand/20"
            : "border-line hover:border-brand/60"
        } ${triggerClassName}`}
      >
        <span className={`truncate ${selected ? "text-plum" : "text-plum-muted"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <Icon
          name="expand_more"
          className={`shrink-0 text-[18px] text-plum-muted transition-transform duration-200 ${
            open ? "rotate-180 text-brand" : ""
          }`}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 min-w-[200px] overflow-hidden rounded-[16px] border border-line bg-white shadow-card"
        >
          {showSearch ? (
            <div className="border-b border-line/70 bg-surface p-2">
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search options…"
                className="w-full rounded-[10px] border border-line bg-white px-2.5 py-1.5 text-[12.5px] text-plum outline-none focus:border-brand"
              />
            </div>
          ) : null}

          <div className="max-h-60 overflow-y-auto p-1.5">
            {grouped.length === 0 ? (
              <p className="px-3 py-2 text-center text-[12px] text-plum-muted">
                No matching options
              </p>
            ) : (
              grouped.map((section, sIdx) => (
                <div key={section.group ?? `ungrouped-${sIdx}`} className={sIdx > 0 ? "mt-1 border-t border-line/50 pt-1" : ""}>
                  {section.group ? (
                    <div className="px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-plum-muted">
                      {section.group}
                    </div>
                  ) : null}
                  {section.items.map((opt) => {
                    const isSelected = opt.value === currentValue;
                    return (
                      <button
                        key={`${section.group ?? ""}-${opt.value}-${opt.label}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={opt.disabled}
                        onClick={() => {
                          if (opt.disabled) return;
                          if (value === undefined) setInternalValue(opt.value);
                          onChange?.(opt.value);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          isSelected
                            ? "bg-section font-semibold text-brand-dark"
                            : "text-plum hover:bg-section/60"
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {isSelected ? (
                          <Icon name="check" className="shrink-0 text-[16px] text-brand" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
