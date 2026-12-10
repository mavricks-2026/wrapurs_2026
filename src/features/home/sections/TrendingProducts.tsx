"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  const [isDragging, setIsDragging] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const scrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const touchStartXRef = useRef<number | null>(null);
  const resumeTimerRef = useRef<number | null>(null);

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

  // 3x duplication allows infinite bidirectional scrolling (left-to-right & right-to-left)
  const marqueeItems = visible.length >= 2 ? [...visible, ...visible, ...visible] : visible;

  // Initialize scroll position to the middle copy so user can immediately swipe either direction
  useEffect(() => {
    if (animation !== "marquee" || visible.length < 2) return;
    const el = scrollRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      const third = el.scrollWidth / 3;
      if (third > 0 && el.scrollLeft < 10) {
        el.scrollLeft = third;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [animation, visible.length]);

  // Continuous automatic horizontal movement (pauses while hovering, dragging, or swiping)
  useEffect(() => {
    if (animation !== "marquee" || paused || isDragging || visible.length < 2) return;
    const el = scrollRef.current;
    if (!el) return;

    let rafId = 0;
    let lastTime = performance.now();
    let carry = 0;

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 64);
      lastTime = now;
      carry += (dt / 1000) * 42;
      if (carry >= 1) {
        const step = Math.floor(carry);
        carry -= step;
        el.scrollLeft += step;
        const third = el.scrollWidth / 3;
        if (third > 0 && el.scrollLeft >= third * 2) {
          el.scrollLeft -= third;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [animation, paused, isDragging, visible.length]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const scheduleResume = useCallback((delayMs = 1200) => {
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => setPaused(false), delayMs);
  }, []);

  const handleMarqueeScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || visible.length < 2) return;
    const third = el.scrollWidth / 3;
    if (third <= 0) return;
    if (el.scrollLeft <= 2) {
      el.scrollLeft += third;
    } else if (el.scrollLeft >= third * 2 - 2) {
      el.scrollLeft -= third;
    }
  }, [visible.length]);

  const scrollByCards = useCallback(
    (direction: -1 | 1) => {
      const el = scrollRef.current;
      if (!el) return;
      setPaused(true);
      const step = Math.min(300, Math.max(220, el.clientWidth * 0.55));
      el.scrollBy({ left: direction * step, behavior: "smooth" });
      scheduleResume(1400);
    },
    [scheduleResume]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) drag.moved = true;
    const el = scrollRef.current;
    if (el) el.scrollLeft = drag.startScrollLeft - dx;
  };

  const endPointerDrag = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    // Clear moved flag after click event phase completes
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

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
            onMouseEnter={() => {
              if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
              setPaused(true);
            }}
            onMouseLeave={() => {
              endPointerDrag();
              setPaused(false);
            }}
            className="group/trending relative -mx-4 sm:mx-0"
          >
            {visible.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => scrollByCards(-1)}
                  aria-label="Move products left"
                  className="absolute left-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/95 text-plum shadow-soft backdrop-blur-sm transition-all hover:border-brand hover:text-brand sm:left-3"
                >
                  <Icon name="chevron_left" className="text-[22px]" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByCards(1)}
                  aria-label="Move products right"
                  className="absolute right-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/95 text-plum shadow-soft backdrop-blur-sm transition-all hover:border-brand hover:text-brand sm:right-3"
                >
                  <Icon name="chevron_right" className="text-[22px]" />
                </button>
              </>
            ) : null}

            <div
              ref={scrollRef}
              onScroll={handleMarqueeScroll}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endPointerDrag}
              onPointerCancel={endPointerDrag}
              onClickCapture={(e) => {
                if (dragStateRef.current.moved) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              onTouchStart={() => {
                if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
                setPaused(true);
              }}
              onTouchEnd={() => scheduleResume(1200)}
              className="flex touch-pan-x select-none gap-4 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:gap-6 sm:px-0 [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing"
            >
              {marqueeItems.map((product, i) => (
                <div
                  key={`${product.id}-${i}`}
                  className="w-[46vw] max-w-[270px] shrink-0 sm:w-[240px] lg:w-[270px]"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        ) : animation === "carousel" || animation === "spotlight" ? (
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={(e) => {
              setPaused(true);
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const startX = touchStartXRef.current;
              const endX = e.changedTouches[0]?.clientX ?? null;
              touchStartXRef.current = null;
              if (startX !== null && endX !== null) {
                const dx = endX - startX;
                if (dx < -40) next();
                else if (dx > 40) prev();
              }
              scheduleResume(1200);
            }}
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
