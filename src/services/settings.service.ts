import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { hero } from "@/config/content";
import {
  DEFAULT_DELIVERY_SETTINGS,
  normalizeDeliverySettings,
  type DeliverySettings,
} from "@/lib/delivery";
import {
  DEFAULT_GIFT_WRAP_SETTINGS,
  normalizeGiftWrapSettings,
  type GiftWrapSettings,
} from "@/lib/gift-wrap";
import {
  DEFAULT_SETTINGS,
  type SiteSettings,
  type HomepageVideoItem,
  type HeroSlide,
  type HeroBannerSize,
  type HeroTransitionEffect,
} from "@/config/site-settings";
export * from "@/config/site-settings";

function normalizeVideoSection(
  raw: Partial<SiteSettings["videoSection"]> | undefined,
): SiteSettings["videoSection"] {
  const merged = { ...DEFAULT_SETTINGS.videoSection, ...(raw ?? {}) };
  const rawItems = Array.isArray(raw?.items) ? raw.items : DEFAULT_SETTINGS.videoSection.items;
  const items: HomepageVideoItem[] = rawItems
    .map((entry, idx): HomepageVideoItem | null => {
      if (!entry || typeof entry !== "object") return null;
      const e = entry as Record<string, unknown>;
      const videoUrl = typeof e.videoUrl === "string" ? e.videoUrl.trim().slice(0, 500) : "";
      if (!videoUrl || (!videoUrl.startsWith("/") && !/^https?:\/\//i.test(videoUrl))) {
        return null;
      }
      const id =
        typeof e.id === "string" && e.id.trim()
          ? e.id.trim().slice(0, 64)
          : `vid-${idx + 1}`;
      const href = sanitizeSlideHref(e.href, "/shop");
      const title =
        typeof e.title === "string" && e.title.trim()
          ? e.title.trim().slice(0, 120)
          : `Featured Keepsake #${idx + 1}`;
      const badge =
        typeof e.badge === "string" && e.badge.trim()
          ? e.badge.trim().slice(0, 30)
          : undefined;
      return { id, videoUrl, href, title, badge };
    })
    .filter((v): v is HomepageVideoItem => v !== null)
    .slice(0, 12);

  return {
    enabled: Boolean(merged.enabled),
    title: merged.title.trim() || DEFAULT_SETTINGS.videoSection.title,
    highlight: merged.highlight?.trim() ?? "",
    subtitle: merged.subtitle?.trim() ?? "",
    hideHowItWorks: Boolean(merged.hideHowItWorks),
    items,
  };
}

function sanitizeSlideHref(raw: unknown, fallback = "/shop"): string {
  const val = typeof raw === "string" ? raw.trim() : "";
  if (val.startsWith("/") || val.startsWith("https://")) return val;
  return fallback;
}

function normalizeHero(raw: Partial<SiteSettings["hero"]>): SiteSettings["hero"] {
  const merged = { ...DEFAULT_SETTINGS.hero, ...raw };
  const defaultHref = sanitizeSlideHref(merged.primaryCtaHref, "/shop");

  const rawSlides = Array.isArray(raw.slides)
    ? raw.slides
        .map((s) => ({
          imageUrl: typeof s?.imageUrl === "string" ? s.imageUrl.trim() : "",
          ...(typeof s?.mobileImageUrl === "string" && s.mobileImageUrl.trim()
            ? { mobileImageUrl: s.mobileImageUrl.trim() }
            : {}),
          href: sanitizeSlideHref(s?.href, defaultHref),
          ...(typeof s?.ctaLabel === "string" && s.ctaLabel.trim()
            ? { ctaLabel: s.ctaLabel.trim().slice(0, 40) }
            : {}),
        }))
        .filter((s) => Boolean(s.imageUrl))
    : [];

  const rawImages = Array.isArray(raw.images)
    ? raw.images.map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean)
    : [];

  const fallbackPrimary = (merged.imageUrl || DEFAULT_SETTINGS.hero.imageUrl).trim();

  let slides: HeroSlide[];
  if (rawSlides.length > 0) {
    slides = rawSlides;
  } else if (rawImages.length > 0) {
    slides = rawImages.map((u) => ({ imageUrl: u, href: defaultHref }));
  } else if (fallbackPrimary) {
    slides = [{ imageUrl: fallbackPrimary, href: defaultHref }];
  } else {
    slides = [{ imageUrl: hero.image, href: defaultHref }];
  }

  const images = slides.map((s) => s.imageUrl);

  const bannerSize: HeroBannerSize =
    merged.bannerSize === "compact" ||
    merged.bannerSize === "standard" ||
    merged.bannerSize === "tall" ||
    merged.bannerSize === "custom"
      ? merged.bannerSize
      : "auto";
  const desktopHeightPx = Math.min(800, Math.max(240, Math.round(Number(merged.desktopHeightPx ?? 480) || 480)));
  const mobileHeightPx = Math.min(520, Math.max(160, Math.round(Number(merged.mobileHeightPx ?? 240) || 240)));
  const imageFit = merged.imageFit === "contain" ? "contain" : "cover";
  const transitionEffect: HeroTransitionEffect =
    merged.transitionEffect === "fade" ||
    merged.transitionEffect === "zoom" ||
    merged.transitionEffect === "flip" ||
    merged.transitionEffect === "ken-burns"
      ? merged.transitionEffect
      : "slide";
  const autoPlaySeconds =
    merged.autoPlaySeconds === 0
      ? 0
      : Math.min(12, Math.max(2, Number(merged.autoPlaySeconds ?? 4.5) || 4.5));

  return {
    ...merged,
    slides,
    images,
    imageUrl: images[0] ?? DEFAULT_SETTINGS.hero.imageUrl,
    bannerSize,
    desktopHeightPx,
    mobileHeightPx,
    imageFit,
    transitionEffect,
    autoPlaySeconds,
  };
}

