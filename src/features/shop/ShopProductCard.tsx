"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { requiresPersonalization } from "@/config/personalization";
import { useState } from "react";
import { motion } from "framer-motion";
import type { Product } from "@/config/catalog";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useCartStore } from "@/features/cart/useCartStore";
import { useWishlistStore } from "@/features/wishlist/useWishlistStore";
import { useMounted } from "@/hooks/useMounted";
import { cn, discountPercent, formatPrice } from "@/lib/utils";

/**
 * ShopProductCard — the square-tile card used on the Shop, Collections and
 * Search pages. Includes badge, wishlist heart-pop, rating, price row with
 * discount and an Add-to-Cart button that writes to the cart store.
 */
export function ShopProductCard({
  product,
  className,
  ctaLabel = "Add to Cart",
}: {
  product: Product;
  className?: string;
  /** Override the add-to-cart button label (e.g. "Personalize Now" on the PDP) */
  ctaLabel?: string;
}) {
  const router = useRouter();
  const requiresInput = requiresPersonalization(product.customization);
  const [added, setAdded] = useState(false);
  const add = useCartStore((s) => s.add);
  const mounted = useMounted();
  const inWishlist = useWishlistStore((s) => s.items.some((i) => i.id === product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  // The persisted wishlist resolves after mount — gate to avoid hydration mismatch.
  const liked = mounted && inWishlist;
  const discount = discountPercent(product.price, product.compareAt);
  const hoverImage =
    product.gallery?.find((url) => url && url !== product.image) ?? null;

  function handleAdd() {
    if (requiresInput) { router.push(`/product/${product.slug}`); return; }
    add({
      id: product.id,
      productId: product.id,
      slug: product.slug,
      title: product.title,
      price: product.price,
      compareAt: product.compareAt,
      image: product.image,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-[18px] border border-line bg-white p-2.5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover sm:rounded-[20px] sm:p-3.5",
        className,
      )}
    >
      <div className="relative mb-2.5 aspect-square overflow-hidden rounded-[14px] border border-line bg-surface sm:mb-3 sm:rounded-[18px]">
        <Link
          href={`/product/${product.slug}`}
          aria-label={product.title}
          className="absolute inset-0"
        >
          <Image
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={cn(
              "object-cover transition-all duration-500 ease-out group-hover:scale-105",
              hoverImage ? "group-hover:opacity-0" : "",
            )}
          />
          {hoverImage ? (
            <Image
              src={hoverImage}
              alt=""
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover opacity-0 transition-all duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
            />
          ) : null}
        </Link>

        {product.badge ? (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-soft sm:left-2.5 sm:top-2.5 sm:px-2.5 sm:text-[11px]">
            {product.badge}
          </span>
        ) : null}

        <motion.button
          type="button"
          whileTap={{ scale: 0.8 }}
          onClick={() => toggleWishlist(product)}
          aria-pressed={liked}
          aria-label={
            liked ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`
          }
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-brand shadow-soft transition-colors hover:bg-white sm:right-2.5 sm:top-2.5 sm:h-8 sm:w-8"
        >
          <motion.span
            className="inline-flex"
            animate={liked ? { scale: [1, 1.4, 1] } : { scale: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Icon name="favorite" filled={liked} className="text-[16px] sm:text-[18px]" />
          </motion.span>
        </motion.button>
      </div>

      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1 rounded-full bg-section px-2 py-0.5 font-body text-[10.5px] font-semibold text-brand-dark sm:text-[11px]">
          <Icon name="auto_fix_high" className="text-[12px] sm:text-[13px]" />
          Customizable
        </span>
        {product.rating ? (
          <span className="inline-flex items-center gap-1 font-body text-[11.5px] font-semibold text-plum-muted sm:text-[12px]">
            <Icon name="star" filled className="text-star text-[13px] sm:text-[14px]" />
            {product.rating.toFixed(1)}
            {product.reviewCount ? (
              <span className="font-normal text-plum-muted/70">({product.reviewCount})</span>
            ) : null}
          </span>
        ) : null}
      </div>

      <h3 className="mb-0.5 line-clamp-1 font-body text-[14px] font-bold text-plum sm:text-[16px]">
        <Link href={`/product/${product.slug}`} className="transition-colors hover:text-brand">
          {product.title}
        </Link>
      </h3>
      <p className="mb-2 line-clamp-1 font-body text-[12px] text-plum-muted sm:text-[13px]">
        {product.description}
      </p>

      <div className="mb-2.5 mt-auto flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:mb-3 sm:gap-x-2">
        <span className="font-body text-[17px] font-bold leading-none text-brand-dark sm:text-[22px]">
          {formatPrice(product.price)}
        </span>
        {product.compareAt > product.price ? (
          <span className="font-body text-[11.5px] leading-none text-plum-muted line-through sm:text-[13px]">
            {formatPrice(product.compareAt)}
          </span>
        ) : null}
        {discount > 0 ? (
          <span className="ml-auto font-body text-[10.5px] font-bold text-brand sm:text-[12px]">
            {discount}% OFF
          </span>
        ) : null}
      </div>

      <Button
        size="sm"
        onClick={handleAdd}
        aria-label={requiresInput ? `Personalize ${product.title}` : `Add ${product.title} to cart`}
        className="w-full px-3 py-2 text-[10.5px] tracking-[0.1em] sm:px-5 sm:py-2.5 sm:text-[11px]"
      >
        <Icon name={added ? "check" : "shopping_bag"} className="text-[15px] sm:text-[16px]" />
        {added ? "Added to Cart" : requiresInput ? "Personalize" : ctaLabel}
      </Button>
    </article>
  );
}
