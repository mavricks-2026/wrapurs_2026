"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ placedOrderCount = 0 }: { placedOrderCount?: number }) {
  const pathname = usePathname();

  const items = [
    { href: "/admin/studio", label: "Visual Store Editor", badge: null, accent: true },
    { href: "/admin", label: "Dashboard", exact: true, badge: null },
    {
      href: "/admin/orders",
      label: "Orders",
      badge: placedOrderCount > 0 ? placedOrderCount : null,
    },
    { href: "/admin/products", label: "Products", badge: null },
    { href: "/admin/categories", label: "Categories", badge: null },
    { href: "/admin/coupons", label: "Coupons", badge: null },
    { href: "/admin/customers", label: "Customers", badge: null },
    { href: "/admin/payments", label: "Payments", badge: null },
    { href: "/admin/reports", label: "Reports", badge: null },
    { href: "/admin/activity", label: "Activity", badge: null },
    { href: "/admin/settings", label: "Settings", badge: null },
  ];

  return (
    <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[13px] font-semibold [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 sm:text-[13.5px] [&::-webkit-scrollbar]:hidden">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors ${
              active
                ? "bg-brand text-white shadow-soft"
                : item.accent
                  ? "border border-brand/30 bg-section text-brand-dark hover:border-brand hover:bg-brand/10"
                  : "text-plum-muted hover:bg-section hover:text-brand"
            }`}
          >
            {item.accent ? <span aria-hidden="true">✨</span> : null}
            <span>{item.label}</span>
            {item.badge !== null ? (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none ${
                  active ? "bg-white text-brand" : "bg-brand text-white"
                }`}
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
