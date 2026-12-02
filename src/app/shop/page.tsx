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

export default async function ShopPage() {
  const [products, settings] = await Promise.all([
    getMergedProducts(),
    getSiteSettings(),
  ]);
  const { shopPage } = settings;

  const stats = [
    shopPage.stat1 ? { icon: "auto_awesome", label: shopPage.stat1 } : null,
    shopPage.stat2 ? { icon: "redeem", label: shopPage.stat2 } : null,
  ].filter((item): item is { icon: string; label: string } => item !== null);

  return (
    <>
      <ShopHero
        title={shopPage.title}
        highlight={shopPage.highlight}
        subtitle={shopPage.subtitle}
        stats={stats}
        image={shopPage.image}
        imageBadge={shopPage.imageBadge}
      />

      <ProductBrowser products={products} filters={shopFilters} />

      <SupportCta
        title={shopPage.supportTitle}
        subtitle={shopPage.supportSubtitle}
        ctaLabel={shopPage.supportCtaLabel}
      />
    </>
  );
}
