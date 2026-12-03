/**
 * catalog.ts — the single product catalogue for the whole storefront.
 *
 * Home reads the `featured` items (in `homeOrder`), the Shop page paginates the
 * full list, and Collections/Search filter by `tags`.
 *
 * When the backend lands this array is replaced by a Prisma query in
 * `src/services/product.service.ts` — no UI changes are required because every
 * page consumes the selectors below, never the raw array.
 */

import type { ProductCustomizationConfig } from "./personalization";

export type Product = {
  id: string;
  /** URL slug */
  slug: string;
  title: string;
  description: string;
  /** Selling price in rupees */
  price: number;
  /** Original / MRP price, shown struck-through */
  compareAt: number;
  image: string;
  /** Additional gallery images for product detail slider */
  gallery?: string[];
  /** Optional product showcase video URL (/uploads/..., .mp4, or YouTube URL) */
  videoUrl?: string;
  /** Ribbon badge, e.g. "Bestseller" */
  badge?: string;
  rating?: number;
  reviewCount?: number;
  /** Filter tags used by the shop / collections / search */
  tags: string[];
  /** Customer personalization requirements (photo, name/text, music, notes) */
  customization?: ProductCustomizationConfig;
};

export type CatalogProduct = Product & {
  featured?: boolean;
  homeOrder?: number;
};

export type FilterChip = { label: string; tag: string; icon: string };

/* ──────────────────────────────────────────────────────────────────────────
   CATALOGUE  (products are managed in the database via Admin)
   ────────────────────────────────────────────────────────────────────────── */
export const catalog: CatalogProduct[] = [];

/* ──────────────────────────────────────────────────────────────────────────
   SELECTORS — pages consume these, never the raw array
   ────────────────────────────────────────────────────────────────────────── */

/** Home page "Trending Now" — the featured keepsakes in design order. */
export const featuredProducts: Product[] = catalog
  .filter((p) => p.featured)
  .sort((a, b) => (a.homeOrder ?? 99) - (b.homeOrder ?? 99));

export function getProductBySlug(slug: string) {
  return catalog.find((p) => p.slug === slug);
}

/** Fetch several products by slug, preserving the order of the input list. */
export function getProductsBySlugs(slugs: string[]): Product[] {
  return slugs
    .map((slug) => catalog.find((p) => p.slug === slug))
    .filter((p): p is CatalogProduct => Boolean(p));
}

export function getProductsByTag(tag: string): Product[] {
  if (!tag || tag === "all") return catalog;
  return catalog.filter((p) => p.tags.includes(tag));
}

export function searchProducts(query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return catalog.filter((p) =>
    [p.title, p.description, ...p.tags].some((field) => field.toLowerCase().includes(q)),
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   SHOP PAGE CONTENT
   ────────────────────────────────────────────────────────────────────────── */
export const shopHero = {
  title: "All Products",
  highlight: "Products",
  subtitle:
    "Discover our handcrafted collection designed to turn precious moments into lasting, heartwarming memories.",
  stats: [
    { icon: "auto_awesome", label: "100% Handcrafted" },
    { icon: "redeem", label: "Custom Engraved" },
  ],
  image: "/images/shop/hero.jpg",
  imageBadge: "Crafted in Mumbai",
};

export const shopFilters: FilterChip[] = [
  { label: "All Products", tag: "all", icon: "apps" },
  { label: "Trending", tag: "trending", icon: "local_fire_department" },
  { label: "Top Selling", tag: "bestseller", icon: "star" },
  { label: "Offers", tag: "offers", icon: "percent" },
  { label: "Gift Hamper Box", tag: "hampers", icon: "featured_seasonal_and_gifts" },
  { label: "Mini Gifts", tag: "mini", icon: "loyalty" },
  { label: "Birthday & Anniversary", tag: "birthday", icon: "cake" },
  { label: "Frames & Wall Decor", tag: "frames", icon: "photo_frame" },
  { label: "Glowing Gifts", tag: "glowing", icon: "light" },
  { label: "Album", tag: "album", icon: "photo_library" },
  { label: "Everyday Gifts", tag: "everyday", icon: "favorite" },
  { label: "Greetings", tag: "greetings", icon: "mail" },
];

export const sortOptions = [
  { label: "Featured", value: "featured" },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" },
  { label: "Top Rated", value: "rating" },
  { label: "Biggest Discount", value: "discount" },
] as const;

export const shopSupportCta = {
  title: "Can't find what you need?",
  subtitle:
    "Looking for something uniquely tailored? Our personal gift designer is here to help you craft it.",
  cta: "Chat with Us on WhatsApp",
};

/* ──────────────────────────────────────────────────────────────────────────
   COLLECTIONS — the category tiles on the Home page map to these
   ────────────────────────────────────────────────────────────────────────── */
export const collections: Record<
  string,
  { title: string; tag: string; description: string; icon: string }
> = {
  hampers: {
    title: "Hampers",
    tag: "hampers",
    description: "Ribboned luxury boxes curated for every celebration.",
    icon: "featured_seasonal_and_gifts",
  },
  birthday: {
    title: "Birthday",
    tag: "birthday",
    description: "Pop-out boxes, star maps and keepsakes for their big day.",
    icon: "cake",
  },
  love: {
    title: "Love",
    tag: "love",
    description: "Heart lamps, couple frames and little tokens of affection.",
    icon: "local_florist",
  },
  greetings: {
    title: "Greetings",
    tag: "greetings",
    description: "Wax-seal kits, albums and notes worth keeping forever.",
    icon: "mail",
  },
  "gift-cards": {
    title: "Gift Cards",
    tag: "all",
    description: "Let them choose their own handcrafted keepsake.",
    icon: "card_giftcard",
  },
};
