"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteSettings } from "@/services/settings.service";

const DISMISS_KEY = "wrapurs_promo_dismissed_at";

export function MarketingPopup({ marketing }: { marketing: SiteSettings["marketing"] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!marketing.popupEnabled) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/login") || pathname.startsWith("/checkout")) {
      return;
    }
    try {
      const last = Number(localStorage.getItem(DISMISS_KEY) ?? "0");
      if (Date.now() - last < 24 * 60 * 60 * 1000) return;
    } catch {
      // ignore storage errors
    }
    const timer = setTimeout(() => setOpen(true), 1800);
    return () => clearTimeout(timer);
  }, [marketing.popupEnabled, pathname]);

  function dismiss() {
    setOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={marketing.popupTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close offer popup"
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-plum shadow-sm hover:bg-section"
        >
          ✕
        </button>

        {marketing.popupImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={marketing.popupImageUrl}
            alt={marketing.popupTitle}
            className="h-44 w-full object-cover"
          />
        ) : null}

        <div className="flex flex-col gap-3 p-6 text-center">
          <h2 className="font-display text-[26px] font-semibold leading-tight text-plum">
            {marketing.popupTitle}
          </h2>
          <p className="font-body text-[14px] text-plum-muted">{marketing.popupBody}</p>
          {marketing.popupCouponCode ? (
            <div className="mx-auto rounded-full border border-dashed border-brand bg-section px-4 py-1.5 font-mono text-[14px] font-bold tracking-wider text-brand-dark">
              Code: {marketing.popupCouponCode}
            </div>
          ) : null}
          <Link
            href={marketing.popupCtaHref || "/shop"}
            onClick={dismiss}
            className="mt-1 inline-flex items-center justify-center rounded-full bg-brand px-6 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            {marketing.popupCtaLabel || "Explore Gifts"}
          </Link>
        </div>
      </div>
    </div>
  );
}
