"use client";

import { useRef, useState } from "react";
import type { AboutPillar, SiteSettings } from "@/services/settings.service";
import { Icon } from "@/components/ui/Icon";

const inputClasses =
  "w-full rounded-[12px] border border-line bg-white px-3.5 py-2 text-[14px] text-plum outline-none focus:border-brand";

const PILLAR_ICONS = [
  "volunteer_activism",
  "visibility",
  "featured_seasonal_and_gifts",
  "auto_awesome",
  "local_shipping",
  "verified_user",
  "favorite",
  "palette",
];

export function ShopHeroDrawerContent({
  shopPage,
  onSave,
}: {
  shopPage: SiteSettings["shopPage"];
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [form, setForm] = useState(shopPage);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.message || "Could not upload image.");
      }
      setForm((p) => ({ ...p, image: data.url as string }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({ shopPage: form });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Shop Page Headline *
        <input
          type="text"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          className={inputClasses}
          required
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Highlight Word
        <input
          type="text"
          value={form.highlight}
          onChange={(e) => setForm((p) => ({ ...p, highlight: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Subtitle Description
        <textarea
          rows={3}
          value={form.subtitle}
          onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Highlight Pill 1
          <input
            type="text"
            value={form.stat1}
            onChange={(e) => setForm((p) => ({ ...p, stat1: e.target.value }))}
            className={inputClasses}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Highlight Pill 2
          <input
            type="text"
            value={form.stat2}
            onChange={(e) => setForm((p) => ({ ...p, stat2: e.target.value }))}
            className={inputClasses}
          />
        </label>
      </div>

      <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface/60 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-bold text-plum">Banner Photo</span>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-brand-dark disabled:opacity-50"
          >
            {uploading ? "Uploading…" : "Upload New Photo"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={uploadPhoto}
          />
        </div>
        <div className="flex items-center gap-3">
          {form.image ? (
            <div className="h-14 w-12 shrink-0 overflow-hidden rounded-t-full rounded-b-[8px] border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.image} alt="" className="h-full w-full object-cover" />
            </div>
          ) : null}
          <input
            type="text"
            value={form.image}
            onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
            className={inputClasses}
            placeholder="/images/shop/hero.jpg"
          />
        </div>
        {uploadError ? <p className="text-[12px] font-semibold text-red-600">{uploadError}</p> : null}
      </div>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Photo Badge Label
        <input
          type="text"
          value={form.imageBadge}
          onChange={(e) => setForm((p) => ({ ...p, imageBadge: e.target.value }))}
          className={inputClasses}
          placeholder="Crafted in Mumbai"
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Shop Banner…" : "Save Shop Banner"}
      </button>
    </form>
  );
}

export function ShopSupportDrawerContent({
  shopPage,
  onSave,
}: {
  shopPage: SiteSettings["shopPage"];
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [form, setForm] = useState(shopPage);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({ shopPage: form });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Support Box Heading
        <input
          type="text"
          value={form.supportTitle}
          onChange={(e) => setForm((p) => ({ ...p, supportTitle: e.target.value }))}
          className={inputClasses}
          required
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Support Message
        <textarea
          rows={3}
          value={form.supportSubtitle}
          onChange={(e) => setForm((p) => ({ ...p, supportSubtitle: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        WhatsApp Button Label
        <input
          type="text"
          value={form.supportCtaLabel}
          onChange={(e) => setForm((p) => ({ ...p, supportCtaLabel: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Support Box…" : "Save Support Box"}
      </button>
    </form>
  );
}

export function AboutHeroDrawerContent({
  aboutPage,
  onSave,
}: {
  aboutPage: SiteSettings["aboutPage"];
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [form, setForm] = useState(aboutPage);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.message || "Could not upload image.");
      }
      setForm((p) => ({ ...p, heroImage: data.url as string }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({ aboutPage: form });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Small Top Badge (Eyebrow)
        <input
          type="text"
          value={form.eyebrow}
          onChange={(e) => setForm((p) => ({ ...p, eyebrow: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        About Page Headline *
        <input
          type="text"
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          className={inputClasses}
          required
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Highlight Word
        <input
          type="text"
          value={form.highlight}
          onChange={(e) => setForm((p) => ({ ...p, highlight: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Intro Subtitle
        <textarea
          rows={3}
          value={form.subtitle}
          onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
          className={inputClasses}
        />
      </label>

      <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface/60 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-bold text-plum">About Page Photo</span>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-brand-dark disabled:opacity-50"
          >
            {uploading ? "Uploading…" : "Upload Photo"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={uploadPhoto}
          />
        </div>
        <div className="flex items-center gap-3">
          {form.heroImage ? (
            <div className="h-14 w-12 shrink-0 overflow-hidden rounded-t-full rounded-b-[8px] border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.heroImage} alt="" className="h-full w-full object-cover" />
            </div>
          ) : null}
          <input
            type="text"
            value={form.heroImage}
            onChange={(e) => setForm((p) => ({ ...p, heroImage: e.target.value }))}
            className={inputClasses}
          />
        </div>
        {uploadError ? <p className="text-[12px] font-semibold text-red-600">{uploadError}</p> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Photo Badge
          <input
            type="text"
            value={form.imageBadge}
            onChange={(e) => setForm((p) => ({ ...p, imageBadge: e.target.value }))}
            className={inputClasses}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Button Text
          <input
            type="text"
            value={form.ctaLabel}
            onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
            className={inputClasses}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving About Banner…" : "Save About Banner"}
      </button>
    </form>
  );
}

export function AboutStoryDrawerContent({
  aboutPage,
  onSave,
}: {
  aboutPage: SiteSettings["aboutPage"];
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [storyHeading, setStoryHeading] = useState(aboutPage.storyHeading);
  const [storyText, setStoryText] = useState(aboutPage.storyParagraphs.join("\n\n"));
  const [pillars, setPillars] = useState<AboutPillar[]>(aboutPage.pillars);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const paragraphs = storyText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      await onSave({
        aboutPage: {
          ...aboutPage,
          storyHeading: storyHeading.trim(),
          storyParagraphs: paragraphs.length > 0 ? paragraphs : aboutPage.storyParagraphs,
          pillars,
        },
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Story Section Heading
        <input
          type="text"
          value={storyHeading}
          onChange={(e) => setStoryHeading(e.target.value)}
          className={inputClasses}
          required
        />
      </label>

      <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
        Story Paragraphs (leave a blank line between paragraphs)
        <textarea
          rows={6}
          value={storyText}
          onChange={(e) => setStoryText(e.target.value)}
          className={inputClasses}
        />
      </label>

      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold text-plum">Brand Highlight Cards</span>
          <button
            type="button"
            onClick={() =>
              setPillars((p) => [
                ...p,
                { icon: "auto_awesome", title: "New Highlight", description: "" },
              ])
            }
            className="text-[12px] font-bold text-brand hover:underline"
          >
            + Add Card
          </button>
        </div>

        {pillars.map((pillar, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface/60 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-plum-muted">Card #{idx + 1}</span>
              {pillars.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setPillars((p) => p.filter((_, i) => i !== idx))}
                  className="text-[11.5px] font-semibold text-red-600"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1">
              {PILLAR_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() =>
                    setPillars((p) =>
                      p.map((item, i) => (i === idx ? { ...item, icon } : item)),
                    )
                  }
                  className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                    pillar.icon === icon
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-white text-plum"
                  }`}
                >
                  <Icon name={icon} className="text-[15px]" />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={pillar.title}
              placeholder="Card title"
              onChange={(e) =>
                setPillars((p) =>
                  p.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item)),
                )
              }
              className={inputClasses}
            />
            <textarea
              rows={2}
              value={pillar.description}
              placeholder="Card description"
              onChange={(e) =>
                setPillars((p) =>
                  p.map((item, i) =>
                    i === idx ? { ...item, description: e.target.value } : item,
                  ),
                )
              }
              className={inputClasses}
            />
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Story…" : "Save Story & Highlight Cards"}
      </button>
    </form>
  );
}
