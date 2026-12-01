import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { hero } from "@/config/content";
import { colors } from "@/config/theme";
import { site } from "@/config/site";

export type HeroSlide = {
  imageUrl: string;
  href: string;
};

export type SiteSettings = {
  theme: {
    brandColor: string;
    brandDarkColor: string;
    surfaceBg: string;
    sectionBg: string;
  };
  hero: {
    title: string;
    highlight: string;
    subtitle: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    imageUrl: string;
    images: string[];
    slides: HeroSlide[];
  };
  announcement: {
    enabled: boolean;
    text: string;
    link: string;
  };
  contact: {
    whatsapp: string;
    email: string;
    hours: string;
  };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  theme: {
    brandColor: colors.brand,
    brandDarkColor: colors.brandDark,
    surfaceBg: colors.surfaceBg,
    sectionBg: colors.sectionBg,
  },
  hero: {
    title: hero.title,
    highlight: hero.highlight,
    subtitle: hero.subtitle,
    primaryCtaLabel: hero.primaryCta.label,
    primaryCtaHref: hero.primaryCta.href,
    secondaryCtaLabel: hero.secondaryCta.label,
    secondaryCtaHref: hero.secondaryCta.href,
    imageUrl: hero.image,
    images: [hero.image],
    slides: [{ imageUrl: hero.image, href: hero.primaryCta.href || "/shop" }],
  },
  announcement: {
    enabled: true,
    text: "✨ Handcrafted Personalized Gifts · Free Delivery Across India on Orders Above ₹499",
    link: "/shop",
  },
  contact: {
    whatsapp: site.contact.whatsapp,
    email: site.contact.email,
    hours: site.contact.hours,
  },
};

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
          href: sanitizeSlideHref(s?.href, defaultHref),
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

  return {
    ...merged,
    slides,
    images,
    imageUrl: images[0] ?? DEFAULT_SETTINGS.hero.imageUrl,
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
    const heroContent = (map.get("hero") as Partial<SiteSettings["hero"]>) ?? {};
    const announcement = (map.get("announcement") as Partial<SiteSettings["announcement"]>) ?? {};
    const contact = (map.get("contact") as Partial<SiteSettings["contact"]>) ?? {};

    memorySettings = {
      theme: { ...DEFAULT_SETTINGS.theme, ...memorySettings.theme, ...theme },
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
  if (normalizedHero) memorySettings.hero = normalizedHero;
  if (input.announcement) memorySettings.announcement = { ...memorySettings.announcement, ...input.announcement };
  if (input.contact) memorySettings.contact = { ...memorySettings.contact, ...input.contact };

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

    if (promises.length > 0) {
      await Promise.all(promises);
    }
  } catch (err) {
    console.warn("Could not persist settings to database (using in-memory):", err);
  }

  return memorySettings;
}
