import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getMergedProducts } from "@/services/product.service";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getMergedProducts();
  return [...["/", "/shop", "/about", "/contact", "/faq", "/shipping-returns", "/privacy", "/terms"],
    ...products.map(product => `/product/${encodeURIComponent(product.slug)}`)]
    .map(path => ({ url: new URL(path, site.url).href }));
}
