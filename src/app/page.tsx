import { auth } from "@/auth";
import { MaintenanceScreen } from "@/components/layout/MaintenanceScreen";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { getAllCategories } from "@/services/category.service";
import { getMergedProducts, getTrendingProducts } from "@/services/product.service";
import { getSiteSettings } from "@/services/settings.service";
import {
  CategoryGrid,
  Hero,
  HowItWorks,
  Newsletter,
  RelationshipGrid,
  Testimonials,
  TrendingProducts,
  VideoShowcase,
} from "@/features/home/sections";

/** The "view everything" tile that always points at the Shop page. */
const allGiftsTile = { name: "All Gifts", icon: "shopping_bag", href: "/shop" };

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const [session, dbCategories, trending, allProducts, siteSettings] = await Promise.all([
    auth().catch(() => null),
    getAllCategories(),
    getTrendingProducts(),
    getMergedProducts(),
    getSiteSettings(),
  ]);

  const isAdmin = session?.user?.role === "ADMIN";
  if (siteSettings.maintenance?.enabled && !isAdmin) {
    return (
      <MaintenanceScreen
        maintenance={siteSettings.maintenance}
        storeName={siteSettings.branding?.storeName || "WrapUrs"}
      />
    );
  }

  const categoryTiles = dbCategories.map((category) => ({
    name: category.title,
    icon: category.icon,
    imageUrl: category.imageUrl ?? null,
    href: `/collections/${category.slug}`,
  }));

  const showVideos =
    siteSettings.videoSection.enabled && siteSettings.videoSection.items.length > 0;

  const sections = siteSettings.homeLayout?.sections ?? [];
  const enabledSet = new Set(sections.filter((s) => s.enabled).map((s) => s.key));
  const orderedKeys = sections.length > 0
    ? sections.map((s) => s.key)
    : (["hero", "categories", "trending", "videos", "howItWorks", "testimonials", "trustBadges"] as const);

  const renderSection = (key: string, idx: number) => {
    if (sections.length > 0 && !enabledSet.has(key as never)) return null;
    switch (key) {
      case "hero":
        return <Hero key={key} settings={siteSettings.hero} />;
      case "categories":
        return (
          <div key={key}>
            <WaveDivider />
            <CategoryGrid
              categories={categoryTiles.length > 0 ? [...categoryTiles, allGiftsTile] : undefined}
            />
            {siteSettings.relationshipSection?.enabled ? (
              <RelationshipGrid settings={siteSettings.relationshipSection} />
            ) : null}
          </div>
        );
      case "trending":
        return (
          <div key={key}>
            <WaveDivider flip={idx % 2 === 1} />
            <TrendingProducts
              products={trending}
              animation={siteSettings.homeLayout?.trendingAnimation}
            />
          </div>
        );
      case "videos":
        return showVideos ? (
          <div key={key}>
            <WaveDivider />
            <VideoShowcase settings={siteSettings.videoSection} products={allProducts} />
          </div>
        ) : null;
      case "howItWorks":
        return !siteSettings.videoSection.hideHowItWorks ? (
          <div key={key}>
            <WaveDivider />
            <HowItWorks />
          </div>
        ) : null;
      case "testimonials":
        return (
          <div key={key}>
            <WaveDivider flip />
            <Testimonials />
          </div>
        );
      case "trustBadges":
        return <Newsletter key={key} />;
      default:
        return null;
    }
  };

  return <>{orderedKeys.map((key, idx) => renderSection(key, idx))}</>;
}
