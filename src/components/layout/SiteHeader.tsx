"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { mainNav } from "@/config/nav";
import { categories as defaultCategories } from "@/config/content";
import { site } from "@/config/site";
import type { NavCategoryItem } from "@/services/category.service";
import { selectCartCount, useCartStore } from "@/features/cart/useCartStore";
import { selectWishlistCount, useWishlistStore } from "@/features/wishlist/useWishlistStore";
import { useMounted } from "@/hooks/useMounted";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { animationConfig } from "@/config/motion";
import { AccountMenu } from "@/features/account";

const FALLBACK_NAV_CATEGORIES: NavCategoryItem[] = defaultCategories
  .filter((cat) => cat.href.startsWith("/collections/"))
  .map((cat) => ({
    id: cat.href,
    name: cat.name,
    slug: cat.href.replace("/collections/", ""),
    icon: cat.icon,
    children: [],
  }));

const MAX_BAR_CATEGORIES = 7;

export function SiteHeader({
  announcement,
  categories = [],
}: {
  announcement?: { enabled: boolean; text: string; link?: string };
  categories?: NavCategoryItem[];
} = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [expandedMobileCat, setExpandedMobileCat] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const mounted = useMounted();
  const cartCount = useCartStore(selectCartCount);
  const wishlistCount = useWishlistStore(selectWishlistCount);

  const navCategories = categories.length > 0 ? categories : FALLBACK_NAV_CATEGORIES;
  const primaryCategories = navCategories.slice(0, MAX_BAR_CATEGORIES);
  const moreCategories = navCategories.slice(MAX_BAR_CATEGORIES);
  const showCategoryBar = !pathname.startsWith("/admin") && navCategories.length > 0;

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const isCategoryActive = (cat: NavCategoryItem) =>
    pathname === `/collections/${cat.slug}` ||
    cat.children.some((sub) => pathname === `/collections/${sub.slug}`);

  useEffect(() => {
    setOpenDropdown(null);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-white shadow-soft">
      {announcement?.enabled && announcement?.text ? (
        <div className="bg-brand px-3 py-2 text-center font-body text-[11.5px] font-semibold text-white transition-colors sm:px-4 sm:text-[13px]">
          {announcement.link ? (
            <Link
              href={announcement.link}
              className="inline-flex items-center justify-center gap-1.5 hover:underline"
            >
              <span>{announcement.text}</span>
              <Icon name="arrow_forward" className="shrink-0 text-[15px]" />
            </Link>
          ) : (
            <span>{announcement.text}</span>
          )}
        </div>
      ) : null}

      <div className="mx-auto flex h-16 max-w-site items-center justify-between px-4 sm:h-20 sm:px-6">
        {/* Logo — white lockup inside a brand badge */}
        <Link href="/" className="group flex shrink-0 items-center" aria-label={`${site.name} home`}>
          <span className="flex items-center gap-2 rounded-full bg-brand py-1.5 pl-1.5 pr-3 shadow-soft transition-all duration-300 group-hover:bg-brand-dark group-hover:shadow-card sm:gap-2.5 sm:py-2 sm:pl-2 sm:pr-4">
            <Image
              src="/images/logo/mark-white.png"
              alt=""
              width={507}
              height={506}
              className="h-7 w-auto object-contain sm:h-8"
              priority
            />
            <Image
              src="/images/logo/wordmark-white.png"
              alt={site.name}
              width={897}
              height={247}
              className="h-4 w-auto object-contain sm:h-5"
              priority
            />
          </span>
        </Link>

        {/* Search (desktop) */}
        <form
          onSubmit={submitSearch}
          className="mx-6 hidden w-full max-w-md lg:block"
          role="search"
        >
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-4 flex items-center text-brand">
              <Icon name="search" className="text-[20px]" />
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search keepsakes, names, occasions…"
              aria-label="Search products"
              className="w-full rounded-[14px] border border-line bg-white py-2.5 pl-11 pr-4 font-body text-[15px] text-plum placeholder-plum-muted transition-all duration-200 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
        </form>

        <div className="flex items-center gap-3 lg:gap-7">
          {/* Primary nav (desktop) */}
          <nav className="hidden items-center gap-6 lg:flex">
            {mainNav.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative py-1 font-mono text-[12px] uppercase tracking-[0.14em] transition-colors duration-200",
                  isActive(link.href)
                    ? "text-brand after:absolute after:bottom-[-4px] after:left-0 after:h-px after:w-full after:bg-brand after:content-['']"
                    : "text-plum-muted hover:text-brand",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden h-6 w-px bg-line lg:block" />

          {/* Utility actions */}
          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              href="/wishlist"
              aria-label={`Wishlist${mounted && wishlistCount > 0 ? `, ${wishlistCount} items` : ""}`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-plum transition-colors duration-200 hover:bg-section hover:text-brand"
            >
              <Icon name="favorite" className="text-[22px]" />
              {mounted && wishlistCount > 0 ? (
                <motion.span
                  key={`wl-${wishlistCount}`}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 20 }}
                  className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold leading-none text-white"
                >
                  {wishlistCount}
                </motion.span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={() => useCartStore.getState().open()}
              aria-label={`Cart${mounted ? `, ${cartCount} items` : ""}`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-plum transition-colors duration-200 hover:bg-section hover:text-brand"
            >
              <Icon name="shopping_bag" className="text-[22px]" />
              {mounted && cartCount > 0 ? (
                <motion.span
                  key={`cart-${cartCount}`}
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 20 }}
                  className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold leading-none text-white"
                >
                  {cartCount}
                </motion.span>
              ) : null}
            </button>

            <AccountMenu />

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full text-plum transition-colors duration-200 hover:bg-section hover:text-brand lg:hidden"
            >
              <Icon name={menuOpen ? "close" : "menu"} className="text-[24px]" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop top category bar with sub-category dropdowns */}
      {showCategoryBar ? (
        <div
          ref={navRef}
          className="hidden border-t border-line/70 bg-white lg:block"
        >
          <nav
            aria-label="Shop categories"
            className="mx-auto flex max-w-site items-center justify-center gap-6 px-6"
          >
            {primaryCategories.map((cat) => {
              const hasSubs = cat.children.length > 0;
              const active = isCategoryActive(cat);
              const isOpen = openDropdown === cat.id;

              if (!hasSubs) {
                return (
                  <Link
                    key={cat.id}
                    href={`/collections/${cat.slug}`}
                    className={cn(
                      "whitespace-nowrap border-b-2 py-2.5 font-body text-[13.5px] transition-colors",
                      active
                        ? "border-brand-dark font-semibold text-brand-dark"
                        : "border-transparent font-medium text-plum hover:border-brand hover:text-brand",
                    )}
                  >
                    {cat.name}
                  </Link>
                );
              }

              return (
                <div
                  key={cat.id}
                  className="relative"
                  onMouseEnter={() => setOpenDropdown(cat.id)}
                  onMouseLeave={() => setOpenDropdown((cur) => (cur === cat.id ? null : cur))}
                >
                  <div
                    className={cn(
                      "flex items-center border-b-2 transition-colors",
                      active || isOpen
                        ? "border-brand-dark text-brand-dark"
                        : "border-transparent text-plum hover:border-brand hover:text-brand",
                    )}
                  >
                    <Link
                      href={`/collections/${cat.slug}`}
                      onClick={() => setOpenDropdown(null)}
                      className={cn(
                        "whitespace-nowrap py-2.5 font-body text-[13.5px] transition-colors",
                        active || isOpen ? "font-semibold" : "font-medium",
                      )}
                    >
                      {cat.name}
                    </Link>
                    <button
                      type="button"
                      aria-label={`Toggle ${cat.name} sub-categories`}
                      aria-expanded={isOpen}
                      onClick={() => setOpenDropdown((cur) => (cur === cat.id ? null : cat.id))}
                      className="ml-0.5 flex items-center py-2.5 text-current"
                    >
                      <Icon
                        name="expand_more"
                        className={cn(
                          "text-[17px] transition-transform duration-200",
                          isOpen && "rotate-180",
                        )}
                      />
                    </button>
                  </div>

                  {isOpen ? (
                    <div className="absolute left-0 top-full z-50 w-[250px] border-x border-b-2 border-t border-line border-b-brand-dark bg-white py-2.5 shadow-cardHover">
                      <div className="flex flex-col">
                        {cat.children.map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/collections/${sub.slug}`}
                            onClick={() => setOpenDropdown(null)}
                            className={cn(
                              "block px-5 py-2 font-body text-[13.5px] leading-snug transition-colors",
                              pathname === `/collections/${sub.slug}`
                                ? "bg-surface font-semibold text-brand-dark"
                                : "font-normal text-plum-muted hover:bg-surface hover:text-plum",
                            )}
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                      <Link
                        href={`/collections/${cat.slug}`}
                        onClick={() => setOpenDropdown(null)}
                        className="mt-1.5 flex items-center justify-between border-t border-line/70 px-5 pt-2.5 pb-1 font-body text-[12.5px] font-semibold text-brand transition-colors hover:text-brand-dark"
                      >
                        <span>All {cat.name}</span>
                        <Icon name="arrow_forward" className="text-[14px]" />
                      </Link>
                    </div>
                  ) : null}
                </div>
              );
            })}

            {moreCategories.length > 0 ? (
              <div
                className="relative"
                onMouseEnter={() => setOpenDropdown("__more__")}
                onMouseLeave={() => setOpenDropdown((cur) => (cur === "__more__" ? null : cur))}
              >
                <button
                  type="button"
                  aria-expanded={openDropdown === "__more__"}
                  onClick={() =>
                    setOpenDropdown((cur) => (cur === "__more__" ? null : "__more__"))
                  }
                  className={cn(
                    "flex items-center gap-0.5 whitespace-nowrap border-b-2 py-2.5 font-body text-[13.5px] transition-colors",
                    openDropdown === "__more__"
                      ? "border-brand-dark font-semibold text-brand-dark"
                      : "border-transparent font-medium text-plum hover:border-brand hover:text-brand",
                  )}
                >
                  <span>More Categories</span>
                  <Icon
                    name="expand_more"
                    className={cn(
                      "text-[17px] transition-transform duration-200",
                      openDropdown === "__more__" && "rotate-180",
                    )}
                  />
                </button>

                {openDropdown === "__more__" ? (
                  <div
                    className={cn(
                      "absolute right-0 top-full z-50 border-x border-b-2 border-t border-line border-b-brand-dark bg-white py-3 shadow-cardHover",
                      moreCategories.length > 5 ? "w-[440px] px-4" : "w-[260px] px-2",
                    )}
                  >
                    <div
                      className={cn(
                        "grid gap-1",
                        moreCategories.length > 5 ? "grid-cols-2" : "grid-cols-1",
                      )}
                    >
                      {moreCategories.map((cat) => (
                        <div key={cat.id} className="flex flex-col">
                          <Link
                            href={`/collections/${cat.slug}`}
                            onClick={() => setOpenDropdown(null)}
                            className={cn(
                              "px-3 py-1.5 font-body text-[13.5px] leading-snug transition-colors",
                              pathname === `/collections/${cat.slug}`
                                ? "bg-surface font-semibold text-brand-dark"
                                : "font-medium text-plum hover:bg-surface hover:text-brand-dark",
                            )}
                          >
                            {cat.name}
                          </Link>
                          {cat.children.length > 0 ? (
                            <div className="mb-1 ml-3 flex flex-col border-l border-line pl-2">
                              {cat.children.map((sub) => (
                                <Link
                                  key={sub.id}
                                  href={`/collections/${sub.slug}`}
                                  onClick={() => setOpenDropdown(null)}
                                  className="px-2 py-1 font-body text-[12.5px] leading-snug text-plum-muted transition-colors hover:bg-surface hover:text-plum"
                                >
                                  {sub.name}
                                </Link>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 border-t border-line/70 pt-2">
                      <Link
                        href="/shop"
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-center justify-between px-3 py-1.5 font-body text-[12.5px] font-semibold text-brand hover:text-brand-dark"
                      >
                        <span>View All Products</span>
                        <Icon name="arrow_forward" className="text-[14px]" />
                      </Link>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </nav>
        </div>
      ) : null}

      {/* Mobile drawer */}
      <AnimatePresence>
        {menuOpen ? (
          <motion.nav
            key="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: animationConfig.duration.fast, ease: animationConfig.ease.out }}
            className="max-h-[calc(100vh-5rem)] overflow-y-auto border-t border-line bg-white lg:hidden"
          >
            <div className="mx-auto max-w-site space-y-1 px-4 py-4 sm:px-6">
              <form onSubmit={submitSearch} role="search" className="mb-3 lg:hidden">
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-4 flex items-center text-brand">
                    <Icon name="search" className="text-[20px]" />
                  </span>
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search keepsakes…"
                    aria-label="Search products"
                    className="w-full rounded-[14px] border border-line bg-white py-2.5 pl-11 pr-4 font-body text-[15px] text-plum placeholder-plum-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              </form>

              {mainNav.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "block rounded-[14px] px-4 py-3 font-mono text-[12px] uppercase tracking-[0.14em] transition-colors",
                    isActive(link.href)
                      ? "bg-section text-brand"
                      : "text-plum-muted hover:bg-section hover:text-brand",
                  )}
                >
                  {link.label}
                </Link>
              ))}

              {navCategories.length > 0 ? (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="px-4 pb-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-plum-muted">
                    Shop by Category
                  </p>
                  <div className="space-y-1">
                    {navCategories.map((cat) => {
                      const hasSubs = cat.children.length > 0;
                      const expanded = expandedMobileCat === cat.id;
                      return (
                        <div key={cat.id}>
                          <div className="flex items-center justify-between rounded-[14px] px-4 py-2.5 hover:bg-section">
                            <Link
                              href={`/collections/${cat.slug}`}
                              onClick={() => setMenuOpen(false)}
                              className={cn(
                                "flex-1 font-body text-[14px] font-semibold",
                                isCategoryActive(cat) ? "text-brand" : "text-plum",
                              )}
                            >
                              {cat.name}
                            </Link>
                            {hasSubs ? (
                              <button
                                type="button"
                                aria-label={`Expand ${cat.name}`}
                                aria-expanded={expanded}
                                onClick={() =>
                                  setExpandedMobileCat((cur) => (cur === cat.id ? null : cat.id))
                                }
                                className="flex h-7 w-7 items-center justify-center rounded-full text-plum-muted hover:text-brand"
                              >
                                <Icon
                                  name="expand_more"
                                  className={cn(
                                    "text-[20px] transition-transform duration-200",
                                    expanded && "rotate-180",
                                  )}
                                />
                              </button>
                            ) : null}
                          </div>

                          {hasSubs && expanded ? (
                            <div className="ml-6 space-y-0.5 border-l border-line pl-3 pb-1">
                              {cat.children.map((sub) => (
                                <Link
                                  key={sub.id}
                                  href={`/collections/${sub.slug}`}
                                  onClick={() => setMenuOpen(false)}
                                  className={cn(
                                    "block rounded-[10px] px-3 py-2 font-body text-[13px]",
                                    pathname === `/collections/${sub.slug}`
                                      ? "bg-section font-semibold text-brand"
                                      : "text-plum-muted hover:text-brand",
                                  )}
                                >
                                  {sub.name}
                                </Link>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
