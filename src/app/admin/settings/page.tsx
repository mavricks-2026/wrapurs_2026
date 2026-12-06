import type { Metadata } from "next";
import { getSiteSettings } from "@/services/settings.service";
import { getAllCategoryRows } from "@/services/category.service";
import { getMergedProducts } from "@/services/product.service";
import { SettingsManager, type HeroLinkOption } from "./SettingsManager";
import { StorefrontControlsManager } from "./StorefrontControlsManager";

export const metadata: Metadata = { title: "Admin · Main Screen & Theme" };

export default async function AdminSettingsPage() {
  const [settings, categories, products] = await Promise.all([
    getSiteSettings(),
    getAllCategoryRows(),
    getMergedProducts(),
  ]);

  const linkOptions: HeroLinkOption[] = [
    { label: "All Products (Shop)", href: "/shop", group: "Pages" },
    { label: "Special Offers", href: "/offers", group: "Pages" },
    ...categories.map((cat) => ({
      label: cat.parentName ? `${cat.parentName} › ${cat.name}` : cat.name,
      href: `/collections/${cat.slug}`,
      group: "Categories" as const,
    })),
    ...products.map((product) => ({
      label: product.title,
      href: `/product/${product.slug}`,
      group: "Products" as const,
    })),
  ];

  return (
    <div>
      <h1 className="font-display text-[32px] text-plum">Main Screen & Theme Customizer</h1>
      <p className="mt-1 text-[15px] text-plum-muted">
        Configure the storefront hero headline, brand color palette, announcement banner, and contact channels.
      </p>

      <div className="mt-8">
        <SettingsManager initialSettings={settings} linkOptions={linkOptions} />
        <StorefrontControlsManager initialSettings={settings} />
      </div>
    </div>
  );
}
