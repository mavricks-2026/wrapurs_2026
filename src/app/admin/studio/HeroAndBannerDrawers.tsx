"use client";

import { useRef, useState } from "react";
import type {
  HeroBannerSize,
  HeroSlide,
  HeroTransitionEffect,
  SiteSettings,
} from "@/services/settings.service";
import type { HeroLinkOption } from "../settings/SettingsManager";

const inputClasses =
  "w-full rounded-[12px] border border-line bg-white px-3.5 py-2 text-[14px] text-plum outline-none focus:border-brand";

const THEME_PRESETS: { name: string; theme: SiteSettings["theme"] }[] = [
  {
    name: "Lavender Rose (Default)",
    theme: {
      brandColor: "#B96CB4",
      brandDarkColor: "#8E4B8A",
      surfaceBg: "#FFFBFD",
      sectionBg: "#FBF4FA",
    },
  },
  {
    name: "Blush Pink",
    theme: {
      brandColor: "#E15B7E",
      brandDarkColor: "#B5385A",
      surfaceBg: "#FFFAFA",
      sectionBg: "#FFF0F4",
    },
  },
  {
    name: "Warm Gold & Wine",
    theme: {
      brandColor: "#A85D6E",
      brandDarkColor: "#7E3A4A",
      surfaceBg: "#FFFDF9",
      sectionBg: "#FAF3EC",
    },
  },
  {
    name: "Sage Botanical",
    theme: {
      brandColor: "#5D8A72",
      brandDarkColor: "#3E6651",
      surfaceBg: "#FBFDFC",
      sectionBg: "#F0F6F2",
    },
  },
];

export function AnnouncementDrawerContent({
  settings,
  onSave,
}: {
  settings: SiteSettings;
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [enabled, setEnabled] = useState(settings.announcement.enabled);
  const [text, setText] = useState(settings.announcement.text);
  const [link, setLink] = useState(settings.announcement.link);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({ announcement: { enabled, text, link } });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex cursor-pointer items-center gap-2.5 rounded-[14px] border border-line bg-surface p-3.5 text-[14px] font-bold text-plum">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        Show top announcement strip on store
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Banner Message
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={inputClasses}
          placeholder="✨ Free Delivery Across India on Orders Above ₹499"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Click Destination Link (optional)
        <input
          type="text"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          className={inputClasses}
          placeholder="/shop or /offers"
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Banner…" : "Save Announcement Banner"}
      </button>
    </form>
  );
}

