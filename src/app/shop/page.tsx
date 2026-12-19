import type { Metadata } from "next";
import { shopFilters } from "@/config/catalog";
import { getMergedProducts } from "@/services/product.service";
import { getSiteSettings } from "@/services/settings.service";
import { ProductBrowser, ShopHero, SupportCta } from "@/features/shop";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Shop All Gifts",
  description:
    "Browse every handcrafted personalized gift — glowing photo lamps, engraved jewellery, memory frames and curated hampers. Filter by occasion, price and rating.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string | string[] }>;
}) {
  const [{ tag = "" }, allProducts, settings] = await Promise.all([
    searchParams,
    getMergedProducts(),
    getSiteSettings(),
  ]);
  const cleanTag = (typeof tag === "string" ? tag : tag[0] ?? "").trim().toLowerCase().slice(0, 120);
  const products = cleanTag
    ? allProducts.filter(
        (p) =>
          p.tags?.some((t) => t.toLowerCase() === cleanTag) ||
          p.title.toLowerCase().includes(cleanTag),
      )
    : allProducts;
  const { shopPage, relationshipSection } = settings;
  const matchedRelationship = cleanTag
    ? relationshipSection?.items?.find(
        (item) =>
          item.label.toLowerCase() === cleanTag ||
          item.href.toLowerCase().includes(`tag=${cleanTag}`),
      )
    : undefined;
  const displayTagLabel = matchedRelationship?.label
    || (cleanTag ? cleanTag.replace(/\b\w/g, (ch) => ch.toUpperCase()) : "");

  const heroTitle = cleanTag ? `Gifts for ${displayTagLabel}` : shopPage.title;
  const heroHighlight = cleanTag ? displayTagLabel : shopPage.highlight;
  const heroSubtitle = cleanTag
    ? `Handcrafted personalized keepsakes curated specially for ${displayTagLabel}.`
    : shopPage.subtitle;
  const heroImage = (cleanTag && matchedRelationship?.imageUrl) || shopPage.image;
  const heroBadge = cleanTag ? `For ${displayTagLabel}` : shopPage.imageBadge;

  const stats = [
    shopPage.stat1 ? { icon: "auto_awesome", label: shopPage.stat1 } : null,
    shopPage.stat2 ? { icon: "redeem", label: shopPage.stat2 } : null,
  ].filter((item): item is { icon: string; label: string } => item !== null);

  return (
    <>
      <ShopHero
        title={heroTitle}
        highlight={heroHighlight}
        subtitle={heroSubtitle}
        stats={stats}
        image={heroImage}
        imageBadge={heroBadge}
      />

      <ProductBrowser products={products} filters={shopFilters} showFilters={!cleanTag} />

      <SupportCta
        title={shopPage.supportTitle}
        subtitle={shopPage.supportSubtitle}
        ctaLabel={shopPage.supportCtaLabel}
      />
    </>
  );
}
