"use client";

import { useState, useRef } from "react";
import { AdminSelect } from "@/components/admin/AdminSelect";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { HeroSlide, SiteSettings } from "@/services/settings.service";
import { DEFAULT_SETTINGS } from "@/services/settings.service";
import {
  DEFAULT_DELIVERY_SETTINGS,
  clampLeadDays,
  formatEstimatedDeliveryDate,
  normalizeBlockedPincodes,
  normalizeDeliverySettings,
} from "@/lib/delivery";
import {
  clampGiftWrapPrice,
  normalizeGiftWrapSettings,
  type GiftWrapOption,
} from "@/lib/gift-wrap";
import { VideoSectionEditor } from "../studio/VideoSectionDrawer";

export type HeroLinkOption = {
  label: string;
  href: string;
  group: "Pages" | "Categories" | "Products";
};

const COLOR_PRESETS = [
  { name: "WrapUrs Plum (Default)", brand: "#B96CB4", dark: "#854880", surface: "#FCF6FC" },
  { name: "Royal Emerald", brand: "#1F7A59", dark: "#14523B", surface: "#F4FAF6" },
  { name: "Blush Rose", brand: "#D95D7A", dark: "#A33750", surface: "#FDF5F7" },
  { name: "Sunset Terracotta", brand: "#C45A38", dark: "#8F3A20", surface: "#FAF5F2" },
  { name: "Midnight Navy", brand: "#284B63", dark: "#152E3E", surface: "#F3F7FA" },
  { name: "Warm Gold", brand: "#B37D28", dark: "#7E5414", surface: "#FCF8F2" },
];

const HERO_IMAGE_PRESETS = [
  { label: "Default Hero Keepsake", url: "/images/home/hero.jpg", href: "/shop" },
];

function resolveInitialSlides(hero: SiteSettings["hero"]): HeroSlide[] {
  const defaultHref = hero.primaryCtaHref || "/shop";
  if (Array.isArray(hero.slides) && hero.slides.length > 0) {
    return hero.slides.map((s) => ({
      imageUrl: s.imageUrl,
      href: s.href || defaultHref,
    }));
  }
  const rawImgs = Array.isArray(hero.images) ? hero.images.filter(Boolean) : [];
  if (rawImgs.length > 0) {
    return rawImgs.map((imageUrl) => ({ imageUrl, href: defaultHref }));
  }
  return [
    {
      imageUrl: hero.imageUrl || DEFAULT_SETTINGS.hero.imageUrl,
      href: defaultHref,
    },
  ];
}

