import { WaveDivider } from "@/components/ui/WaveDivider";
import { getAllCategories } from "@/services/category.service";
import { getMergedProducts, getTrendingProducts } from "@/services/product.service";
import { getSiteSettings } from "@/services/settings.service";
import {
  CategoryGrid,
  Hero,
  HowItWorks,
  Newsletter,
  Testimonials,
  TrendingProducts,
  VideoShowcase,
} from "@/features/home/sections";

/** The "view everything" tile that always points at the Shop page. */
const allGiftsTile = { name: "All Gifts", icon: "shopping_bag", href: "/shop" };

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const [dbCategories, trending, allProducts, siteSettings] = await Promise.all([
    getAllCategories(),
    getTrendingProducts(),
    getMergedProducts(),
    getSiteSettings(),
  ]);

  const categoryTiles = dbCategories.map((category) => ({
    name: category.title,
    icon: category.icon,
    href: `/collections/${category.slug}`,
  }));

  const showVideos =
    siteSettings.videoSection.enabled && siteSettings.videoSection.items.length > 0;

  return (
    <>
      <Hero settings={siteSettings.hero} />
      <WaveDivider />
      {/* Falls back to the demo tiles inside CategoryGrid when the DB list is empty. */}
      <CategoryGrid
        categories={categoryTiles.length > 0 ? [...categoryTiles, allGiftsTile] : undefined}
      />
      <WaveDivider flip />
      <TrendingProducts products={trending} />
      {showVideos ? (
        <>
          <WaveDivider />
          <VideoShowcase settings={siteSettings.videoSection} products={allProducts} />
        </>
      ) : null}
      {!siteSettings.videoSection.hideHowItWorks ? (
        <>
          <WaveDivider />
          <HowItWorks />
        </>
      ) : null}
      <WaveDivider flip />
      <Testimonials />
      <Newsletter />
    </>
  );
}