// In-memory fallback cache so settings work seamlessly even during DB cold-starts or connection blips
let memorySettings: SiteSettings = { ...DEFAULT_SETTINGS };

/**
 * Reads site appearance, hero, announcement and contact settings from the DB.
 * Falls back safely to default config if database is empty or unavailable.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const rows = await prisma.setting.findMany();
    if (!rows || rows.length === 0) {
      return memorySettings;
    }
    const map = new Map(rows.map((r) => [r.key, r.value as unknown]));

    const theme = (map.get("theme") as Partial<SiteSettings["theme"]>) ?? {};
    const branding = (map.get("branding") as Partial<SiteSettings["branding"]>) ?? {};
    const footer = (map.get("footer") as Partial<SiteSettings["footer"]>) ?? {};
    const homeLayout = (map.get("homeLayout") as Partial<SiteSettings["homeLayout"]>) ?? {};
    const seo = (map.get("seo") as Partial<SiteSettings["seo"]>) ?? {};
    const marketing = (map.get("marketing") as Partial<SiteSettings["marketing"]>) ?? {};
    const maintenance = (map.get("maintenance") as Partial<SiteSettings["maintenance"]>) ?? {};
    const policies = (map.get("policies") as Partial<SiteSettings["policies"]>) ?? {};
    const faq = (map.get("faq") as Partial<SiteSettings["faq"]>) ?? {};
    const notifications = (map.get("notifications") as Partial<SiteSettings["notifications"]>) ?? {};
    const heroContent = (map.get("hero") as Partial<SiteSettings["hero"]>) ?? {};
    const announcement = (map.get("announcement") as Partial<SiteSettings["announcement"]>) ?? {};
    const contact = (map.get("contact") as Partial<SiteSettings["contact"]>) ?? {};
    const shopPage = (map.get("shopPage") as Partial<SiteSettings["shopPage"]>) ?? {};
    const aboutPage = (map.get("aboutPage") as Partial<SiteSettings["aboutPage"]>) ?? {};
    const videoSection = (map.get("videoSection") as Partial<SiteSettings["videoSection"]>) ?? {};
    const relationshipSection =
      (map.get("relationshipSection") as Partial<SiteSettings["relationshipSection"]>) ?? {};
    const delivery = (map.get("delivery") as Partial<DeliverySettings>) ?? {};
    const giftWrap = (map.get("giftWrap") as Partial<GiftWrapSettings>) ?? {};

    memorySettings = {
      theme: { ...DEFAULT_SETTINGS.theme, ...memorySettings.theme, ...theme },
      branding: { ...DEFAULT_SETTINGS.branding, ...memorySettings.branding, ...branding },
      footer: { ...DEFAULT_SETTINGS.footer, ...memorySettings.footer, ...footer },
      homeLayout: {
        ...DEFAULT_SETTINGS.homeLayout,
        ...memorySettings.homeLayout,
        ...homeLayout,
        sections: Array.isArray(homeLayout.sections)
          ? homeLayout.sections
          : memorySettings.homeLayout.sections,
      },
      seo: { ...DEFAULT_SETTINGS.seo, ...memorySettings.seo, ...seo },
      marketing: { ...DEFAULT_SETTINGS.marketing, ...memorySettings.marketing, ...marketing },
      maintenance: { ...DEFAULT_SETTINGS.maintenance, ...memorySettings.maintenance, ...maintenance },
      policies: { ...DEFAULT_SETTINGS.policies, ...memorySettings.policies, ...policies },
      faq: {
        ...DEFAULT_SETTINGS.faq,
        ...memorySettings.faq,
        ...faq,
        items: Array.isArray(faq.items) ? faq.items : memorySettings.faq.items,
      },
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...memorySettings.notifications,
        ...notifications,
      },
      hero: normalizeHero({
        ...DEFAULT_SETTINGS.hero,
        ...heroContent,
        slides: Array.isArray(heroContent.slides) ? heroContent.slides : undefined,
        images: Array.isArray(heroContent.images)
          ? heroContent.images
          : heroContent.imageUrl
            ? [heroContent.imageUrl]
            : DEFAULT_SETTINGS.hero.images,
      }),
      announcement: { ...DEFAULT_SETTINGS.announcement, ...memorySettings.announcement, ...announcement },
      contact: { ...DEFAULT_SETTINGS.contact, ...memorySettings.contact, ...contact },
      shopPage: { ...DEFAULT_SETTINGS.shopPage, ...memorySettings.shopPage, ...shopPage },
      aboutPage: {
        ...DEFAULT_SETTINGS.aboutPage,
        ...memorySettings.aboutPage,
        ...aboutPage,
        storyParagraphs: Array.isArray(aboutPage.storyParagraphs)
          ? aboutPage.storyParagraphs
          : memorySettings.aboutPage.storyParagraphs,
        pillars: Array.isArray(aboutPage.pillars)
          ? aboutPage.pillars
          : memorySettings.aboutPage.pillars,
      },
      videoSection: normalizeVideoSection(videoSection),
      relationshipSection: {
        ...DEFAULT_SETTINGS.relationshipSection,
        ...memorySettings.relationshipSection,
        ...relationshipSection,
        items: Array.isArray(relationshipSection.items)
          ? relationshipSection.items
          : memorySettings.relationshipSection.items,
      },
      delivery: normalizeDeliverySettings({
        ...DEFAULT_DELIVERY_SETTINGS,
        ...memorySettings.delivery,
        ...delivery,
      }),
      giftWrap: normalizeGiftWrapSettings({
        ...DEFAULT_GIFT_WRAP_SETTINGS,
        ...memorySettings.giftWrap,
        ...giftWrap,
      }),
    };

    return memorySettings;
  } catch (err) {
    console.warn("Failed to fetch settings from Prisma, using cached/default configuration:", err);
    return memorySettings;
  }
}

/**
 * Updates site appearance, hero, announcement and contact settings.
 */
