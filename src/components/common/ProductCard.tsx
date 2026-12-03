"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import type { Product } from "@/config/content";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useWishlistStore } from "@/features/wishlist/useWishlistStore";
import { useMounted } from "@/hooks/useMounted";
import { cn, formatPrice } from "@/lib/utils";

/**
 * ProductCard — the arch-topped card used across the storefront.
 * Hover lift + image zoom + wishlist heart pop are all handled here.
 */
export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const mounted = useMounted();
  const inWishlist = useWishlistStore((s) => s.items.some((i) => i.id === product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const liked = mounted && inWishlist;
  const hoverImage =
    product.gallery?.find((url) => url && url !== product.image) ?? null;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-[20px] border border-line bg-white p-3 shadow-soft transition-all duration-300 hover:-translate-y-[3px] hover:shadow-cardHover sm:rounded-[24px] sm:p-4",
        className,
      )}
    >
      <div className="relative mb-2.5 h-[155px] overflow-hidden rounded-b-[14px] rounded-t-[110px] border border-line bg-surface sm:mb-3 sm:h-[220px] sm:rounded-b-[16px] sm:rounded-t-[140px]">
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

      <div className="mb-1.5 sm:mb-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10.5px] font-bold text-white sm:px-2.5 sm:text-[11px]">
          <Icon name="auto_fix_high" className="text-[12px] sm:text-[13px]" />
          Customizable
        </span>
      </div>

      <h3 className="mb-1 line-clamp-1 font-body text-[14.5px] font-bold text-plum sm:text-[17px]">
        {product.title}
      </h3>

      <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:mb-4">
        <span className="font-body text-[18px] font-bold leading-none text-brand-dark sm:text-[24px]">
          {formatPrice(product.price)}
        </span>
        {product.compareAt > product.price ? (
          <span className="font-body text-[12px] leading-none text-plum-muted line-through sm:text-[14px]">
            {formatPrice(product.compareAt)}
          </span>
        ) : null}
      </div>

      <ButtonLink
        href={`/product/${product.slug}`}
        size="sm"
        className="mt-auto w-full px-3 py-2 text-[11px] sm:px-5 sm:py-2.5 sm:text-[14px]"
      >
        Personalize Now
      </ButtonLink>
    </article>
  );
}