export function HeroTextDrawerContent({
  settings,
  linkOptions,
  onSave,
}: {
  settings: SiteSettings;
  linkOptions: HeroLinkOption[];
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [hero, setHero] = useState(settings.hero);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({ hero });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Main Headline
        <input
          type="text"
          value={hero.title}
          onChange={(e) => setHero((p) => ({ ...p, title: e.target.value }))}
          className={inputClasses}
          required
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Highlighted Word (shown in brand accent color)
        <input
          type="text"
          value={hero.highlight}
          onChange={(e) => setHero((p) => ({ ...p, highlight: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Subtitle Description
        <textarea
          rows={3}
          value={hero.subtitle}
          onChange={(e) => setHero((p) => ({ ...p, subtitle: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Primary Button Label
          <input
            type="text"
            value={hero.primaryCtaLabel}
            onChange={(e) => setHero((p) => ({ ...p, primaryCtaLabel: e.target.value }))}
            className={inputClasses}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Primary Button Goes To
          <select
            value={
              linkOptions.some((l) => l.href === hero.primaryCtaHref)
                ? hero.primaryCtaHref
                : "__custom__"
            }
            onChange={(e) => {
              if (e.target.value !== "__custom__") {
                setHero((p) => ({ ...p, primaryCtaHref: e.target.value }));
              }
            }}
            className={inputClasses}
          >
            {linkOptions.map((opt) => (
              <option key={opt.href} value={opt.href}>
                {opt.group}: {opt.label}
              </option>
            ))}
            <option value="__custom__">{hero.primaryCtaHref}</option>
          </select>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Secondary Button Label
          <input
            type="text"
            value={hero.secondaryCtaLabel}
            onChange={(e) => setHero((p) => ({ ...p, secondaryCtaLabel: e.target.value }))}
            className={inputClasses}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Secondary Button Link
          <input
            type="text"
            value={hero.secondaryCtaHref}
            onChange={(e) => setHero((p) => ({ ...p, secondaryCtaHref: e.target.value }))}
            className={inputClasses}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Hero Text…" : "Save Hero Text & Buttons"}
      </button>
    </form>
  );
}

export function HeroSlidesDrawerContent({
  settings,
  linkOptions,
  onSave,
}: {
  settings: SiteSettings;
  linkOptions: HeroLinkOption[];
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const initialSlides: HeroSlide[] =
    settings.hero.slides?.length > 0
      ? settings.hero.slides
      : [{ imageUrl: settings.hero.imageUrl, href: settings.hero.primaryCtaHref || "/shop" }];

  const [slides, setSlides] = useState<HeroSlide[]>(initialSlides);
  const [bannerSize, setBannerSize] = useState<HeroBannerSize>(
    settings.hero.bannerSize ?? "standard",
  );
  const [desktopHeightPx, setDesktopHeightPx] = useState<number>(
    settings.hero.desktopHeightPx ?? 480,
  );
  const [mobileHeightPx, setMobileHeightPx] = useState<number>(
    settings.hero.mobileHeightPx ?? 240,
  );
  const [imageFit, setImageFit] = useState<"cover" | "contain">(
    settings.hero.imageFit ?? "cover",
  );
  const [transitionEffect, setTransitionEffect] = useState<HeroTransitionEffect>(
    settings.hero.transitionEffect ?? "slide",
  );
  const [autoPlaySeconds, setAutoPlaySeconds] = useState<number>(
    settings.hero.autoPlaySeconds ?? 4.5,
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const pages = linkOptions.filter((l) => l.group === "Pages");
  const products = linkOptions.filter((l) => l.group === "Products");
  const categories = linkOptions.filter((l) => l.group === "Categories");

  async function uploadSlidePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const added: HeroSlide[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.url) {
          throw new Error(payload.message || "Failed to upload photo.");
        }
        added.push({
          imageUrl: payload.url as string,
          href: settings.hero.primaryCtaHref || "/shop",
        });
      }
      setSlides((prev) => [...prev, ...added].slice(0, 12));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function move(idx: number, dir: -1 | 1) {
    setSlides((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = slides
      .map((s) => ({
        imageUrl: s.imageUrl.trim(),
        ...(s.mobileImageUrl?.trim() ? { mobileImageUrl: s.mobileImageUrl.trim() } : {}),
        href: s.href.trim() || "/shop",
        ...(s.ctaLabel?.trim() ? { ctaLabel: s.ctaLabel.trim() } : {}),
      }))
      .filter((s) => s.imageUrl.length > 0);
    if (cleaned.length === 0) {
      setError("Keep at least 1 photo in the hero showcase.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave({
        hero: {
          ...settings.hero,
          slides: cleaned,
          images: cleaned.map((s) => s.imageUrl),
          imageUrl: cleaned[0].imageUrl,
          bannerSize,
          desktopHeightPx,
          mobileHeightPx,
          imageFit,
          transitionEffect,
          autoPlaySeconds,
        },
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="rounded-[14px] border border-line bg-surface p-3.5">
        <p className="text-[13.5px] font-bold text-plum">Banner Size &amp; Transition Effects</p>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Banner Size
            <select
              value={bannerSize}
              onChange={(e) => setBannerSize(e.target.value as HeroBannerSize)}
              className={inputClasses}
            >
              <option value="compact">Compact (Short)</option>
              <option value="standard">Standard (Recommended)</option>
              <option value="tall">Tall (Large)</option>
              <option value="custom">Custom Height (px)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Image Fit
            <select
              value={imageFit}
              onChange={(e) => setImageFit(e.target.value as "cover" | "contain")}
              className={inputClasses}
            >
              <option value="cover">Fill Width (Cover)</option>
              <option value="contain">Show Full Image (No Crop)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Transition Effect
            <select
              value={transitionEffect}
              onChange={(e) => setTransitionEffect(e.target.value as HeroTransitionEffect)}
              className={inputClasses}
            >
              <option value="slide">Slide (Left / Right)</option>
              <option value="fade">Smooth Fade</option>
              <option value="zoom">Zoom In / Out</option>
              <option value="flip">3D Flip</option>
              <option value="ken-burns">Ken Burns (Slow Zoom)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Auto-Slide Speed
            <select
              value={String(autoPlaySeconds)}
              onChange={(e) => setAutoPlaySeconds(Number(e.target.value))}
              className={inputClasses}
            >
              <option value="0">Off (Manual Only)</option>
              <option value="3">Fast (3s)</option>
              <option value="4.5">Normal (4.5s)</option>
              <option value="6">Relaxed (6s)</option>
              <option value="8">Slow (8s)</option>
            </select>
          </label>
        </div>

        {bannerSize === "custom" ? (
          <div className="mt-3 grid gap-2.5 border-t border-line/60 pt-2.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Desktop Height ({desktopHeightPx} px)
              <input
                type="range"
                min={240}
                max={800}
                step={10}
                value={desktopHeightPx}
                onChange={(e) => setDesktopHeightPx(Number(e.target.value))}
                className="accent-brand"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
              Mobile Height ({mobileHeightPx} px)
              <input
                type="range"
                min={160}
                max={520}
                step={10}
                value={mobileHeightPx}
                onChange={(e) => setMobileHeightPx(Number(e.target.value))}
                className="accent-brand"
              />
            </label>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-dashed border-brand/40 bg-section/60 p-3.5">
        <div>
          <p className="text-[13.5px] font-bold text-plum">Upload Full-Width Hero Banners</p>
          <p className="text-[12px] text-plum-muted">
            Recommended wide banner: 1920 × 600 px. Visitors can swipe and click to shop.
          </p>
        </div>
        <button
          type="button"
          disabled={uploading || slides.length >= 12}
          onClick={() => fileRef.current?.click()}
          className="rounded-full bg-brand px-4 py-2 text-[12.5px] font-bold text-white hover:bg-brand-dark disabled:opacity-50"
        >
          {uploading ? "Uploading…" : "+ Upload Photo"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={uploadSlidePhotos}
        />
      </div>

      {error ? <p className="text-[13px] font-semibold text-red-600">{error}</p> : null}

      <div className="flex flex-col gap-3">
        {slides.map((slide, idx) => {
          const isKnownHref = linkOptions.some((o) => o.href === slide.href);
          return (
            <div
              key={`${slide.imageUrl}-${idx}`}
              className="flex flex-col gap-2.5 rounded-[14px] border border-line bg-surface/60 p-3"
            >
              <div className="flex items-center gap-3">
                <div className="h-14 w-12 shrink-0 overflow-hidden rounded-t-full rounded-b-[10px] border border-line bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.imageUrl}
                    alt={`Slide ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-bold text-plum">Slide #{idx + 1}</p>
                  <input
                    type="text"
                    value={slide.imageUrl}
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, imageUrl: e.target.value } : s)),
                      )
                    }
                    className="mt-1 w-full rounded-[8px] border border-line bg-white px-2.5 py-1 text-[12px] text-plum outline-none focus:border-brand"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-bold disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === slides.length - 1}
                      onClick={() => move(idx, 1)}
                      className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-bold disabled:opacity-40"
                    >
                      ↓
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={slides.length <= 1}
                    onClick={() => setSlides((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-semibold text-red-600 disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1 border-t border-line/60 pt-2">
                <label className="text-[11.5px] font-bold text-plum-muted">
                  When customer clicks this photo, open:
                </label>
                <select
                  value={isKnownHref ? slide.href : "__custom__"}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSlides((prev) =>
                      prev.map((s, i) =>
                        i === idx
                          ? { ...s, href: val === "__custom__" ? (isKnownHref ? "" : s.href) : val }
                          : s,
                      ),
                    );
                  }}
                  className={inputClasses}
                >
                  {pages.length > 0 ? (
                    <optgroup label="Store Pages">
                      {pages.map((opt) => (
                        <option key={opt.href} value={opt.href}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  {products.length > 0 ? (
                    <optgroup label="Products">
                      {products.map((opt) => (
                        <option key={opt.href} value={opt.href}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  {categories.length > 0 ? (
                    <optgroup label="Categories">
                      {categories.map((opt) => (
                        <option key={opt.href} value={opt.href}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  <option value="__custom__">Custom URL…</option>
                </select>
                {!isKnownHref ? (
                  <input
                    type="text"
                    value={slide.href}
                    placeholder="/product/your-slug or /shop"
                    onChange={(e) =>
                      setSlides((prev) =>
                        prev.map((s, i) => (i === idx ? { ...s, href: e.target.value } : s)),
                      )
                    }
                    className={inputClasses}
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Hero Photos…" : "Save Hero Photos & Links"}
      </button>
    </form>
  );
}

export function ThemeDrawerContent({
  theme,
  onPreviewChange,
  onSave,
}: {
  theme: SiteSettings["theme"];
  onPreviewChange: (next: SiteSettings["theme"]) => void;
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({ theme });
    } finally {
      setBusy(false);
    }
  }

  const swatches: { key: keyof SiteSettings["theme"]; label: string }[] = [
    { key: "brandColor", label: "Primary Accent (Buttons & Highlights)" },
    { key: "brandDarkColor", label: "Hover / Dark Accent" },
    { key: "surfaceBg", label: "Page Surface Background" },
    { key: "sectionBg", label: "Soft Section Tint" },
  ];

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div>
        <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-plum-muted">
          1-Click Color Themes
        </p>
        <div className="grid grid-cols-2 gap-2">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onPreviewChange(preset.theme)}
              className="flex items-center gap-2 rounded-[12px] border border-line bg-white px-3 py-2 text-left text-[12.5px] font-semibold text-plum hover:border-brand"
            >
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                style={{ backgroundColor: preset.theme.brandColor }}
              />
              <span className="truncate">{preset.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-4">
        {swatches.map(({ key, label }) => (
          <label
            key={key}
            className="flex items-center justify-between gap-3 rounded-[12px] border border-line bg-surface/60 px-3 py-2 text-[13px] font-semibold text-plum"
          >
            <span>{label}</span>
            <input
              type="color"
              value={theme[key]}
              onChange={(e) => onPreviewChange({ ...theme, [key]: e.target.value })}
              className="h-8 w-12 cursor-pointer rounded border border-line bg-white"
            />
          </label>
        ))}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Theme…" : "Save Website Colors"}
      </button>
    </form>
  );
}