export async function updateSiteSettings(input: Partial<SiteSettings>): Promise<SiteSettings> {
  const normalizedHero = input.hero
    ? normalizeHero({
        ...memorySettings.hero,
        ...input.hero,
        slides: Array.isArray(input.hero.slides) ? input.hero.slides : undefined,
        images: Array.isArray(input.hero.images) ? input.hero.images : undefined,
      })
    : undefined;

  // Update memory cache immediately
  if (input.theme) memorySettings.theme = { ...memorySettings.theme, ...input.theme };
  if (input.branding) memorySettings.branding = { ...memorySettings.branding, ...input.branding };
  if (input.footer) memorySettings.footer = { ...memorySettings.footer, ...input.footer };
  if (input.homeLayout) {
    memorySettings.homeLayout = {
      ...memorySettings.homeLayout,
      ...input.homeLayout,
      sections: Array.isArray(input.homeLayout.sections)
        ? input.homeLayout.sections
        : memorySettings.homeLayout.sections,
    };
  }
  if (input.seo) memorySettings.seo = { ...memorySettings.seo, ...input.seo };
  if (input.marketing) memorySettings.marketing = { ...memorySettings.marketing, ...input.marketing };
  if (input.maintenance) memorySettings.maintenance = { ...memorySettings.maintenance, ...input.maintenance };
  if (input.policies) memorySettings.policies = { ...memorySettings.policies, ...input.policies };
  if (input.faq) {
    memorySettings.faq = {
      ...memorySettings.faq,
      ...input.faq,
      items: Array.isArray(input.faq.items) ? input.faq.items : memorySettings.faq.items,
    };
  }
  if (input.notifications) {
    memorySettings.notifications = {
      ...memorySettings.notifications,
      ...input.notifications,
    };
  }
  if (normalizedHero) memorySettings.hero = normalizedHero;
  if (input.announcement) memorySettings.announcement = { ...memorySettings.announcement, ...input.announcement };
  if (input.contact) memorySettings.contact = { ...memorySettings.contact, ...input.contact };
  if (input.shopPage) memorySettings.shopPage = { ...memorySettings.shopPage, ...input.shopPage };
  if (input.aboutPage) {
    memorySettings.aboutPage = {
      ...memorySettings.aboutPage,
      ...input.aboutPage,
      storyParagraphs: Array.isArray(input.aboutPage.storyParagraphs)
        ? input.aboutPage.storyParagraphs
        : memorySettings.aboutPage.storyParagraphs,
      pillars: Array.isArray(input.aboutPage.pillars)
        ? input.aboutPage.pillars
        : memorySettings.aboutPage.pillars,
    };
  }
  if (input.videoSection) {
    memorySettings.videoSection = normalizeVideoSection({
      ...memorySettings.videoSection,
      ...input.videoSection,
    });
  }
  if (input.relationshipSection) {
    memorySettings.relationshipSection = {
      ...memorySettings.relationshipSection,
      ...input.relationshipSection,
      items: Array.isArray(input.relationshipSection.items)
        ? input.relationshipSection.items.slice(0, 20)
        : memorySettings.relationshipSection.items,
    };
  }
  if (input.delivery) {
    memorySettings.delivery = normalizeDeliverySettings({
      ...memorySettings.delivery,
      ...input.delivery,
    });
  }
  if (input.giftWrap) {
    memorySettings.giftWrap = normalizeGiftWrapSettings({
      ...memorySettings.giftWrap,
      ...input.giftWrap,
    });
  }

  // Persist to Prisma concurrently
  try {
    const promises: Promise<unknown>[] = [];

    if (input.theme) {
      const val = input.theme as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "theme" },
          update: { value: val },
          create: { key: "theme", value: val },
        })
      );
    }

    if (normalizedHero) {
      const val = normalizedHero as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "hero" },
          update: { value: val },
          create: { key: "hero", value: val },
        })
      );
    }

    if (input.announcement) {
      const val = input.announcement as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "announcement" },
          update: { value: val },
          create: { key: "announcement", value: val },
        })
      );
    }

    if (input.contact) {
      const val = input.contact as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "contact" },
          update: { value: val },
          create: { key: "contact", value: val },
        })
      );
    }

    if (input.shopPage) {
      const val = memorySettings.shopPage as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "shopPage" },
          update: { value: val },
          create: { key: "shopPage", value: val },
        })
      );
    }

    if (input.aboutPage) {
      const val = memorySettings.aboutPage as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "aboutPage" },
          update: { value: val },
          create: { key: "aboutPage", value: val },
        })
      );
    }

    if (input.videoSection) {
      const val = memorySettings.videoSection as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "videoSection" },
          update: { value: val },
          create: { key: "videoSection", value: val },
        })
      );
    }

    if (input.delivery) {
      const val = memorySettings.delivery as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "delivery" },
          update: { value: val },
          create: { key: "delivery", value: val },
        })
      );
    }

    if (input.giftWrap) {
      const val = memorySettings.giftWrap as unknown as Prisma.InputJsonValue;
      promises.push(
        prisma.setting.upsert({
          where: { key: "giftWrap" },
          update: { value: val },
          create: { key: "giftWrap", value: val },
        })
      );
    }

    const extraKeys = [
      "branding",
      "footer",
      "homeLayout",
      "seo",
      "marketing",
      "maintenance",
      "policies",
      "faq",
      "notifications",
      "relationshipSection",
    ] as const;
    for (const key of extraKeys) {
      if (input[key]) {
        const val = memorySettings[key] as unknown as Prisma.InputJsonValue;
        promises.push(
          prisma.setting.upsert({
            where: { key },
            update: { value: val },
            create: { key, value: val },
          }),
        );
      }
    }

    if (promises.length > 0) {
      await Promise.all(promises);
    }
  } catch (err) {
    console.warn("Could not persist settings to database (using in-memory):", err);
  }

  return memorySettings;
}
