import type { Metadata } from "next";
import { catalog } from "@/config/catalog";
import { getSiteSettings } from "@/services/settings.service";
import { getAllCategoryRows } from "@/services/category.service";
import { listProductsAdmin } from "@/services/product-admin.service";
import { getMergedProducts } from "@/services/product.service";
import { getAllBuiltinCustomizations } from "@/services/personalization.service";
import type { HeroLinkOption } from "../settings/SettingsManager";
import { VisualStudioClient } from "./VisualStudioClient";

export const metadata: Metadata = { title: "Admin · Visual Store Editor" };

type StudioSearchParams = Promise<{ page?: string }>;

/**
 * `/admin/studio` — Website-style Visual Storefront Editor where the admin
 * can switch between HOME, SHOP, and ABOUT pages and click directly on
 * banners, hero photos, categories, and product cards to edit or add items.
 */
export default async function AdminStudioPage({
  searchParams,
}: {
  searchParams: StudioSearchParams;
}) {
  const sp = await searchParams;
  const initialPage =
    sp.page === "shop" ? "shop" : sp.page === "about" ? "about" : "home";

  const [settings, rawCategories, productsPage, mergedProducts, builtinRules] =
    await Promise.all([
      getSiteSettings(),
      getAllCategoryRows(),
      listProductsAdmin({ limit: 100 }),
      getMergedProducts(),
      getAllBuiltinCustomizations(),
    ]);

  const byId = new Map(rawCategories.map((c) => [c.id, c]));
  const categories = rawCategories
    .filter((c) => !c.parentId || !byId.has(c.parentId))
    .flatMap((root) => [root, ...rawCategories.filter((c) => c.parentId === root.id)]);

  const linkOptions: HeroLinkOption[] = [
    { label: "All Products (Shop)", href: "/shop", group: "Pages" },
    { label: "Our Story (About)", href: "/about", group: "Pages" },
    { label: "Special Offers", href: "/offers", group: "Pages" },
    ...categories.map((cat) => ({
      label: cat.parentId ? `↳ ${cat.name}` : cat.name,
      href: `/collections/${cat.slug}`,
      group: "Categories" as const,
    })),
    ...mergedProducts.map((p) => ({
      label: p.title,
      href: `/product/${p.slug}`,
      group: "Products" as const,
    })),
  ];

  return (
    <VisualStudioClient
      initialPage={initialPage}
      initialSettings={settings}
      initialCategories={categories}
      initialProducts={productsPage.items}
      builtinProducts={catalog}
      initialBuiltinRules={builtinRules}
      linkOptions={linkOptions}
    />
  );
}
