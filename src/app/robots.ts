import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/account/", "/api/", "/checkout", "/cart", "/order/", "/wishlist", "/login", "/register", "/uploads/"] },
    sitemap: new URL("/sitemap.xml", site.url).href,
  };
}