export function SettingsManager({
  initialSettings,
  linkOptions = [
    { label: "All Products (Shop)", href: "/shop", group: "Pages" },
    { label: "Special Offers", href: "/offers", group: "Pages" },
  ],
}: {
  initialSettings: SiteSettings;
  linkOptions?: HeroLinkOption[];
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<SiteSettings>(() => {
    const slides = resolveInitialSlides(initialSettings.hero);
    const imgs = slides.map((s) => s.imageUrl);
    return {
      ...initialSettings,
      hero: {
        ...initialSettings.hero,
        slides,
        images: imgs,
        imageUrl: imgs[0] ?? DEFAULT_SETTINGS.hero.imageUrl,
      },
      delivery: normalizeDeliverySettings(initialSettings.delivery),
      giftWrap: normalizeGiftWrapSettings(initialSettings.giftWrap),
    };
  });
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => JSON.stringify(settings));
  const [blockedPincodesText, setBlockedPincodesText] = useState<string>(() =>
    normalizeDeliverySettings(initialSettings.delivery).blockedPincodes.join(", "),
  );
  const [newWrapName, setNewWrapName] = useState("");
  const [newWrapHex, setNewWrapHex] = useState("#D95D7A");
  const [newWrapImage, setNewWrapImage] = useState("");
  const [uploadingWrapIdx, setUploadingWrapIdx] = useState<number | "new" | null>(null);
  const [activeTab, setActiveTab] = useState<
    "hero" | "videos" | "theme" | "announcement" | "contact" | "delivery" | "giftWrap"
  >("hero");
  const isDirty = JSON.stringify(settings) !== savedSnapshot;
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [previewSlide, setPreviewSlide] = useState(0);
  const heroFileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const heroSlides = resolveInitialSlides(settings.hero);

  function updateHeroSlides(updater: (prevSlides: HeroSlide[]) => HeroSlide[]) {
    setSettings((prev) => {
      const current = resolveInitialSlides(prev.hero);
      const next = updater(current);
      const nextImages = next.map((s) => s.imageUrl);
      const firstNonEmpty = nextImages.find((u) => u.trim()) ?? "";
      return {
        ...prev,
        hero: {
          ...prev.hero,
          slides: next,
          images: nextImages,
          imageUrl: firstNonEmpty,
        },
      };
    });
  }

  async function handleHeroUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setUploadingHero(true);
    setMessage(null);
    const uploadedUrls: string[] = [];
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.message || data.error || "Failed to upload image");
        }
        uploadedUrls.push(data.url);
      }

      const defaultHref = settings.hero.primaryCtaHref || "/shop";
      updateHeroSlides((prev) => {
        const cleaned = prev.filter((s) => s.imageUrl.trim() !== "");
        return [
          ...cleaned,
          ...uploadedUrls.map((imageUrl) => ({ imageUrl, href: defaultHref })),
        ];
      });
      setMessage({
        text: `${uploadedUrls.length} hero photo${uploadedUrls.length === 1 ? "" : "s"} uploaded! Select which product each photo opens, then click "Save All Changes".`,
        type: "success",
      });
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : "Upload failed",
        type: "error",
      });
    } finally {
      setUploadingHero(false);
      if (heroFileInputRef.current) {
        heroFileInputRef.current.value = "";
      }
    }
  }

  function handleThemeColor(preset: typeof COLOR_PRESETS[0]) {
    setSettings((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        brandColor: preset.brand,
        brandDarkColor: preset.dark,
        surfaceBg: preset.surface,
      },
    }));
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const text = await res.text();
      let data: { ok?: boolean; error?: string; settings?: SiteSettings } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(
          res.ok
            ? "Saved, but received unexpected response format."
            : `Server returned error (${res.status}): ${text.slice(0, 100) || "Empty response"}`
        );
      }

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to update settings");
      }

      const nextSettings = data.settings
        ? {
            ...settings,
            ...data.settings,
            delivery: normalizeDeliverySettings(data.settings.delivery),
            giftWrap: normalizeGiftWrapSettings(data.settings.giftWrap),
          }
        : settings;
      setSettings(nextSettings);
      setBlockedPincodesText(nextSettings.delivery.blockedPincodes.join(", "));
      setSavedSnapshot(JSON.stringify(nextSettings));
      router.refresh();
      setMessage({ text: "All changes saved successfully! Storefront has been updated.", type: "success" });
    } catch (err: unknown) {
      setMessage({
        text: err instanceof Error ? err.message : "An error occurred while saving.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    if (confirm("Reset all settings to default configuration?")) {
      setSettings(DEFAULT_SETTINGS);
      setBlockedPincodesText(DEFAULT_DELIVERY_SETTINGS.blockedPincodes.join(", "));
      setMessage({ text: "Settings reset to defaults. Click 'Save Changes' to apply.", type: "success" });
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-line bg-white p-5 shadow-soft">
        <div>
          <h2 className="font-display text-[22px] font-bold text-plum">Storefront & Theme Controls</h2>
          <p className="text-[13.5px] text-plum-muted">
            Customize the main screen hero section, brand colors, announcement bar, and store contact info.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="rounded-full border border-line bg-section px-4 py-2 font-body text-[13.5px] font-bold text-plum transition-all hover:border-brand hover:text-brand"
          >
            View Live Store ↗
          </Link>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-full border border-line px-4 py-2 font-body text-[13.5px] font-bold text-plum-muted hover:text-plum"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-full bg-brand px-6 py-2.5 font-body text-[14px] font-bold text-white shadow-soft transition-all hover:bg-brand-dark disabled:opacity-50"
          >
            {saving ? "Saving Changes…" : "Save All Changes"}
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-[14px] p-4 text-[14px] font-medium ${
            message.type === "success"
              ? "border border-green-200 bg-green-50 text-green-800"
              : "border border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("hero")}
          className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
            activeTab === "hero" ? "bg-brand text-white shadow-soft" : "text-plum-muted hover:bg-section hover:text-plum"
          }`}
        >
          Main Screen (Hero Section)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("videos")}
          className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
            activeTab === "videos" ? "bg-brand text-white shadow-soft" : "text-plum-muted hover:bg-section hover:text-plum"
          }`}
        >
          Product Videos ({settings.videoSection.items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("theme")}
          className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
            activeTab === "theme" ? "bg-brand text-white shadow-soft" : "text-plum-muted hover:bg-section hover:text-plum"
          }`}
        >
          Theme & Brand Colors
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("announcement")}
          className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
            activeTab === "announcement" ? "bg-brand text-white shadow-soft" : "text-plum-muted hover:bg-section hover:text-plum"
          }`}
        >
          Announcement Banner
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("contact")}
          className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
            activeTab === "contact" ? "bg-brand text-white shadow-soft" : "text-plum-muted hover:bg-section hover:text-plum"
          }`}
        >
          Store Contact
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("delivery")}
          className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
            activeTab === "delivery" ? "bg-brand text-white shadow-soft" : "text-plum-muted hover:bg-section hover:text-plum"
          }`}
        >
          Delivery &amp; Pincode ({settings.delivery.leadDays}d)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("giftWrap")}
          className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
            activeTab === "giftWrap" ? "bg-brand text-white shadow-soft" : "text-plum-muted hover:bg-section hover:text-plum"
          }`}
        >
          Gift Wrap (₹{settings.giftWrap.priceInr})
        </button>
      </div>

      {/* Tab 1: Hero Section */}
      {activeTab === "hero" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <div className="rounded-[20px] border border-line bg-white p-6 shadow-soft">
              <h3 className="font-display text-[20px] font-bold text-plum">Hero Banner Content</h3>
              <p className="mt-1 text-[13px] text-plum-muted">
                This is the primary headline and visual that visitors see first on the homepage.
              </p>

              <div className="mt-5 flex flex-col gap-4">
                <div>
                  <label className="block text-[13px] font-bold text-plum">Hero Headline</label>
                  <input
                    type="text"
                    value={settings.hero.title}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, title: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                    placeholder="Gifts Designed By You, Made With Love"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-plum">
                    Highlight Word(s) <span className="font-normal text-plum-muted">(styled in brand color)</span>
                  </label>
                  <input
                    type="text"
                    value={settings.hero.highlight}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, highlight: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                    placeholder="Love"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-plum">Subtitle / Tagline Description</label>
                  <textarea
                    rows={3}
                    value={settings.hero.subtitle}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, subtitle: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-[12px] border border-line p-3 text-[14px] outline-none focus:border-brand"
                    placeholder="Add your photo, your name, your story..."
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[13px] font-bold text-plum">Primary Button Text</label>
                    <input
                      type="text"
                      value={settings.hero.primaryCtaLabel}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, primaryCtaLabel: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2 text-[14px] outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-plum">Primary Button Link</label>
                    <input
                      type="text"
                      value={settings.hero.primaryCtaHref}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, primaryCtaHref: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2 text-[14px] outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[13px] font-bold text-plum">Secondary Button Text</label>
                    <input
                      type="text"
                      value={settings.hero.secondaryCtaLabel}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, secondaryCtaLabel: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2 text-[14px] outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-plum">Secondary Button Link</label>
                    <input
                      type="text"
                      value={settings.hero.secondaryCtaHref}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, secondaryCtaHref: e.target.value },
                        }))
                      }
                      className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2 text-[14px] outline-none focus:border-brand"
                    />
                  </div>
                </div>

                {/* Banner Size & Transition Effects */}
                <div className="rounded-[16px] border border-line bg-surface p-4">
                  <h3 className="text-[13.5px] font-bold text-plum">
                    Banner Size &amp; Transition Effects
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                      <span>Banner Size</span>
                      <AdminSelect
                        value={settings.hero.bannerSize ?? "auto"}
                        onChange={(val) =>
                          setSettings((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              bannerSize: val as "auto" | "compact" | "standard" | "tall" | "custom",
                            },
                          }))
                        }
                        options={[
                          { value: "auto", label: "Auto-Fit Full Banner (No Crop)" },
                          { value: "compact", label: "Compact (Fixed Short)" },
                          { value: "standard", label: "Standard (Fixed Medium)" },
                          { value: "tall", label: "Tall (Fixed Large)" },
                          { value: "custom", label: "Custom Height (px)" },
                        ]}
                      />
                    </div>

                    <div className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                      <span>Image Fit</span>
                      <AdminSelect
                        value={settings.hero.imageFit ?? "cover"}
                        onChange={(val) =>
                          setSettings((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              imageFit: val as "cover" | "contain",
                            },
                          }))
                        }
                        options={[
                          { value: "cover", label: "Fill Width (Cover)" },
                          { value: "contain", label: "Show Full Image (No Crop)" },
                        ]}
                      />
                    </div>

                    <div className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                      <span>Transition Effect</span>
                      <AdminSelect
                        value={settings.hero.transitionEffect ?? "slide"}
                        onChange={(val) =>
                          setSettings((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              transitionEffect: val as
                                | "slide"
                                | "fade"
                                | "zoom"
                                | "flip"
                                | "ken-burns",
                            },
                          }))
                        }
                        options={[
                          { value: "slide", label: "Slide (Left / Right)" },
                          { value: "fade", label: "Smooth Fade" },
                          { value: "zoom", label: "Zoom In / Out" },
                          { value: "flip", label: "3D Flip" },
                          { value: "ken-burns", label: "Ken Burns (Slow Zoom)" },
                        ]}
                      />
                    </div>

                    <div className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                      <span>Auto-Slide Speed</span>
                      <AdminSelect
                        value={String(settings.hero.autoPlaySeconds ?? 4.5)}
                        onChange={(val) =>
                          setSettings((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              autoPlaySeconds: Number(val),
                            },
                          }))
                        }
                        options={[
                          { value: "0", label: "Off (Manual Only)" },
                          { value: "3", label: "Fast (3s)" },
                          { value: "4.5", label: "Normal (4.5s)" },
                          { value: "6", label: "Relaxed (6s)" },
                          { value: "8", label: "Slow (8s)" },
                        ]}
                      />
                    </div>
                  </div>

                  {settings.hero.bannerSize === "custom" ? (
                    <div className="mt-3 grid gap-3 border-t border-line/60 pt-3 sm:grid-cols-2">
                      <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                        Desktop Height ({settings.hero.desktopHeightPx ?? 480} px)
                        <input
                          type="range"
                          min={240}
                          max={800}
                          step={10}
                          value={settings.hero.desktopHeightPx ?? 480}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, desktopHeightPx: Number(e.target.value) },
                            }))
                          }
                          className="accent-brand"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
                        Mobile Height ({settings.hero.mobileHeightPx ?? 240} px)
                        <input
                          type="range"
                          min={160}
                          max={520}
                          step={10}
                          value={settings.hero.mobileHeightPx ?? 240}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              hero: { ...prev.hero, mobileHeightPx: Number(e.target.value) },
                            }))
                          }
                          className="accent-brand"
                        />
                      </label>
                    </div>
                  ) : null}
                </div>

                <div className="rounded-[16px] border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-[13.5px] font-bold text-plum">
                        Hero Carousel Photos ({heroSlides.filter((s) => s.imageUrl.trim()).length})
                      </label>
                      <p className="text-[12px] text-plum-muted">
                        <strong>Recommended sizes:</strong> Desktop <code>1920 × 650 px</code> · Mobile (optional){" "}
                        <code>1080 × 1080 px</code>. Single image auto-scales proportionally across mobile &amp; desktop.
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      ref={heroFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleHeroUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingHero}
                      onClick={() => heroFileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[13px] font-bold text-white shadow-soft transition-colors hover:bg-brand-dark disabled:opacity-50"
                    >
                      {uploadingHero ? "Uploading…" : "📁 Upload Photos from Files"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateHeroSlides((prev) => [
                          ...prev,
                          { imageUrl: "", href: settings.hero.primaryCtaHref || "/shop" },
                        ])
                      }
                      className="rounded-full border border-line bg-white px-3.5 py-2 text-[12.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                    >
                      + Add Photo URL
                    </button>
                  </div>

                  <div className="mt-3 flex flex-col gap-3">
                    {heroSlides.length === 0 ? (
                      <div className="rounded-[12px] border border-dashed border-line bg-white p-4 text-center text-[13px] text-plum-muted">
                        No hero photos added yet. Upload photos or pick a preset below.
                      </div>
                    ) : (
                      heroSlides.map((slide, idx) => {
                        const pageLinks = linkOptions.filter((o) => o.group === "Pages");
                        const categoryLinks = linkOptions.filter((o) => o.group === "Categories");
                        const productLinks = linkOptions.filter((o) => o.group === "Products");
                        const isKnownHref = linkOptions.some((o) => o.href === slide.href);

                        return (
                          <div
                            key={idx}
                            className="flex flex-col gap-2.5 rounded-[14px] border border-line bg-white p-3"
                          >
                            <div className="flex flex-wrap items-center gap-2.5">
                              <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-[8px] border border-line bg-section">
                                {slide.imageUrl.trim() ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={slide.imageUrl}
                                    alt={`Hero slide ${idx + 1}`}
                                    className="h-full w-full object-cover"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).style.display = "none";
                                    }}
                                  />
                                ) : null}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="mb-1 flex items-center gap-2">
                                  <span className="rounded-full bg-section px-2 py-0.5 text-[10.5px] font-bold text-brand">
                                    {idx === 0 ? "Slide 1 (Main)" : `Slide ${idx + 1}`}
                                  </span>
                                </div>
                                <input
                                  type="text"
                                  value={slide.imageUrl}
                                  placeholder="/uploads/… or /images/home/hero.jpg"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateHeroSlides((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, imageUrl: val } : item,
                                      ),
                                    );
                                  }}
                                  className="w-full rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13px] text-plum outline-none focus:border-brand"
                                />
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  aria-label={`Move slide ${idx + 1} up`}
                                  onClick={() =>
                                    updateHeroSlides((prev) => {
                                      const next = [...prev];
                                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                      return next;
                                    })
                                  }
                                  className="rounded-full border border-line bg-white px-2.5 py-1 text-[12px] font-bold text-plum hover:border-brand hover:text-brand disabled:opacity-30"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === heroSlides.length - 1}
                                  aria-label={`Move slide ${idx + 1} down`}
                                  onClick={() =>
                                    updateHeroSlides((prev) => {
                                      const next = [...prev];
                                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                      return next;
                                    })
                                  }
                                  className="rounded-full border border-line bg-white px-2.5 py-1 text-[12px] font-bold text-plum hover:border-brand hover:text-brand disabled:opacity-30"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateHeroSlides((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-red-600 hover:border-red-400"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-col gap-1.5 border-t border-line/60 pt-2 sm:flex-row sm:items-center">
                              <span className="shrink-0 text-[12px] font-bold text-plum-muted">
                                Click goes to:
                              </span>
                              <AdminSelect
                                className="flex-1"
                                value={isKnownHref ? slide.href : "__custom__"}
                                onChange={(val) => {
                                  updateHeroSlides((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            href:
                                              val === "__custom__"
                                                ? isKnownHref
                                                  ? ""
                                                  : item.href
                                                : val,
                                          }
                                        : item,
                                    ),
                                  );
                                }}
                                options={[
                                  ...pageLinks.map((opt) => ({
                                    value: opt.href,
                                    label: `${opt.label} (${opt.href})`,
                                    group: "Store Pages",
                                  })),
                                  ...productLinks.map((opt) => ({
                                    value: opt.href,
                                    label: opt.label,
                                    group: "Products (Direct Product Page)",
                                  })),
                                  ...categoryLinks.map((opt) => ({
                                    value: opt.href,
                                    label: opt.label,
                                    group: "Categories",
                                  })),
                                  { value: "__custom__", label: "Custom URL…" },
                                ]}
                              />
                              {!isKnownHref ? (
                                <input
                                  type="text"
                                  value={slide.href}
                                  placeholder="/product/your-slug or /shop"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateHeroSlides((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, href: val } : item,
                                      ),
                                    );
                                  }}
                                  className="sm:w-52 rounded-[10px] border border-line bg-white px-3 py-1.5 text-[12.5px] text-plum outline-none focus:border-brand"
                                />
                              ) : null}
                            </div>

                            <div className="grid gap-2 border-t border-line/60 pt-2 sm:grid-cols-2">
                              <input
                                type="text"
                                value={slide.ctaLabel ?? ""}
                                maxLength={40}
                                placeholder="Optional overlay button (e.g. SHOP NOW) — leave blank if image already has one"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateHeroSlides((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, ctaLabel: val } : item,
                                    ),
                                  );
                                }}
                                className="rounded-[10px] border border-line bg-white px-3 py-1.5 text-[12.5px] text-plum outline-none focus:border-brand"
                              />
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={slide.mobileImageUrl ?? ""}
                                  placeholder="Optional Mobile Banner (1080×1080)"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateHeroSlides((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, mobileImageUrl: val } : item,
                                      ),
                                    );
                                  }}
                                  className="min-w-0 flex-1 rounded-[10px] border border-line bg-white px-3 py-1.5 text-[12.5px] text-plum outline-none focus:border-brand"
                                />
                                <label className="cursor-pointer rounded-full border border-brand bg-white px-2.5 py-1 text-[11px] font-bold text-brand hover:bg-brand hover:text-white">
                                  {slide.mobileImageUrl ? "Change" : "+ Upload"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      if (!file) return;
                                      const fd = new FormData();
                                      fd.append("file", file);
                                      const res = await fetch("/api/admin/upload", {
                                        method: "POST",
                                        body: fd,
                                      });
                                      const json = await res.json().catch(() => ({}));
                                      if (res.ok && json.url) {
                                        updateHeroSlides((prev) =>
                                          prev.map((item, i) =>
                                            i === idx
                                              ? { ...item, mobileImageUrl: json.url as string }
                                              : item,
                                          ),
                                        );
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="font-semibold text-plum-muted">Quick Add Presets:</span>
                    {HERO_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() =>
                          updateHeroSlides((prev) => {
                            const cleaned = prev.filter((s) => s.imageUrl.trim() !== "");
                            return cleaned.some((s) => s.imageUrl === preset.url)
                              ? cleaned
                              : [...cleaned, { imageUrl: preset.url, href: preset.href }];
                          })
                        }
                        className="rounded-full border border-line bg-white px-2.5 py-1 text-plum transition-colors hover:border-brand hover:text-brand"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Preview Panel */}
          <div className="lg:col-span-5">
            <div className="sticky top-6 rounded-[20px] border border-line bg-white p-5 shadow-card">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand">Live Preview</span>
              <h4 className="mt-1 font-display text-[18px] font-bold text-plum">Homepage Hero Preview</h4>

              <div
                className="mt-4 overflow-hidden rounded-[18px] border border-line p-5 transition-colors"
                style={{ backgroundColor: settings.theme.surfaceBg }}
              >
                <div className="flex flex-col gap-3">
                  <h1 className="font-display text-[26px] font-bold leading-tight text-plum">
                    {settings.hero.title}
                  </h1>
                  <p className="font-body text-[13.5px] leading-relaxed text-plum-muted line-clamp-3">
                    {settings.hero.subtitle}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span
                      className="rounded-full px-4 py-1.5 text-[12px] font-bold text-white shadow-sm"
                      style={{ backgroundColor: settings.theme.brandColor }}
                    >
                      {settings.hero.primaryCtaLabel} →
                    </span>
                    <span className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12px] font-bold text-plum">
                      {settings.hero.secondaryCtaLabel}
                    </span>
                  </div>

                  {(() => {
                    const validSlides = heroSlides.filter((s) => s.imageUrl.trim());
                    const previewList =
                      validSlides.length > 0
                        ? validSlides
                        : [{ imageUrl: "/images/home/hero.jpg", href: "/shop" }];
                    const safeIdx = previewSlide % previewList.length;
                    const activePreview = previewList[safeIdx] ?? previewList[0];
                    const activePreviewSrc = activePreview.imageUrl;

                    return (
                      <div>
                        <div className="relative mt-2 h-44 w-full overflow-hidden rounded-t-[90px] rounded-b-[14px] border border-line bg-white shadow-soft">
                          <Image
                            src={activePreviewSrc}
                            alt="Hero preview"
                            fill
                            unoptimized={/^https?:\/\//i.test(activePreviewSrc)}
                            className="object-cover"
                          />
                          {previewList.length > 1 ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewSlide(
                                    (safeIdx - 1 + previewList.length) % previewList.length,
                                  )
                                }
                                aria-label="Previous preview photo"
                                className="absolute left-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[14px] font-bold text-plum shadow-sm hover:bg-brand hover:text-white"
                              >
                                ‹
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewSlide((safeIdx + 1) % previewList.length)}
                                aria-label="Next preview photo"
                                className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[14px] font-bold text-plum shadow-sm hover:bg-brand hover:text-white"
                              >
                                ›
                              </button>
                              <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-white/85 px-2 py-1">
                                {previewList.map((_, i) => (
                                  <button
                                    key={i}
                                    type="button"
                                    aria-label={`Preview slide ${i + 1}`}
                                    onClick={() => setPreviewSlide(i)}
                                    className={`h-1.5 rounded-full transition-all ${
                                      i === safeIdx ? "w-4 bg-brand" : "w-1.5 bg-plum-muted/40"
                                    }`}
                                  />
                                ))}
                              </div>
                            </>
                          ) : null}
                        </div>
                        <p className="mt-1.5 truncate text-center text-[11px] font-semibold text-plum-muted">
                          Click opens: <span className="text-brand">{activePreview.href || "/shop"}</span>
                        </p>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Theme & Colors */}
      {activeTab === "theme" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <div className="rounded-[20px] border border-line bg-white p-6 shadow-soft">
              <h3 className="font-display text-[20px] font-bold text-plum">Brand Color Palette</h3>
              <p className="mt-1 text-[13px] text-plum-muted">
                Pick from curated designer palettes or select custom hex colors for the storefront.
              </p>

              {/* Preset chips */}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {COLOR_PRESETS.map((preset) => {
                  const isSelected = settings.theme.brandColor.toLowerCase() === preset.brand.toLowerCase();
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleThemeColor(preset)}
                      className={`flex flex-col items-start rounded-[14px] border p-3 text-left transition-all ${
                        isSelected ? "border-plum ring-2 ring-brand" : "border-line hover:border-brand/40"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.brand }} />
                        <span className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.dark }} />
                        <span className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: preset.surface }} />
                      </div>
                      <span className="mt-2 text-[12.5px] font-bold text-plum">{preset.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom inputs */}
              <div className="mt-6 border-t border-line pt-6">
                <h4 className="text-[14px] font-bold text-plum">Custom Color Codes</h4>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[12.5px] font-bold text-plum-muted">Primary Brand Color</label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.theme.brandColor}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, brandColor: e.target.value },
                          }))
                        }
                        className="h-10 w-12 cursor-pointer rounded-lg border border-line p-0.5"
                      />
                      <input
                        type="text"
                        value={settings.theme.brandColor}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, brandColor: e.target.value },
                          }))
                        }
                        className="w-full rounded-[10px] border border-line px-3 py-2 font-mono text-[13px] outline-none focus:border-brand"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-bold text-plum-muted">Brand Dark Accent</label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.theme.brandDarkColor}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, brandDarkColor: e.target.value },
                          }))
                        }
                        className="h-10 w-12 cursor-pointer rounded-lg border border-line p-0.5"
                      />
                      <input
                        type="text"
                        value={settings.theme.brandDarkColor}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, brandDarkColor: e.target.value },
                          }))
                        }
                        className="w-full rounded-[10px] border border-line px-3 py-2 font-mono text-[13px] outline-none focus:border-brand"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-bold text-plum-muted">Soft Surface Background</label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.theme.surfaceBg}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, surfaceBg: e.target.value },
                          }))
                        }
                        className="h-10 w-12 cursor-pointer rounded-lg border border-line p-0.5"
                      />
                      <input
                        type="text"
                        value={settings.theme.surfaceBg}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, surfaceBg: e.target.value },
                          }))
                        }
                        className="w-full rounded-[10px] border border-line px-3 py-2 font-mono text-[13px] outline-none focus:border-brand"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-bold text-plum-muted">Section Accent Background</label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.theme.sectionBg}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, sectionBg: e.target.value },
                          }))
                        }
                        className="h-10 w-12 cursor-pointer rounded-lg border border-line p-0.5"
                      />
                      <input
                        type="text"
                        value={settings.theme.sectionBg}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, sectionBg: e.target.value },
                          }))
                        }
                        className="w-full rounded-[10px] border border-line px-3 py-2 font-mono text-[13px] outline-none focus:border-brand"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Theme Preview */}
          <div className="lg:col-span-5">
            <div className="sticky top-6 rounded-[20px] border border-line bg-white p-5 shadow-card">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand">Palette Preview</span>
              <h4 className="mt-1 font-display text-[18px] font-bold text-plum">Store UI Element Swatches</h4>

              <div className="mt-4 flex flex-col gap-4">
                <div
                  className="rounded-[16px] p-5 border border-line"
                  style={{ backgroundColor: settings.theme.surfaceBg }}
                >
                  <span className="text-[12px] font-bold text-plum-muted">Surface Card Background</span>
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      className="rounded-full px-5 py-2 text-[13px] font-bold text-white shadow-soft"
                      style={{ backgroundColor: settings.theme.brandColor }}
                    >
                      Primary Button
                    </button>
                    <button
                      type="button"
                      className="rounded-full px-5 py-2 text-[13px] font-bold text-white shadow-soft"
                      style={{ backgroundColor: settings.theme.brandDarkColor }}
                    >
                      Dark Button
                    </button>
                  </div>
                </div>

                <div
                  className="rounded-[16px] p-5 border border-line"
                  style={{ backgroundColor: settings.theme.sectionBg }}
                >
                  <span className="text-[12px] font-bold text-plum-muted">Section Accent Background</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-bold text-white uppercase tracking-wider"
                      style={{ backgroundColor: settings.theme.brandColor }}
                    >
                      Bestseller
                    </span>
                    <span
                      className="rounded-full border px-3 py-1 text-[11px] font-bold"
                      style={{ borderColor: settings.theme.brandColor, color: settings.theme.brandColor }}
                    >
                      Handcrafted
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Announcement Banner */}
      {activeTab === "announcement" && (
        <div className="rounded-[20px] border border-line bg-white p-6 shadow-soft max-w-2xl">
          <h3 className="font-display text-[20px] font-bold text-plum">Top Announcement Bar</h3>
          <p className="mt-1 text-[13px] text-plum-muted">
            Display seasonal promotions, coupons, or free shipping announcements at the very top of every page.
          </p>

          <div className="mt-5 flex flex-col gap-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.announcement.enabled}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, enabled: e.target.checked },
                  }))
                }
                className="h-5 w-5 rounded text-brand focus:ring-brand"
              />
              <span className="text-[14px] font-bold text-plum">Enable Announcement Banner</span>
            </label>

            <div>
              <label className="block text-[13px] font-bold text-plum">Banner Text</label>
              <input
                type="text"
                value={settings.announcement.text}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, text: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                placeholder="✨ Free Personalized Gift Box on orders above ₹999 | Use code LOVE"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-plum">Target Link (Optional)</label>
              <input
                type="text"
                value={settings.announcement.link}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, link: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                placeholder="/shop"
              />
            </div>

            {/* Preview */}
            <div className="mt-4 border-t border-line pt-4">
              <span className="text-[12px] font-bold text-plum-muted">Banner Preview:</span>
              <div
                className="mt-2 rounded-[10px] p-2.5 text-center font-body text-[13px] font-semibold text-white"
                style={{ backgroundColor: settings.theme.brandColor }}
              >
                {settings.announcement.text || "Announcement text goes here"} →
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Contact Info */}
      {activeTab === "contact" && (
        <div className="rounded-[20px] border border-line bg-white p-6 shadow-soft max-w-2xl">
          <h3 className="font-display text-[20px] font-bold text-plum">Store Contact Details</h3>
          <p className="mt-1 text-[13px] text-plum-muted">
            Update your business WhatsApp concierge, support email, and operating hours.
          </p>

          <div className="mt-5 flex flex-col gap-4">
            <div>
              <label className="block text-[13px] font-bold text-plum">WhatsApp Concierge Number</label>
              <input
                type="text"
                value={settings.contact.whatsapp}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, whatsapp: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                placeholder="+91 90433 69943"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-plum">Customer Support Email</label>
              <input
                type="email"
                value={settings.contact.email}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, email: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                placeholder="hello@wrapurs.com"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-plum">Operating Hours</label>
              <input
                type="text"
                value={settings.contact.hours}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    contact: { ...prev.contact, hours: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                placeholder="Mon – Sat, 10 AM – 7 PM IST"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === "videos" && (
        <div className="rounded-[20px] border border-line bg-white p-6 shadow-soft">
          <h3 className="font-display text-[22px] font-bold text-plum">
            Homepage Product Videos Showcase
          </h3>
          <p className="mt-1 mb-5 text-[13px] text-plum-muted">
            Add showcase videos about products on the main page. Clicking any video opens that
            product&apos;s buy &amp; personalize section.
          </p>
          <VideoSectionEditor
            value={settings.videoSection}
            onChange={(next) => setSettings((prev) => ({ ...prev, videoSection: next }))}
            linkOptions={linkOptions}
          />
        </div>
      )}

      {/* Tab 6: Delivery & Pincode */}
      {activeTab === "delivery" && (
        <div className="rounded-[20px] border border-line bg-white p-6 shadow-soft max-w-2xl">
          <h3 className="font-display text-[20px] font-bold text-plum">
            Estimated Delivery &amp; Pincode Rules
          </h3>
          <p className="mt-1 text-[13px] text-plum-muted">
            Control the estimated delivery lead days shown on product pages, cart, and checkout, plus
            optional unserviceable Indian pincodes.
          </p>

          <div className="mt-5 flex flex-col gap-5">
            <div>
              <label className="block text-[13px] font-bold text-plum">
                Delivery Lead Days (1–30 days)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={settings.delivery.leadDays}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSettings((prev) => ({
                      ...prev,
                      delivery: {
                        ...prev.delivery,
                        leadDays: Number.isFinite(parsed)
                          ? clampLeadDays(parsed, prev.delivery.leadDays)
                          : prev.delivery.leadDays,
                      },
                    }));
                  }}
                  className="w-28 rounded-[12px] border border-line px-3.5 py-2.5 text-[15px] font-bold text-plum outline-none focus:border-brand"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[3, 5, 7, 10].map((presetDays) => (
                    <button
                      key={presetDays}
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          delivery: { ...prev.delivery, leadDays: presetDays },
                        }))
                      }
                      className={`rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors ${
                        settings.delivery.leadDays === presetDays
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-section text-plum hover:border-brand"
                      }`}
                    >
                      {presetDays} days
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[12px] text-plum-muted">
                Orders placed today will estimate delivery by{" "}
                <strong className="text-plum">
                  {formatEstimatedDeliveryDate(settings.delivery.leadDays)}
                </strong>
                .
              </p>
            </div>

            <div>
              <label className="block text-[13px] font-bold text-plum">Shipping Badge Note</label>
              <input
                type="text"
                maxLength={120}
                value={settings.delivery.shippingNote}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    delivery: { ...prev.delivery, shippingNote: e.target.value },
                  }))
                }
                className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 text-[14px] outline-none focus:border-brand"
                placeholder="Express insured shipping"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-plum">
                Unserviceable Pincodes / Prefixes (Optional)
              </label>
              <textarea
                rows={3}
                value={blockedPincodesText}
                onChange={(e) => {
                  const rawText = e.target.value;
                  setBlockedPincodesText(rawText);
                  setSettings((prev) => ({
                    ...prev,
                    delivery: {
                      ...prev.delivery,
                      blockedPincodes: normalizeBlockedPincodes(rawText),
                    },
                  }));
                }}
                className="mt-1.5 w-full rounded-[12px] border border-line px-3.5 py-2.5 font-mono text-[13px] outline-none focus:border-brand"
                placeholder="e.g. 744101, 799, 194101 (leave blank to allow all valid 6-digit Indian pincodes)"
              />
              <p className="mt-1 text-[12px] text-plum-muted">
                Separate 6-digit pincodes or 3–5 digit area prefixes with commas or spaces. Leave empty for Pan-India serviceability.
              </p>
            </div>

            <div className="rounded-[14px] border border-line bg-section/60 p-4">
              <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-brand-dark">
                Live Product Page Preview (e.g. Pincode 560001)
              </span>
              <p className="mt-1.5 text-[13px] text-plum">
                Delivery to <span className="font-semibold">South India (560001)</span> expected by{" "}
                <span className="font-semibold text-brand-dark">
                  {formatEstimatedDeliveryDate(settings.delivery.leadDays)}
                </span>{" "}
                · {settings.delivery.shippingNote.trim() || DEFAULT_DELIVERY_SETTINGS.shippingNote}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: Gift Wrap Designs & Price */}
      {activeTab === "giftWrap" && (
        <div className="rounded-[20px] border border-line bg-white p-6 shadow-soft max-w-3xl">
          <h3 className="font-display text-[20px] font-bold text-plum">
            Gift Wrap Price &amp; Wrapping Paper Designs
          </h3>
          <p className="mt-1 text-[13px] text-plum-muted">
            Set the Gift Wrap add-on price and manage the gift paper designs or colors customers see when they turn Gift Wrap on.
          </p>

          <div className="mt-5 flex flex-col gap-6">
            <div>
              <label className="block text-[13px] font-bold text-plum">
                Default Gift Wrap Price (₹)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={settings.giftWrap.priceInr}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSettings((prev) => ({
                      ...prev,
                      giftWrap: {
                        ...prev.giftWrap,
                        priceInr: Number.isFinite(parsed)
                          ? clampGiftWrapPrice(parsed, prev.giftWrap.priceInr)
                          : prev.giftWrap.priceInr,
                      },
                    }));
                  }}
                  className="w-28 rounded-[12px] border border-line px-3.5 py-2.5 text-[15px] font-bold text-plum outline-none focus:border-brand"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[0, 20, 30, 49, 99].map((presetPrice) => (
                    <button
                      key={presetPrice}
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          giftWrap: { ...prev.giftWrap, priceInr: presetPrice },
                        }))
                      }
                      className={`rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors ${
                        settings.giftWrap.priceInr === presetPrice
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-section text-plum hover:border-brand"
                      }`}
                    >
                      {presetPrice === 0 ? "Free (₹0)" : `₹${presetPrice}`}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1 text-[12px] text-plum-muted">
                Shown on product pages as <strong>Gift Wrap (+ ₹{settings.giftWrap.priceInr}.00)</strong> unless overridden on a specific product.
              </p>
            </div>

            <div className="border-t border-line/70 pt-5">
              <span className="block text-[13.5px] font-bold text-plum">
                Gift Paper Designs &amp; Colors ({settings.giftWrap.options.length})
              </span>
              <p className="mt-0.5 text-[12px] text-plum-muted">
                Add wrapping paper colors or upload pattern photos. Customers pick one when Gift Wrap is toggled Yes.
              </p>

              {/* Existing options */}
              <div className="mt-3 flex flex-col gap-2.5">
                {settings.giftWrap.options.map((opt, idx) => (
                  <div
                    key={`${opt.id}-${idx}`}
                    className="flex flex-wrap items-center gap-2.5 rounded-[14px] border border-line bg-surface/60 p-3"
                  >
                    <input
                      type="color"
                      value={opt.colorHex}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          giftWrap: {
                            ...prev.giftWrap,
                            options: prev.giftWrap.options.map((item, i) =>
                              i === idx ? { ...item, colorHex: e.target.value } : item,
                            ),
                          },
                        }))
                      }
                      aria-label={`${opt.name} color`}
                      className="h-9 w-9 shrink-0 cursor-pointer rounded-full border border-line bg-white p-0.5"
                    />
                    {opt.imageUrl ? (
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[8px] border border-line bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={opt.imageUrl} alt={opt.name} className="h-full w-full object-cover" />
                      </div>
                    ) : null}
                    <input
                      type="text"
                      maxLength={60}
                      value={opt.name}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          giftWrap: {
                            ...prev.giftWrap,
                            options: prev.giftWrap.options.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item,
                            ),
                          },
                        }))
                      }
                      className="min-w-[160px] flex-1 rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13.5px] font-semibold text-plum outline-none focus:border-brand"
                      placeholder="Design / color name"
                    />
                    <label className="cursor-pointer rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-plum hover:border-brand hover:text-brand">
                      {uploadingWrapIdx === idx ? "Uploading…" : opt.imageUrl ? "Change Photo" : "+ Paper Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setUploadingWrapIdx(idx);
                          try {
                            const fd = new FormData();
                            fd.append("file", file);
                            const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
                            const payload = await res.json().catch(() => ({}));
                            if (!res.ok || !payload.url) throw new Error(payload.message || "Upload failed");
                            setSettings((prev) => ({
                              ...prev,
                              giftWrap: {
                                ...prev.giftWrap,
                                options: prev.giftWrap.options.map((item, i) =>
                                  i === idx ? { ...item, imageUrl: payload.url as string } : item,
                                ),
                              },
                            }));
                          } catch (err) {
                            setMessage({
                              text: err instanceof Error ? err.message : "Could not upload paper photo.",
                              type: "error",
                            });
                          } finally {
                            setUploadingWrapIdx(null);
                          }
                        }}
                      />
                    </label>
                    {opt.imageUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            giftWrap: {
                              ...prev.giftWrap,
                              options: prev.giftWrap.options.map((item, i) => {
                                if (i !== idx) return item;
                                const copy = { ...item };
                                delete copy.imageUrl;
                                return copy;
                              }),
                            },
                          }))
                        }
                        className="rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-plum-muted hover:text-red-600"
                      >
                        Clear photo
                      </button>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Remove ${opt.name}`}
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          giftWrap: {
                            ...prev.giftWrap,
                            options: prev.giftWrap.options.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-[14px] font-bold text-plum-muted hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              {/* Add new gift wrap paper design */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-[14px] border border-dashed border-brand/40 bg-section/40 p-3">
                <input
                  type="color"
                  value={newWrapHex}
                  onChange={(e) => setNewWrapHex(e.target.value)}
                  aria-label="Pick new gift paper color"
                  className="h-9 w-9 shrink-0 cursor-pointer rounded-full border border-line bg-white p-0.5"
                />
                <input
                  type="text"
                  maxLength={60}
                  value={newWrapName}
                  onChange={(e) => setNewWrapName(e.target.value)}
                  placeholder="New wrap design or color (e.g. Floral Gold Foil)"
                  className="min-w-[200px] flex-1 rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
                />
                {newWrapImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={newWrapImage}
                    alt="New paper design preview"
                    className="h-9 w-9 shrink-0 rounded-[8px] border border-line bg-white object-cover"
                  />
                ) : null}
                <label className="cursor-pointer rounded-full border border-line bg-white px-3 py-2 text-[12px] font-semibold text-plum hover:border-brand">
                  {uploadingWrapIdx === "new" ? "Uploading…" : newWrapImage ? "Change Photo" : "+ Paper Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      setUploadingWrapIdx("new");
                      try {
                        const fd = new FormData();
                        fd.append("file", file);
                        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
                        const payload = await res.json().catch(() => ({}));
                        if (!res.ok || !payload.url) throw new Error(payload.message || "Upload failed");
                        setNewWrapImage(payload.url as string);
                      } catch (err) {
                        setMessage({
                          text: err instanceof Error ? err.message : "Upload failed",
                          type: "error",
                        });
                      } finally {
                        setUploadingWrapIdx(null);
                      }
                    }}
                  />
                </label>
                <button
                  type="button"
                  disabled={!newWrapName.trim() || settings.giftWrap.options.length >= 20}
                  onClick={() => {
                    const cleanName = newWrapName.trim().slice(0, 60);
                    if (!cleanName) return;
                    const nextOption: GiftWrapOption = {
                      id: `wrap-${Date.now().toString(36)}`,
                      name: cleanName,
                      colorHex: newWrapHex,
                      ...(newWrapImage ? { imageUrl: newWrapImage } : {}),
                    };
                    setSettings((prev) => ({
                      ...prev,
                      giftWrap: {
                        ...prev.giftWrap,
                        options: [...prev.giftWrap.options, nextOption],
                      },
                    }));
                    setNewWrapName("");
                    setNewWrapImage("");
                  }}
                  className="rounded-full bg-brand px-4 py-2 text-[12.5px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
                >
                  + Add Wrap Design
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isDirty ? (
        <div className="sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-brand/35 bg-white/95 px-5 py-3 shadow-card backdrop-blur">
          <p className="text-[13.5px] font-bold text-plum">
            ● You have unsaved changes to your storefront settings
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                const parsed = JSON.parse(savedSnapshot) as SiteSettings;
                setSettings(parsed);
                setBlockedPincodesText(normalizeDeliverySettings(parsed.delivery).blockedPincodes.join(", "));
              }}
              className="rounded-full border border-line bg-white px-4 py-2 text-[13px] font-semibold text-plum hover:border-brand"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="rounded-full bg-brand px-5 py-2 text-[13.5px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save All Changes"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
