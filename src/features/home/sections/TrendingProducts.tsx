"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/common/ProductCard";
import { AnimatedText, Reveal, StaggerGroup, StaggerItem } from "@/components/motion";
import type { Product } from "@/config/catalog";
import { trendingSection } from "@/config/content";
import { Icon } from "@/components/ui/Icon";
import type { TrendingAnimationStyle } from "@/services/settings.service";

/**
 * TrendingProducts — the Home "Trending Now" section.
 * Supports 4 admin-selectable animation modes:
 * - "marquee": continuous infinite auto-scrolling stream (pauses on hover/touch)
 * - "carousel": auto-advancing step-by-step slider with arrows & dots
 * - "spotlight": center-focused slider where the active item scales up
 * - "grid": classic 2/4-column grid
 */
export function TrendingProducts({
  products,
  animation = "marquee",
}: {
  products: Product[];
  animation?: TrendingAnimationStyle;
}) {
  const visible = products.slice(0, Math.max(trendingSection.visibleCount, 8));
  const [paused, setPaused] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const count = visible.length;
  const next = useCallback(() => {
    if (count <= 1) return;
    setActiveIdx((i) => (i + 1) % count);
  }, [count]);

  const prev = useCallback(() => {
    if (count <= 1) return;
    setActiveIdx((i) => (i - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if ((animation !== "carousel" && animation !== "spotlight") || paused || count <= 1) return;
    const timer = window.setInterval(next, 3600);
    return () => window.clearInterval(timer);
  }, [animation, paused, count, next]);

  // Duplicate items for seamless marquee loop when enough products exist
  const marqueeItems = visible.length >= 2 ? [...visible, ...visible] : visible;

  return (
    <section className="overflow-hidden py-12 sm:py-16">
      <Container>
        <div className="mb-8 text-center sm:mb-12">
          <AnimatedText
            as="h2"
            text={trendingSection.title}
            highlight={trendingSection.highlight}
            className="font-display text-[32px] leading-tight text-plum sm:text-[38px] lg:text-[42px]"
          />
          <Reveal delay={0.15}>
            <p className="mt-1 font-body text-[15px] text-plum-muted sm:text-[16px]">
              {trendingSection.subtitle}
            </p>
          </Reveal>
        </div>

        {visible.length === 0 ? (
          <div className="mx-auto max-w-md rounded-[24px] border border-dashed border-line bg-white/80 px-6 py-10 text-center">
            <p className="font-display text-[22px] text-plum">Your featured keepsakes will appear here</p>
            <p className="mt-1.5 font-body text-[14px] text-plum-muted">
              New products added from the admin dashboard will show up here automatically.
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 font-mono text-[13px] font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-brand-dark"
            >
              Browse Shop
              <Icon name="arrow_forward" className="text-[17px]" />
            </Link>
          </div>
        ) : animation === "marquee" ? (
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
            className="relative -mx-4 overflow-hidden px-4 py-2 sm:mx-0 sm:px-0"
          >
            <motion.div
              className="flex w-max gap-4 sm:gap-6"
              animate={
                paused || visible.length < 2
                  ? undefined
                  : { x: ["0%", "-50%"] }
              }
              transition={{
                x: {
                  repeat: Infinity,
                  repeatType: "loop",
                  duration: Math.max(18, visible.length * 4.5),
                  ease: "linear",
                },
              }}
            >
              {marqueeItems.map((product, i) => (
                <div
                  key={`${product.id}-${i}`}
                  className="w-[46vw] max-w-[270px] shrink-0 sm:w-[240px] lg:w-[270px]"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </motion.div>
          </div>
        ) : animation === "carousel" || animation === "spotlight" ? (
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative"
          >
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {Array.from({ length: Math.min(4, count) }).map((_, offset) => {
                const idx = (activeIdx + offset) % count;
                const product = visible[idx];
                const isSpotlight = animation === "spotlight" && offset === 1;
                return (
                  <motion.div
                    key={`${product.id}-${idx}`}
                    initial={{ opacity: 0.5, scale: 0.96 }}
                    animate={{
                      opacity: animation === "spotlight" ? (isSpotlight ? 1 : 0.85) : 1,
                      scale: isSpotlight ? 1.03 : 1,
                    }}
                    transition={{ duration: 0.4 }}
                    className={isSpotlight ? "z-10" : ""}
                  >
                    <ProductCard product={product} />
                  </motion.div>
                );
              })}
            </div>

            {count > 1 ? (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous trending product"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-plum shadow-soft transition-colors hover:border-brand hover:text-brand"
                >
                  <Icon name="chevron_left" className="text-[20px]" />
                </button>
                <div className="flex items-center gap-1.5">
                  {visible.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Show product ${idx + 1}`}
                      onClick={() => setActiveIdx(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeIdx ? "w-5 bg-brand" : "w-2 bg-line hover:bg-brand/50"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next trending product"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-plum shadow-soft transition-colors hover:border-brand hover:text-brand"
                >
                  <Icon name="chevron_right" className="text-[20px]" />
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <StaggerGroup stagger={0.04} className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {visible.map((product) => (
              <StaggerItem key={product.id}>
                <ProductCard product={product} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}

        {visible.length > 0 ? (
          <Reveal delay={0.1} className="mt-10 flex flex-col items-center gap-3">
            <Link
              href={trendingSection.viewAll.href}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-6 py-3 font-mono text-[13.5px] font-semibold uppercase tracking-[0.1em] text-white shadow-soft transition-colors hover:bg-brand-dark"
            >
              {trendingSection.viewAll.label}
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>
          </Reveal>
        ) : null}
      </Container>
    </section>
  );
}
