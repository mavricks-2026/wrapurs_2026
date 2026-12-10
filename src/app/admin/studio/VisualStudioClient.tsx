"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CategoryAdminRow } from "@/services/category.service";
import type { ProductAdminRow } from "@/services/product-admin.service";
import type { HeroSlide, RelationshipItem, SiteSettings } from "@/services/settings.service";
import type { CatalogProduct } from "@/config/catalog";
import {
  summarizeCustomizationConfig,
  type ProductCustomizationConfig,
} from "@/config/personalization";
import { formatPrice } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import type { HeroLinkOption } from "../settings/SettingsManager";
import { StudioDrawer } from "./StudioDrawer";
import {
  AnnouncementDrawerContent,
  HeroSlidesDrawerContent,
  HeroTextDrawerContent,
  ThemeDrawerContent,
} from "./HeroAndBannerDrawers";
import { CategoryDrawerContent, ProductDrawerContent } from "./CategoryAndProductDrawers";
import { PersonalizationPreviewDrawer } from "./PersonalizationPreviewDrawer";
import {
  AboutHeroDrawerContent,
  AboutStoryDrawerContent,
  ShopHeroDrawerContent,
  ShopSupportDrawerContent,
} from "./ShopAndAboutDrawers";
import { VideoSectionDrawerContent } from "./VideoSectionDrawer";
import { RelationshipDrawerContent } from "./RelationshipDrawer";

type StudioPageTab = "home" | "shop" | "about";

type ActiveDrawer =
  | null
  | { kind: "announcement" }
  | { kind: "hero-text" }
  | { kind: "hero-slides" }
  | { kind: "videos" }
  | { kind: "theme" }
  | { kind: "shop-hero" }
  | { kind: "shop-support" }
  | { kind: "about-hero" }
  | { kind: "about-story" }
  | { kind: "category"; category: CategoryAdminRow | null; initialParentId?: string }
  | { kind: "relationship"; item: RelationshipItem | null }
  | {
      kind: "product";
      product: ProductAdminRow | null;
      initialCategoryIds?: string[];
      initialTags?: string[];
      contextCategoryName?: string;
    }
  | {
      kind: "inputs";
      title: string;
      slug: string;
      isBuiltin: boolean;
      dbProduct?: ProductAdminRow;
      config: ProductCustomizationConfig;
    };

