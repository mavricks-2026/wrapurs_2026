"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * StoreAdminBar — tiny floating shortcut shown ONLY when an ADMIN is logged in
 * and browsing the live customer storefront (hidden inside /admin itself).
 */
export function StoreAdminBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  const pageParam = pathname.startsWith("/shop")
    ? "?page=shop"
    : pathname.startsWith("/about")
      ? "?page=about"
      : "";

  return (
    <div className="fixed bottom-4 left-4 z-40 print:hidden">
      <Link
        href={`/admin/studio${pageParam}`}
        className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-plum px-4 py-2 text-[12.5px] font-bold text-white shadow-card transition-transform hover:-translate-y-0.5 hover:bg-brand"
      >
        <span>✨ Edit Website (Studio)</span>
      </Link>
    </div>
  );
}
