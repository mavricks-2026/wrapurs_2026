"use client";

import { useEffect } from "react";

/**
 * StudioDrawer — responsive right-hand slide-over editor panel for the Visual
 * Storefront Studio so the admin stays anchored to the website canvas.
 */
export function StudioDrawer({
  open,
  title,
  subtitle,
  onClose,
  wide = false,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-plum/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative z-10 flex h-full w-full flex-col bg-white shadow-2xl ${
          wide ? "max-w-2xl" : "max-w-lg"
        }`}
      >
        <header className="flex items-start justify-between gap-3 border-b border-line bg-section/70 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-[24px] leading-tight text-plum">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[13px] text-plum-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor panel"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-[18px] font-bold text-plum hover:border-brand hover:text-brand"
          >
            ✕
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </aside>
    </div>
  );
}