export function VisualStudioClient({
  initialPage = "home",
  initialSettings,
  initialCategories,
  initialProducts,
  builtinProducts,
  initialBuiltinRules,
  linkOptions,
}: {
  initialPage?: StudioPageTab;
  initialSettings: SiteSettings;
  initialCategories: CategoryAdminRow[];
  initialProducts: ProductAdminRow[];
  builtinProducts: CatalogProduct[];
  initialBuiltinRules: Record<string, ProductCustomizationConfig>;
  linkOptions: HeroLinkOption[];
}) {
  const router = useRouter();
  const [activePage, setActivePage] = useState<StudioPageTab>(initialPage);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [previewTheme, setPreviewTheme] = useState<SiteSettings["theme"]>(initialSettings.theme);
  const [categories, setCategories] = useState<CategoryAdminRow[]>(initialCategories);
  const [products, setProducts] = useState<ProductAdminRow[]>(initialProducts);
  const [builtinRules, setBuiltinRules] =
    useState<Record<string, ProductCustomizationConfig>>(initialBuiltinRules);

  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [heroIdx, setHeroIdx] = useState(0);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [productSearch, setProductSearch] = useState("");
  const [catalogMode, setCatalogMode] = useState<"store" | "builtin">("store");
  const [drawer, setDrawer] = useState<ActiveDrawer>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [dragCatId, setDragCatId] = useState<string | null>(null);
  const [dragOverCatId, setDragOverCatId] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3500);
  }

  async function reorderTopCategories(fromId: string, toId: string) {
    if (!fromId || !toId || fromId === toId) return;
    const roots = categories
      .filter((c) => !c.parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    const fromIdx = roots.findIndex((c) => c.id === fromId);
    const toIdx = roots.findIndex((c) => c.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;

    const reordered = [...roots];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const orderMap = new Map(reordered.map((c, idx) => [c.id, idx]));
    setCategories((prev) =>
      prev.map((c) => (orderMap.has(c.id) ? { ...c, sortOrder: orderMap.get(c.id)! } : c)),
    );

    const res = await fetch("/api/admin/categories/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((c) => c.id) }),
    });
    if (res.ok) {
      showToast("✓ Top menu category order updated!");
      router.refresh();
    } else {
      showToast("Could not save category order.");
      await refreshAllData();
    }
  }

  async function swapTrendingAndCategories() {
    const sections = settings.homeLayout?.sections ?? [
      { key: "hero" as const, label: "Hero Banner Carousel", enabled: true },
      { key: "trending" as const, label: "Trending Keepsakes", enabled: true },
      { key: "categories" as const, label: "Bespoke Categories", enabled: true },
      { key: "videos" as const, label: "Shoppable Video Reels", enabled: true },
      { key: "howItWorks" as const, label: "How It Works", enabled: true },
      { key: "testimonials" as const, label: "Customer Testimonials", enabled: true },
      { key: "trustBadges" as const, label: "Trust & Guarantee Badges", enabled: true },
    ];
    const ti = sections.findIndex((s) => s.key === "trending");
    const ci = sections.findIndex((s) => s.key === "categories");
    if (ti < 0 || ci < 0) return;

    const nextSections = [...sections];
    [nextSections[ti], nextSections[ci]] = [nextSections[ci], nextSections[ti]];
    const nextHomeLayout = { ...settings.homeLayout, sections: nextSections };
    setSettings((prev) => ({ ...prev, homeLayout: nextHomeLayout }));

    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ homeLayout: nextHomeLayout }),
    });
    if (res.ok) {
      showToast("✓ Homepage section order updated!");
      router.refresh();
    } else {
      showToast("Could not update section order.");
    }
  }

  async function refreshAllData() {
    router.refresh();
    try {
      const [settingsRes, catsRes, prodsRes, rulesRes] = await Promise.all([
        fetch("/api/admin/settings"),
        fetch("/api/admin/categories"),
        fetch("/api/admin/products?limit=100"),
        fetch("/api/admin/personalization"),
      ]);
      if (settingsRes.ok) {
        const s = await settingsRes.json();
        const nextSettings = (s.settings ?? s) as SiteSettings;
        setSettings(nextSettings);
        setPreviewTheme(nextSettings.theme);
      }
      if (catsRes.ok) {
        const c = await catsRes.json();
        if (Array.isArray(c.categories)) setCategories(c.categories);
      }
      if (prodsRes.ok) {
        const p = await prodsRes.json();
        if (Array.isArray(p.items)) setProducts(p.items);
      }
      if (rulesRes.ok) {
        const r = await rulesRes.json();
        if (r.rules) setBuiltinRules(r.rules);
      }
    } catch {
      // Fallback relies on router.refresh()
    }
  }

  async function saveSettingsPatch(patch: Partial<SiteSettings>, msg: string) {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || !payload.settings) {
      throw new Error(payload.error || "Could not save settings.");
    }
    const updated = payload.settings as SiteSettings;
    setSettings(updated);
    setPreviewTheme(updated.theme);
    setDrawer(null);
    showToast(msg);
    router.refresh();
  }

  async function toggleProductVisibility(product: ProductAdminRow) {
    setTogglingId(product.id);
    const nextStatus = product.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: product.title,
          slug: product.slug,
          description: product.description,
          priceInr: product.priceInr,
          compareAtInr: product.compareAtInr,
          status: nextStatus,
          categoryIds: product.categories.map((c) => c.id),
          images: product.images.map(({ url, alt, isPrimary }) => ({ url, alt, isPrimary })),
          tags: product.tags,
          isFeatured: product.isFeatured,
          homeOrder: product.homeOrder,
          badge: product.badge,
          videoUrl: product.videoUrl,
          customizationConfig: product.customizationConfig,
        }),
      });
      if (res.ok) {
        setProducts((prev) =>
          prev.map((item) => (item.id === product.id ? { ...item, status: nextStatus } : item)),
        );
        showToast(
          nextStatus === "ACTIVE"
            ? `"${product.title}" is now visible on your store.`
            : `"${product.title}" is now hidden from shoppers.`,
        );
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function saveProductInputs(
    target: Extract<ActiveDrawer, { kind: "inputs" }>,
    nextConfig: ProductCustomizationConfig,
  ) {
    if (target.isBuiltin) {
      const res = await fetch("/api/admin/personalization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: target.slug, customizationConfig: nextConfig }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.rules) {
        setBuiltinRules(json.rules);
        setDrawer(null);
        showToast(`Saved customer inputs for "${target.title}".`);
        router.refresh();
      }
      return;
    }

    const p = target.dbProduct;
    if (!p) return;
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: p.title,
        slug: p.slug,
        description: p.description,
        priceInr: p.priceInr,
        compareAtInr: p.compareAtInr,
        status: p.status,
        categoryIds: p.categories.map((c) => c.id),
        images: p.images.map(({ url, alt, isPrimary }) => ({ url, alt, isPrimary })),
        tags: p.tags,
        isFeatured: p.isFeatured,
        homeOrder: p.homeOrder,
        badge: p.badge,
        videoUrl: p.videoUrl,
        customizationConfig: nextConfig,
      }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, customizationConfig: nextConfig } : item,
        ),
      );
      setDrawer(null);
      showToast(`Saved customer inputs for "${p.title}".`);
      router.refresh();
    }
  }

  const rootCategories = categories.filter((c) => !c.parentId);
  const heroSlides: HeroSlide[] =
    settings.hero.slides?.length > 0
      ? settings.hero.slides
      : [{ imageUrl: settings.hero.imageUrl, href: settings.hero.primaryCtaHref || "/shop" }];
  const activeHero = heroSlides[heroIdx % heroSlides.length] ?? heroSlides[0];

  const q = productSearch.trim().toLowerCase();
  const filteredStoreProducts = products.filter((p) => {
    const matchesCat =
      selectedCategoryFilter === "all" ||
      p.categories.some(
        (c) => c.id === selectedCategoryFilter || c.parentId === selectedCategoryFilter,
      );
    const matchesSearch =
      !q || p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const filteredBuiltinProducts = builtinProducts.filter((p) => {
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  });

  const titleParts = settings.hero.title.split(
    new RegExp(`(${settings.hero.highlight.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "i"),
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Sticky Visual Studio Toolbar */}
      <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] border border-brand/25 bg-white/95 px-4 py-2.5 shadow-soft backdrop-blur">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[12px] font-bold text-brand-dark">
            ✨ Click anything on the website preview to edit
          </span>
          <div className="hidden items-center rounded-full border border-line bg-surface p-0.5 sm:inline-flex">
            <button
              type="button"
              onClick={() => setViewport("desktop")}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition-colors ${
                viewport === "desktop" ? "bg-white text-plum shadow-sm" : "text-plum-muted"
              }`}
            >
              🖥 Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewport("mobile")}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition-colors ${
                viewport === "mobile" ? "bg-white text-plum shadow-sm" : "text-plum-muted"
              }`}
            >
              📱 Mobile
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawer({ kind: "videos" })}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12.5px] font-bold text-plum hover:border-brand hover:text-brand"
          >
            🎬 Product Videos
          </button>
          <button
            type="button"
            onClick={() => setDrawer({ kind: "theme" })}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12.5px] font-bold text-plum hover:border-brand hover:text-brand"
          >
            🎨 Colors
          </button>
          <button
            type="button"
            onClick={() => setDrawer({ kind: "category", category: null })}
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] font-bold text-plum hover:border-brand hover:text-brand"
          >
            + Add Category
          </button>
          <button
            type="button"
            onClick={() =>
              setDrawer({
                kind: "product",
                product: null,
                initialCategoryIds:
                  selectedCategoryFilter !== "all" ? [selectedCategoryFilter] : [],
              })
            }
            className="rounded-full bg-brand px-4 py-1.5 text-[12.5px] font-bold text-white shadow-soft hover:bg-brand-dark"
          >
            + Add Product
          </button>
          <Link
            href={activePage === "shop" ? "/shop" : activePage === "about" ? "/about" : "/"}
            target="_blank"
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-plum-muted hover:border-brand hover:text-brand"
          >
            Live {activePage === "home" ? "Home" : activePage === "shop" ? "Shop" : "About"} ↗
          </Link>
        </div>
      </div>

      {toast ? (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 rounded-full border border-emerald-200 bg-emerald-600 px-5 py-2.5 text-[13.5px] font-bold text-white shadow-xl"
        >
          ✓ {toast}
        </div>
      ) : null}

      {/* Storefront Replica Canvas */}
      <div
        className={`mx-auto w-full overflow-hidden rounded-[24px] border border-line shadow-card transition-all ${
          viewport === "mobile" ? "max-w-[400px]" : "max-w-full"
        }`}
        style={
          {
            "--color-brand": previewTheme.brandColor,
            "--color-brand-dark": previewTheme.brandDarkColor,
            "--color-surface": previewTheme.surfaceBg,
            "--color-section": previewTheme.sectionBg,
            backgroundColor: previewTheme.surfaceBg,
          } as React.CSSProperties
        }
      >
        {/* 1. Clickable Announcement Strip */}
        <button
          type="button"
          onClick={() => setDrawer({ kind: "announcement" })}
          className="group relative flex w-full items-center justify-center gap-2 px-4 py-2 text-center text-[12.5px] font-semibold text-white transition-opacity hover:opacity-95"
          style={{
            backgroundColor: settings.announcement.enabled
              ? previewTheme.brandColor
              : "#6b7280",
          }}
        >
          <span>
            {settings.announcement.enabled
              ? settings.announcement.text
              : "Announcement banner is currently hidden (Click to turn on)"}
          </span>
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-bold">
            ✎ Edit Banner
          </span>
        </button>

        {/* 2. Website Header + Clickable Category Strip */}
        <div className="border-b border-line bg-white/95 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-1.5 text-white shadow-soft">
              <Icon name="favorite" className="text-[18px]" />
              <span className="font-display text-[19px] font-bold">WrapUrs</span>
            </div>

            <div className="relative min-w-[200px] flex-1 max-w-md">
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products in store editor…"
                className="w-full rounded-full border border-line bg-surface px-4 py-2 text-[13px] text-plum outline-none focus:border-brand"
              />
            </div>

            <div className="flex items-center gap-4">
              <nav aria-label="Website Page Switcher" className="flex items-center gap-4">
                {(
                  [
                    { id: "home", label: "HOME" },
                    { id: "shop", label: "SHOP" },
                    { id: "about", label: "ABOUT" },
                  ] as const
                ).map((tab) => {
                  const isTabActive = activePage === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActivePage(tab.id)}
                      className={`relative py-1 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                        isTabActive
                          ? "text-brand after:absolute after:bottom-[-2px] after:left-0 after:h-[2px] after:w-full after:bg-brand after:content-['']"
                          : "text-plum-muted hover:text-brand"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => setDrawer({ kind: "theme" })}
                className="rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-semibold text-plum hover:border-brand"
              >
                🎨 Theme
              </button>
            </div>
          </div>

          {/* Top Category Bar Replica (Hold & Drag to Reorder) */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line/60 pt-2.5">
            <span
              className="text-[11px] font-bold uppercase tracking-wide text-plum-muted"
              title="Hold and drag any category pill to reorder the top menu"
            >
              Top Menu (Hold &amp; Drag):
            </span>
            {rootCategories.map((cat) => (
              <div
                key={cat.id}
                draggable
                onDragStart={(e) => {
                  setDragCatId(cat.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", cat.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverCatId !== cat.id) setDragOverCatId(cat.id);
                }}
                onDragLeave={() => {
                  if (dragOverCatId === cat.id) setDragOverCatId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceId = dragCatId || e.dataTransfer.getData("text/plain");
                  setDragCatId(null);
                  setDragOverCatId(null);
                  void reorderTopCategories(sourceId, cat.id);
                }}
                onDragEnd={() => {
                  setDragCatId(null);
                  setDragOverCatId(null);
                }}
                className={`inline-flex cursor-grab items-center gap-1 rounded-full border bg-surface px-3 py-1 text-[12px] font-semibold text-plum transition-all active:cursor-grabbing ${
                  dragOverCatId === cat.id
                    ? "scale-105 border-brand bg-section ring-2 ring-brand/30"
                    : dragCatId === cat.id
                      ? "border-brand/50 opacity-50"
                      : "border-line hover:border-brand hover:text-brand"
                }`}
                title="Hold & drag to reorder, or click to edit category"
              >
                <span className="select-none text-[11px] text-plum-muted/70" aria-hidden="true">
                  ⋮⋮
                </span>
                <button
                  type="button"
                  onClick={() => setDrawer({ kind: "category", category: cat })}
                  className="inline-flex items-center gap-1"
                >
                  <span>{cat.name}</span>
                  <span className="text-[10.5px] text-plum-muted">({cat.productCount})</span>
                  <span className="text-[10.5px] text-brand">✎</span>
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setDrawer({ kind: "category", category: null })}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-brand px-3 py-1 text-[12px] font-bold text-brand hover:bg-section"
            >
              + Add Category
            </button>
          </div>
        </div>

        {/* 3. HOME PAGE HERO BANNER */}
        {activePage === "home" ? (
          <>
            <section className="w-full overflow-hidden bg-section py-3 sm:py-5">
              <div className="mx-auto w-full max-w-5xl px-3 sm:px-6">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setDrawer({ kind: "hero-slides" })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setDrawer({ kind: "hero-slides" });
                }}
                style={
                  settings.hero.bannerSize === "custom"
                    ? {
                        height: `${
                          viewport === "mobile"
                            ? (settings.hero.mobileHeightPx ?? 240)
                            : (settings.hero.desktopHeightPx ?? 480)
                        }px`,
                      }
                    : undefined
                }
                className={`group relative w-full cursor-pointer overflow-hidden rounded-[18px] shadow-card sm:rounded-[24px] ${
                  (settings.hero.bannerSize ?? "auto") === "auto"
                    ? viewport === "mobile" && !activeHero.mobileImageUrl
                      ? "aspect-[16/10]"
                      : ""
                    : settings.hero.bannerSize === "custom"
                      ? ""
                      : settings.hero.bannerSize === "compact"
                        ? viewport === "mobile"
                          ? "h-[180px]"
                          : "h-[280px] lg:h-[340px]"
                        : settings.hero.bannerSize === "tall"
                          ? viewport === "mobile"
                            ? "h-[280px]"
                            : "h-[420px] lg:h-[580px]"
                          : viewport === "mobile"
                            ? "h-[220px]"
                            : "h-[340px] lg:h-[460px]"
                }`}
              >
                {viewport === "mobile" &&
                !activeHero.mobileImageUrl &&
                (settings.hero.bannerSize ?? "auto") === "auto" ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeHero.imageUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-90 blur-2xl"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeHero.imageUrl}
                      alt="Hero banner preview"
                      className="relative z-[1] h-full w-full object-contain"
                    />
                  </>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={
                      viewport === "mobile" && activeHero.mobileImageUrl
                        ? activeHero.mobileImageUrl
                        : activeHero.imageUrl
                    }
                    alt="Hero banner preview"
                    className={`w-full transition-transform duration-300 group-hover:scale-[1.01] ${
                      (settings.hero.bannerSize ?? "auto") === "auto"
                        ? "block h-auto max-h-[560px] object-cover"
                        : settings.hero.imageFit === "contain"
                          ? "h-full bg-black/90 object-contain"
                          : "h-full object-cover"
                    }`}
                  />
                )}

                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 bg-gradient-to-t from-black/65 via-black/20 to-transparent p-4 text-white">
                  <div>
                    <p className="text-[11px] font-semibold opacity-90">
                      Click opens: {activeHero.href} · Size: {settings.hero.bannerSize ?? "standard"} · Effect:{" "}
                      {settings.hero.transitionEffect ?? "slide"}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1 text-[12px] font-bold text-plum shadow">
                      ✎ Edit Hero Banners, Size &amp; Effects ({heroSlides.length})
                    </span>
                  </div>

                  {heroSlides.length > 1 ? (
                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setHeroIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length)
                        }
                        className="rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-bold text-white hover:bg-black/80"
                      >
                        ‹ Prev
                      </button>
                      <span className="text-[12px] font-semibold text-white">
                        {(heroIdx % heroSlides.length) + 1} / {heroSlides.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setHeroIdx((i) => (i + 1) % heroSlides.length)}
                        className="rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-bold text-white hover:bg-black/80"
                      >
                        Next ›
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
              </div>
            </section>
          </>
        ) : null}

        {/* 3B. SHOP PAGE TOP BANNER */}
        {activePage === "shop" ? (
          <section className="px-4 pt-6 sm:px-8" style={{ backgroundColor: previewTheme.surfaceBg }}>
            <div className="mx-auto max-w-5xl">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setDrawer({ kind: "shop-hero" })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setDrawer({ kind: "shop-hero" });
                }}
                className="group relative flex cursor-pointer flex-col items-center justify-between gap-6 overflow-hidden rounded-[24px] border-2 border-dashed border-brand/30 p-6 transition-all hover:border-brand sm:flex-row sm:p-8"
                style={{ backgroundColor: previewTheme.sectionBg }}
              >
                <div className="flex-1 text-center sm:text-left">
                  <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-brand-dark shadow-sm">
                    ✎ Click to Edit Shop Banner &amp; Photo
                  </span>
                  <h2 className="font-display text-[36px] leading-tight text-plum sm:text-[44px]">
                    {settings.shopPage.title}
                  </h2>
                  <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-plum-muted">
                    {settings.shopPage.subtitle}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                    {settings.shopPage.stat1 ? (
                      <span className="rounded-full bg-white px-3.5 py-1.5 text-[12px] font-semibold text-brand-dark shadow-soft">
                        ✦ {settings.shopPage.stat1}
                      </span>
                    ) : null}
                    {settings.shopPage.stat2 ? (
                      <span className="rounded-full bg-white px-3.5 py-1.5 text-[12px] font-semibold text-brand-dark shadow-soft">
                        🎁 {settings.shopPage.stat2}
                      </span>
                    ) : null}
                  </div>
                </div>

                {settings.shopPage.image ? (
                  <div className="relative h-56 w-48 shrink-0 overflow-hidden rounded-t-full rounded-b-[20px] border-4 border-white bg-white shadow-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.shopPage.image}
                      alt="Shop hero preview"
                      className="h-full w-full object-cover"
                    />
                    {settings.shopPage.imageBadge ? (
                      <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-brand-dark shadow">
                        {settings.shopPage.imageBadge}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        {/* 4 & 5. Ordered Home Sections (Trending & Categories) or Shop Products */}
        {(() => {
          const homeSections = settings.homeLayout?.sections ?? [];
          const ti = homeSections.findIndex((s) => s.key === "trending");
          const ci = homeSections.findIndex((s) => s.key === "categories");
          const trendingFirst = ti >= 0 && ci >= 0 ? ti < ci : true;

          const categoryBlock =
            activePage === "home" ? (
              <section
                key="studio-categories"
                className="border-y border-line px-4 py-8 sm:px-8"
                style={{ backgroundColor: previewTheme.sectionBg }}
              >
                <div className="mx-auto max-w-5xl">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[28px] text-plum">
                        Shop by <span style={{ color: previewTheme.brandColor }}>Category</span>
                      </h3>
                      <p className="text-[13px] text-plum-muted">
                        Click any category tile to edit, create sub-categories, or add products into it.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={swapTrendingAndCategories}
                        className="rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-semibold text-plum hover:border-brand hover:text-brand"
                      >
                        {trendingFirst ? "↑ Move Above Trending" : "↓ Move Below Trending"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawer({ kind: "category", category: null })}
                        className="rounded-full bg-brand px-4 py-2 text-[12.5px] font-bold text-white shadow-soft hover:bg-brand-dark"
                      >
                        + New Category
                      </button>
                    </div>
                  </div>

                  <div
                    className={`grid gap-3 ${
                      viewport === "mobile"
                        ? "grid-cols-2"
                        : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
                    }`}
                  >
                    {rootCategories.map((cat) => {
                      const subCount = categories.filter((c) => c.parentId === cat.id).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setDrawer({ kind: "category", category: cat })}
                          className="group relative flex flex-col items-center text-center"
                        >
                          <span className="absolute right-2 top-2 z-10 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-brand opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                            ✎ Edit
                          </span>
                          <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-line bg-white shadow-soft transition-all group-hover:-translate-y-0.5 group-hover:border-brand">
                            {cat.imageUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={cat.imageUrl}
                                alt={cat.name}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-surface text-brand group-hover:bg-brand group-hover:text-white">
                                <Icon name={cat.icon || "redeem"} className="text-[36px]" />
                              </div>
                            )}
                          </div>
                          <p className="mt-2 font-display text-[17px] leading-snug text-plum">
                            {cat.name}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-plum-muted">
                            {cat.productCount} items
                            {subCount > 0 ? ` · ${subCount} sub` : ""}
                          </p>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setDrawer({ kind: "category", category: null })}
                      className="flex min-h-[124px] flex-col items-center justify-center gap-1.5 rounded-[20px] border-2 border-dashed border-brand/40 bg-white/70 p-4 text-center text-brand transition-colors hover:border-brand hover:bg-white"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-section text-[20px] font-bold">
                        +
                      </span>
                      <span className="text-[13px] font-bold">Add Category</span>
                    </button>
                  </div>
                </div>

                {/* For Relationship Preview (Clickable — Edit Photo & Assign Products) */}
                {settings.relationshipSection?.enabled ? (
                  <div className="mx-auto mt-10 max-w-5xl border-t border-line/60 pt-8">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-[24px] text-plum">
                          {settings.relationshipSection.title || "For Relationship"}
                        </h4>
                        <p className="text-[12.5px] text-plum-muted">
                          Click any relationship card to upload its photo or add/assign products inside it.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDrawer({ kind: "relationship", item: null })}
                        className="rounded-full bg-brand px-4 py-2 text-[12px] font-bold text-white shadow-soft hover:bg-brand-dark"
                      >
                        + Add Relationship
                      </button>
                    </div>
                    <div
                      className={`grid gap-3 ${
                        viewport === "mobile"
                          ? "grid-cols-2"
                          : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
                      }`}
                    >
                      {settings.relationshipSection.items.map((rel) => {
                        const tagMatch = rel.href.match(/[?&]tag=([^&]+)/i)?.[1]?.toLowerCase() ||
                          rel.label.trim().toLowerCase().replace(/\s+/g, "-");
                        const relCount = products.filter((p) =>
                          p.tags?.some((t) => t.toLowerCase() === tagMatch),
                        ).length;
                        return (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => setDrawer({ kind: "relationship", item: rel })}
                            className="group relative flex flex-col items-center text-center"
                          >
                            <span className="absolute right-2 top-2 z-10 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-brand opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                              ✎ Edit
                            </span>
                            <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-line bg-white shadow-soft transition-all group-hover:-translate-y-0.5 group-hover:border-brand">
                              {rel.imageUrl ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={rel.imageUrl}
                                  alt={rel.label}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-surface text-brand group-hover:bg-brand group-hover:text-white">
                                  <Icon name="favorite" className="text-[32px]" />
                                </div>
                              )}
                            </div>
                            <p className="mt-1.5 font-display text-[16px] text-plum">{rel.label}</p>
                            <p className="text-[11px] text-plum-muted">{relCount} items</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </section>
            ) : null;

          const productsBlock =
            activePage === "home" || activePage === "shop" ? (
              <section
                key="studio-products"
                className="px-4 py-8 sm:px-8"
                style={{ backgroundColor: previewTheme.surfaceBg }}
              >
                <div className="mx-auto max-w-5xl">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-[28px] text-plum">
                        {activePage === "home" ? "Trending Now / " : "Storefront "}
                        <span style={{ color: previewTheme.brandColor }}>Products</span>
                      </h3>
                      <p className="text-[13px] text-plum-muted">
                        Click any product to edit details, upload photos, or toggle customer Photo/Name/Music inputs.
                      </p>
                    </div>
                    {activePage === "home" ? (
                      <button
                        type="button"
                        onClick={swapTrendingAndCategories}
                        className="rounded-full border border-line bg-white px-3.5 py-2 text-[12px] font-semibold text-plum hover:border-brand hover:text-brand"
                      >
                        {trendingFirst ? "↓ Move Below Categories" : "↑ Move Above Categories"}
                      </button>
                    ) : null}

              {builtinProducts.length > 0 ? (
                <div className="inline-flex rounded-full border border-line bg-white p-1 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setCatalogMode("store")}
                    className={`rounded-full px-3.5 py-1 text-[12.5px] font-bold transition-colors ${
                      catalogMode === "store" ? "bg-brand text-white" : "text-plum-muted"
                    }`}
                  >
                    Your Store Products ({products.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogMode("builtin")}
                    className={`rounded-full px-3.5 py-1 text-[12.5px] font-bold transition-colors ${
                      catalogMode === "builtin" ? "bg-brand text-white" : "text-plum-muted"
                    }`}
                  >
                    Built-in Keepsakes ({builtinProducts.length})
                  </button>
                </div>
              ) : null}
            </div>

            {catalogMode === "store" || builtinProducts.length === 0 ? (
              <>
                <div className="mb-4 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryFilter("all")}
                    className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${
                      selectedCategoryFilter === "all"
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-white text-plum"
                    }`}
                  >
                    All ({products.length})
                  </button>
                  {rootCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat.id)}
                      className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${
                        selectedCategoryFilter === cat.id
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-white text-plum"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>

                <div
                  className={`grid gap-4 ${
                    viewport === "mobile"
                      ? "grid-cols-1"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                  }`}
                >
                  {/* + Add New Product Card */}
                  <button
                    type="button"
                    onClick={() =>
                      setDrawer({
                        kind: "product",
                        product: null,
                        initialCategoryIds:
                          selectedCategoryFilter !== "all" ? [selectedCategoryFilter] : [],
                      })
                    }
                    className="flex min-h-[280px] flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-brand/45 bg-section/60 p-6 text-center transition-all hover:border-brand hover:bg-section"
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[28px] font-bold text-brand shadow-soft">
                      +
                    </span>
                    <span className="font-display text-[22px] text-plum">Add New Product</span>
                    <span className="max-w-[210px] text-[12.5px] text-plum-muted">
                      Upload photos, set price, choose categories &amp; customer Photo/Music inputs
                    </span>
                  </button>

                  {filteredStoreProducts.map((product) => {
                    const thumb =
                      product.images.find((i) => i.isPrimary)?.url ?? product.images[0]?.url;
                    const inputBadges = summarizeCustomizationConfig(product.customizationConfig);
                    const isActive = product.status === "ACTIVE";

                    return (
                      <article
                        key={product.id}
                        className="flex flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-soft transition-shadow hover:shadow-cardHover"
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setDrawer({ kind: "product", product })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ")
                              setDrawer({ kind: "product", product });
                          }}
                          className="group relative aspect-[4/3] cursor-pointer overflow-hidden bg-surface"
                        >
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt={product.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : null}
                          <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase shadow-sm ${
                                isActive
                                  ? "bg-emerald-600 text-white"
                                  : "bg-gray-800/80 text-white"
                              }`}
                            >
                              {isActive ? "Live" : product.status}
                            </span>
                            {product.badge ? (
                              <span className="rounded-full bg-brand px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                                {product.badge}
                              </span>
                            ) : null}
                          </div>
                          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/95 px-3 py-1 text-[11.5px] font-bold text-plum shadow">
                            ✎ Click to Edit
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col gap-2 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-display text-[20px] leading-snug text-plum">
                              {product.title}
                            </h4>
                            <span className="shrink-0 font-bold text-brand-dark">
                              {formatPrice(product.priceInr)}
                            </span>
                          </div>

                          {/* Customer input summary pills */}
                          <div className="flex flex-wrap gap-1">
                            {inputBadges.length > 0 ? (
                              inputBadges.map((b) => (
                                <span
                                  key={b}
                                  className="rounded-full bg-section px-2 py-0.5 text-[11px] font-semibold text-plum"
                                >
                                  {b}
                                </span>
                              ))
                            ) : (
                              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                                No custom inputs
                              </span>
                            )}
                          </div>

                          <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-line/60 pt-2.5">
                            <button
                              type="button"
                              onClick={() => setDrawer({ kind: "product", product })}
                              className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-plum hover:border-brand hover:text-brand"
                            >
                              ✎ Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDrawer({
                                  kind: "inputs",
                                  title: product.title,
                                  slug: product.slug,
                                  isBuiltin: false,
                                  dbProduct: product,
                                  config: product.customizationConfig,
                                })
                              }
                              className="rounded-full border border-brand/30 bg-section px-3 py-1 text-[12px] font-semibold text-brand-dark hover:border-brand"
                            >
                              ⚙️ Customer Inputs
                            </button>
                            <button
                              type="button"
                              disabled={togglingId === product.id}
                              onClick={() => void toggleProductVisibility(product)}
                              className="ml-auto rounded-full border border-line px-2.5 py-1 text-[11.5px] font-semibold text-plum-muted hover:border-brand hover:text-plum disabled:opacity-50"
                            >
                              {isActive ? "Hide" : "Publish"}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            ) : (
              <div
                className={`grid gap-4 ${
                  viewport === "mobile"
                    ? "grid-cols-1"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {filteredBuiltinProducts.map((product) => {
                  const cfg = builtinRules[product.slug];
                  const badges = cfg ? summarizeCustomizationConfig(cfg) : [];
                  return (
                    <article
                      key={product.slug}
                      className="flex flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-soft"
                    >
                      <div className="relative aspect-[4/3] bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.image}
                          alt={product.title}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold text-plum shadow">
                          Built-in Keepsake
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display text-[20px] leading-snug text-plum">
                            {product.title}
                          </h4>
                          <span className="shrink-0 font-bold text-brand-dark">
                            {formatPrice(product.price)}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {badges.length > 0 ? (
                            badges.map((b) => (
                              <span
                                key={b}
                                className="rounded-full bg-section px-2 py-0.5 text-[11px] font-semibold text-plum"
                              >
                                {b}
                              </span>
                            ))
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                              No customer inputs
                            </span>
                          )}
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/60 pt-2.5">
                          {cfg ? (
                            <button
                              type="button"
                              onClick={() =>
                                setDrawer({
                                  kind: "inputs",
                                  title: product.title,
                                  slug: product.slug,
                                  isBuiltin: true,
                                  config: cfg,
                                })
                              }
                              className="rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-brand-dark"
                            >
                              ⚙️ Set Photo / Name / Music
                            </button>
                          ) : null}
                          <Link
                            href={`/product/${product.slug}`}
                            target="_blank"
                            className="text-[12px] font-semibold text-plum-muted hover:text-brand"
                          >
                            View Page ↗
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                  })}
                </div>
              )}
            </div>
          </section>
            ) : null;

          if (activePage === "home") {
            return trendingFirst ? [productsBlock, categoryBlock] : [categoryBlock, productsBlock];
          }
          return productsBlock;
        })()}

        {/* 5A. HOME PAGE PRODUCT SHOWCASE VIDEOS */}
        {activePage === "home" ? (
          <section
            className="border-t border-line px-4 py-8 sm:px-8"
            style={{ backgroundColor: previewTheme.sectionBg }}
          >
            <div className="mx-auto max-w-5xl">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="mb-1 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-brand-dark shadow-sm">
                    Shoppable Product Videos
                  </span>
                  <h3 className="font-display text-[28px] text-plum">
                    {settings.videoSection.title}
                  </h3>
                  <p className="text-[13px] text-plum-muted">
                    {settings.videoSection.enabled
                      ? settings.videoSection.subtitle || "Customers click any video to buy the product"
                      : "Section currently hidden on homepage"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawer({ kind: "videos" })}
                  className="rounded-full bg-brand px-4 py-2 text-[12.5px] font-bold text-white shadow-soft hover:bg-brand-dark"
                >
                  ✎ Manage Product Videos ({settings.videoSection.items.length})
                </button>
              </div>

              {settings.videoSection.items.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setDrawer({ kind: "videos" })}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-brand/45 bg-white/80 p-8 text-center transition-colors hover:border-brand hover:bg-white"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-section text-[22px]">
                    🎬
                  </span>
                  <span className="font-display text-[22px] text-plum">
                    Add Shoppable Product Videos
                  </span>
                  <span className="max-w-md text-[13px] text-plum-muted">
                    Upload short MP4 clips or paste YouTube / Shorts links and link each video to
                    a product. Shoppers click a video and go straight to buy!
                  </span>
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {settings.videoSection.items.map((vid) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => setDrawer({ kind: "videos" })}
                      className="group relative flex aspect-[9/14] flex-col justify-end overflow-hidden rounded-[20px] border border-line bg-black text-left shadow-soft transition-transform hover:-translate-y-0.5"
                    >
                      {vid.videoUrl.includes("youtube.com") || vid.videoUrl.includes("youtu.be") ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-plum/85 p-3 text-center text-white">
                          <Icon name="play_circle" className="text-[36px] text-white" />
                          <span className="text-[11px] font-semibold opacity-90">YouTube Reel</span>
                        </div>
                      ) : (
                        <video
                          src={vid.videoUrl}
                          muted
                          loop
                          playsInline
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      )}
                      <span className="absolute right-2.5 top-2.5 z-10 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold text-plum shadow">
                        ✎ Edit
                      </span>
                      <div className="relative z-10 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 text-white">
                        <p className="truncate text-[12.5px] font-bold">{vid.title}</p>
                        <p className="truncate text-[11px] text-white/80">
                          Opens: {vid.href}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : null}

        {/* 5B. SHOP PAGE SUPPORT CTA BANNER */}
        {activePage === "shop" ? (
          <section className="px-4 pb-8 sm:px-8" style={{ backgroundColor: previewTheme.surfaceBg }}>
            <div className="mx-auto max-w-5xl">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setDrawer({ kind: "shop-support" })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setDrawer({ kind: "shop-support" });
                }}
                className="flex cursor-pointer flex-col items-center justify-between gap-4 rounded-[22px] border-2 border-dashed border-brand/30 p-6 transition-all hover:border-brand sm:flex-row"
                style={{ backgroundColor: previewTheme.sectionBg }}
              >
                <div>
                  <span className="mb-1 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-brand-dark">
                    ✎ Click to Edit Support Banner
                  </span>
                  <h4 className="font-display text-[22px] text-plum">
                    {settings.shopPage.supportTitle}
                  </h4>
                  <p className="mt-1 text-[13.5px] text-plum-muted">
                    {settings.shopPage.supportSubtitle}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-5 py-2.5 text-[12.5px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: previewTheme.brandColor }}
                >
                  {settings.shopPage.supportCtaLabel}
                </span>
              </div>
            </div>
          </section>
        ) : null}

        {/* 6. ABOUT PAGE SECTIONS */}
        {activePage === "about" ? (
          <div style={{ backgroundColor: previewTheme.surfaceBg }}>
            <section className="px-4 pt-6 sm:px-8">
              <div className="mx-auto max-w-5xl">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setDrawer({ kind: "about-hero" })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setDrawer({ kind: "about-hero" });
                  }}
                  className="flex cursor-pointer flex-col items-center justify-between gap-6 rounded-[24px] border-2 border-dashed border-brand/30 p-6 transition-all hover:border-brand sm:flex-row sm:p-8"
                  style={{ backgroundColor: previewTheme.sectionBg }}
                >
                  <div className="flex-1 text-center sm:text-left">
                    <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-brand-dark shadow-sm">
                      ✎ Click to Edit About Hero &amp; Photo
                    </span>
                    <p className="text-[11.5px] font-bold uppercase tracking-wider text-brand">
                      {settings.aboutPage.eyebrow}
                    </p>
                    <h2 className="mt-1 font-display text-[36px] leading-tight text-plum sm:text-[44px]">
                      {settings.aboutPage.title}
                    </h2>
                    <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-plum-muted">
                      {settings.aboutPage.subtitle}
                    </p>
                    <span
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[12.5px] font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: previewTheme.brandColor }}
                    >
                      {settings.aboutPage.ctaLabel} →
                    </span>
                  </div>

                  {settings.aboutPage.heroImage ? (
                    <div className="relative h-56 w-48 shrink-0 overflow-hidden rounded-t-full rounded-b-[20px] border-4 border-white bg-white shadow-card">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={settings.aboutPage.heroImage}
                        alt="About story preview"
                        className="h-full w-full object-cover"
                      />
                      {settings.aboutPage.imageBadge ? (
                        <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-brand-dark shadow">
                          {settings.aboutPage.imageBadge}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="px-4 py-8 sm:px-8">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setDrawer({ kind: "about-story" })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setDrawer({ kind: "about-story" });
                }}
                className="mx-auto max-w-5xl cursor-pointer rounded-[24px] border-2 border-dashed border-brand/25 bg-white/80 p-6 transition-all hover:border-brand sm:p-8"
              >
                <div className="mx-auto max-w-3xl text-center">
                  <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-section px-3 py-1 text-[11px] font-bold text-brand-dark">
                    ✎ Click to Edit Brand Story &amp; Highlight Cards
                  </span>
                  <h3 className="font-display text-[28px] text-plum sm:text-[34px]">
                    {settings.aboutPage.storyHeading}
                  </h3>
                  <div className="mt-4 space-y-3 text-[14.5px] leading-relaxed text-plum-muted">
                    {settings.aboutPage.storyParagraphs.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                </div>

                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  {settings.aboutPage.pillars.map((pillar, i) => (
                    <div
                      key={`${pillar.title}-${i}`}
                      className="flex flex-col gap-2 rounded-[18px] border border-line bg-surface/60 p-4"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow-sm">
                        <Icon name={pillar.icon || "auto_awesome"} className="text-[20px]" />
                      </span>
                      <p className="font-display text-[20px] text-plum">{pillar.title}</p>
                      <p className="text-[13px] text-plum-muted">{pillar.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        ) : null}
      </div>

      {/* Contextual Slide-Over Edit Drawers */}
      <StudioDrawer
        open={drawer !== null}
        wide={drawer?.kind === "product" || drawer?.kind === "inputs"}
        title={
          drawer?.kind === "announcement"
            ? "Edit Announcement Banner"
            : drawer?.kind === "hero-text"
              ? "Edit Hero Headline & Buttons"
              : drawer?.kind === "hero-slides"
                ? "Hero Arch Photos & Click Destinations"
                : drawer?.kind === "videos"
                  ? "Homepage Product Videos"
                  : drawer?.kind === "theme"
                  ? "Website Colors & Brand Theme"
                  : drawer?.kind === "shop-hero"
                    ? "Edit Shop Page Banner"
                    : drawer?.kind === "shop-support"
                      ? "Edit Shop Support Box"
                      : drawer?.kind === "about-hero"
                        ? "Edit About Page Hero"
                        : drawer?.kind === "about-story"
                          ? "Edit Story & Highlight Cards"
                          : drawer?.kind === "relationship"
                            ? drawer.item
                              ? `Edit Relationship: ${drawer.item.label}`
                              : "Add Relationship Card"
                          : drawer?.kind === "category"
                    ? drawer.category
                      ? `Edit Category: ${drawer.category.name}`
                      : "Create New Category"
                    : drawer?.kind === "product"
                      ? drawer.product
                        ? `Edit Product: ${drawer.product.title}`
                        : "Add New Product"
                      : drawer?.kind === "inputs"
                        ? `Customer Inputs: ${drawer.title}`
                        : ""
        }
        subtitle={
          drawer?.kind === "inputs"
            ? "Choose what customers see on this product's page before adding to cart."
            : drawer?.kind === "hero-slides"
              ? "Swipeable showcase photos on your homepage."
              : undefined
        }
        onClose={() => {
          setPreviewTheme(settings.theme);
          setDrawer(null);
        }}
      >
        {drawer?.kind === "announcement" ? (
          <AnnouncementDrawerContent
            settings={settings}
            onSave={(patch) => saveSettingsPatch(patch, "Saved announcement banner.")}
          />
        ) : null}

        {drawer?.kind === "hero-text" ? (
          <HeroTextDrawerContent
            settings={settings}
            linkOptions={linkOptions}
            onSave={(patch) => saveSettingsPatch(patch, "Saved hero text & buttons.")}
          />
        ) : null}

        {drawer?.kind === "hero-slides" ? (
          <HeroSlidesDrawerContent
            settings={settings}
            linkOptions={linkOptions}
            onSave={(patch) => saveSettingsPatch(patch, "Updated hero photos & links.")}
          />
        ) : null}

        {drawer?.kind === "videos" ? (
          <VideoSectionDrawerContent
            videoSection={settings.videoSection}
            linkOptions={linkOptions}
            onSave={(patch) => saveSettingsPatch(patch, "Saved homepage product videos.")}
          />
        ) : null}

        {drawer?.kind === "theme" ? (
          <ThemeDrawerContent
            theme={previewTheme}
            onPreviewChange={setPreviewTheme}
            onSave={(patch) => saveSettingsPatch(patch, "Updated website theme colors.")}
          />
        ) : null}

        {drawer?.kind === "shop-hero" ? (
          <ShopHeroDrawerContent
            shopPage={settings.shopPage}
            onSave={(patch) => saveSettingsPatch(patch, "Updated Shop page banner.")}
          />
        ) : null}

        {drawer?.kind === "shop-support" ? (
          <ShopSupportDrawerContent
            shopPage={settings.shopPage}
            onSave={(patch) => saveSettingsPatch(patch, "Updated Shop support box.")}
          />
        ) : null}

        {drawer?.kind === "about-hero" ? (
          <AboutHeroDrawerContent
            aboutPage={settings.aboutPage}
            onSave={(patch) => saveSettingsPatch(patch, "Updated About hero banner.")}
          />
        ) : null}

        {drawer?.kind === "about-story" ? (
          <AboutStoryDrawerContent
            aboutPage={settings.aboutPage}
            onSave={(patch) => saveSettingsPatch(patch, "Updated About story & highlight cards.")}
          />
        ) : null}

        {drawer?.kind === "relationship" ? (
          <RelationshipDrawerContent
            key={drawer.item?.id ?? "new-relationship"}
            item={drawer.item}
            relationshipSection={settings.relationshipSection}
            allProducts={products}
            onSaveSettings={(patch) => saveSettingsPatch(patch, "Saved relationship section.")}
            onProductsChanged={() => refreshAllData()}
            onAddNewProduct={(tag, label) =>
              setDrawer({
                kind: "product",
                product: null,
                initialTags: [tag],
                contextCategoryName: `For ${label}`,
              })
            }
          />
        ) : null}

        {drawer?.kind === "category" ? (
          <CategoryDrawerContent
            key={drawer.category?.id ?? "new-category"}
            category={drawer.category}
            allCategories={categories}
            initialParentId={drawer.initialParentId}
            onSaved={(msg) => {
              setDrawer(null);
              showToast(msg);
              void refreshAllData();
            }}
            onSelectCategory={(cat) => setDrawer({ kind: "category", category: cat })}
            onAddProductInCategory={(catIds, catName) =>
              setDrawer({
                kind: "product",
                product: null,
                initialCategoryIds: catIds,
                contextCategoryName: catName,
              })
            }
          />
        ) : null}

        {drawer?.kind === "product" ? (
          <ProductDrawerContent
            key={drawer.product?.id ?? `new-prod-${(drawer.initialCategoryIds ?? []).join("-")}`}
            product={drawer.product}
            categories={categories}
            initialCategoryIds={drawer.initialCategoryIds}
            initialTags={drawer.initialTags}
            contextCategoryName={drawer.contextCategoryName}
            onSaved={(msg) => {
              setDrawer(null);
              showToast(msg);
              void refreshAllData();
            }}
            onCancel={() => setDrawer(null)}
          />
        ) : null}

        {drawer?.kind === "inputs" ? (
          <PersonalizationPreviewDrawer
            key={drawer.slug}
            productTitle={drawer.title}
            productSlug={drawer.slug}
            isBuiltin={drawer.isBuiltin}
            initialConfig={drawer.config}
            onSave={(next) => saveProductInputs(drawer, next)}
          />
        ) : null}
      </StudioDrawer>
    </div>
  );
}
