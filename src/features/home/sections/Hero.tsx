"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AnimatedText, Reveal } from "@/components/motion";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { hero as defaultHero } from "@/config/content";
import type { HeroSlide, SiteSettings } from "@/services/settings.service";

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? "100%" : "-100%",
    opacity: 0.4,
  }),
  center: {
    x: "0%",
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? "-100%" : "100%",
    opacity: 0.4,
  }),
};

function slideCtaLabel(href: string): string {
  if (href.startsWith("/product/")) return "View Product";
  if (href.startsWith("/collections/")) return "Explore Category";
  return "Shop Collection";
}

export function Hero({ settings }: { settings?: Partial<SiteSettings["hero"]> } = {}) {
  const router = useRouter();
  const fallbackHref = settings?.primaryCtaHref || defaultHero.primaryCta.href || "/shop";

  const heroSlides: HeroSlide[] = (() => {
    const fromSlides = (settings?.slides ?? [])
      .map((s) => ({
        imageUrl: typeof s?.imageUrl === "string" ? s.imageUrl.trim() : "",
        href: typeof s?.href === "string" && s.href.trim() ? s.href.trim() : fallbackHref,
      }))
      .filter((s) => Boolean(s.imageUrl));

    if (fromSlides.length > 0) return fromSlides;

    const fromImages = (settings?.images ?? [])
      .map((u) => (typeof u === "string" ? u.trim() : ""))
      .filter(Boolean)
      .map((imageUrl) => ({ imageUrl, href: fallbackHref }));

    if (fromImages.length > 0) return fromImages;

    return [{ imageUrl: settings?.imageUrl || defaultHero.image, href: fallbackHref }];
  })();

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const draggedRef = useRef(false);

  const count = heroSlides.length;
  const hasMultiple = count > 1;
  const safeIndex = ((index % count) + count) % count;

  const goTo = useCallback(
    (nextIdx: number, dir: number) => {
      setDirection(dir);
      setIndex(((nextIdx % count) + count) % count);
    },
    [count],
  );

  const next = useCallback(() => {
    goTo(safeIndex + 1, 1);
  }, [goTo, safeIndex]);

  const prev = useCallback(() => {
    goTo(safeIndex - 1, -1);
  }, [goTo, safeIndex]);

  useEffect(() => {
    if (!hasMultiple || paused) return;
    const timer = window.setInterval(next, 4500);
    return () => window.clearInterval(timer);
  }, [hasMultiple, paused, next]);

  const content = {
    title: settings?.title || defaultHero.title,
    highlight: settings?.highlight || defaultHero.highlight,
    subtitle: settings?.subtitle || defaultHero.subtitle,
    primaryCta: {
      label: settings?.primaryCtaLabel || defaultHero.primaryCta.label,
      href: settings?.primaryCtaHref || defaultHero.primaryCta.href,
    },
    secondaryCta: {
      label: settings?.secondaryCtaLabel || defaultHero.secondaryCta.label,
      href: settings?.secondaryCtaHref || defaultHero.secondaryCta.href,
    },
  };

  const currentSlide = heroSlides[safeIndex] ?? {
    imageUrl: defaultHero.image,
    href: fallbackHref,
  };
  const currentSrc = currentSlide.imageUrl;
  const currentHref = currentSlide.href || fallbackHref;

  function openSlideTarget() {
    if (draggedRef.current) return;
    if (/^https?:\/\//i.test(currentHref)) {
      window.open(currentHref, "_blank", "noopener,noreferrer");
    } else {
      router.push(currentHref);
    }
  }

  return (
    <section className="relative overflow-hidden bg-surface pb-10 pt-8 sm:pb-12 sm:pt-14">
      {/* soft decorative blobs */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-brand/5 blur-3xl"
      />

      <Container>
        <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-12">
          {/* Copy */}
          <div className="lg:col-span-6 lg:pr-4">
            <AnimatedText
              as="h1"
              text={content.title}
              highlight={content.highlight}
              delay={0.1}
              className="font-display text-[36px] leading-[1.12] tracking-tight text-plum sm:text-[52px] lg:text-[56px]"
            />

            <Reveal delay={0.25}>
              <p className="mt-4 max-w-lg font-body text-[16px] leading-[1.7] text-plum-muted sm:mt-5 sm:text-[18px]">
                {content.subtitle}
              </p>
            </Reveal>

            <Reveal delay={0.35} className="mt-7 flex flex-wrap items-center gap-3 sm:mt-9 sm:gap-4">
              <ButtonLink href={content.primaryCta.href} size="lg" className="w-full sm:w-auto">
                {content.primaryCta.label}
                <Icon name="arrow_forward" className="text-[20px]" />
              </ButtonLink>
              <ButtonLink
                href={content.secondaryCta.href}
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
              >
                {content.secondaryCta.label}
              </ButtonLink>
            </Reveal>
          </div>

          {/* Image (arch clickable + swipeable carousel) */}
          <div className="flex justify-center lg:col-span-6 lg:justify-end">
            <Reveal
              from="right"
              delay={0.2}
              className="relative w-full max-w-[360px] sm:max-w-[490px]"
            >
              <div
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                onTouchStart={() => setPaused(true)}
                onTouchEnd={() => setPaused(false)}
                className="group rounded-b-[24px] rounded-t-[150px] border border-line bg-white p-2.5 shadow-card sm:rounded-t-[180px] sm:p-3"
              >
                <div
                  role="link"
                  tabIndex={0}
                  aria-label={`${slideCtaLabel(currentHref)}: slide ${safeIndex + 1}`}
                  onClick={openSlideTarget}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openSlideTarget();
                    }
                  }}
                  className={`relative h-[320px] cursor-pointer overflow-hidden rounded-b-[18px] rounded-t-[140px] bg-section sm:h-[520px] sm:rounded-t-[170px] ${
                    hasMultiple ? "touch-pan-y" : ""
                  }`}
                >
                  <AnimatePresence initial={false} custom={direction} mode="popLayout">
                    <motion.div
                      key={`${safeIndex}-${currentSrc}`}
                      custom={direction}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                      drag={hasMultiple ? "x" : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.22}
                      onDragStart={() => {
                        draggedRef.current = true;
                      }}
                      onDragEnd={(_, info) => {
                        if (hasMultiple) {
                          if (info.offset.x < -40 || info.velocity.x < -300) {
                            next();
                          } else if (info.offset.x > 40 || info.velocity.x > 300) {
                            prev();
                          }
                        }
                        window.setTimeout(() => {
                          draggedRef.current = false;
                        }, 120);
                      }}
                      className="absolute inset-0"
                    >
                      <motion.div
                        initial={{ scale: 1 }}
                        animate={{ scale: paused ? 1.02 : 1.06 }}
                        transition={{ duration: 4.5, ease: "linear" }}
                        className="relative h-full w-full"
                      >
                        <Image
                          src={currentSrc}
                          alt={`Handcrafted personalized gift keepsake ${safeIndex + 1}`}
                          fill
                          priority={safeIndex === 0}
                          unoptimized={/^https?:\/\//i.test(currentSrc)}
                          sizes="(max-width: 1024px) 100vw, 490px"
                          draggable={false}
                          className="pointer-events-none select-none object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </motion.div>
                    </motion.div>
                  </AnimatePresence>

                  {hasMultiple && !paused ? (
                    <motion.div
                      key={`hero-progress-${safeIndex}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 4.5, ease: "linear" }}
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 origin-left bg-brand/85"
                    />
                  ) : null}

                  {/* Subtle click-to-product pill */}
                  <span
                    className={`pointer-events-none absolute left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white/90 px-3.5 py-1.5 font-body text-[11.5px] font-bold text-brand-dark shadow-soft backdrop-blur-sm transition-all duration-300 sm:opacity-0 sm:group-hover:opacity-100 ${
                      hasMultiple ? "bottom-12" : "bottom-4"
                    }`}
                  >
                    <span>{slideCtaLabel(currentHref)}</span>
                    <Icon name="arrow_forward" className="text-[14px]" />
                  </span>

                  {hasMultiple ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          prev();
                        }}
                        aria-label="Previous hero photo"
                        className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-plum shadow-soft backdrop-blur-sm transition-all hover:bg-brand hover:text-white sm:h-10 sm:w-10"
                      >
                        <Icon name="chevron_left" className="text-[22px]" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          next();
                        }}
                        aria-label="Next hero photo"
                        className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-plum shadow-soft backdrop-blur-sm transition-all hover:bg-brand hover:text-white sm:h-10 sm:w-10"
                      >
                        <Icon name="chevron_right" className="text-[22px]" />
                      </button>

                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 shadow-soft backdrop-blur-sm"
                      >
                        {heroSlides.map((_, i) => {
                          const active = i === safeIndex;
                          return (
                            <button
                              key={i}
                              type="button"
                              aria-label={`Show hero photo ${i + 1}`}
                              aria-current={active ? "true" : undefined}
                              onClick={(e) => {
                                e.stopPropagation();
                                goTo(i, i >= safeIndex ? 1 : -1);
                              }}
                              className={`h-2 rounded-full transition-all duration-300 ${
                                active
                                  ? "w-5 bg-brand"
                                  : "w-2 bg-plum-muted/40 hover:bg-plum-muted"
                              }`}
                            />
                          );
                        })}
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
