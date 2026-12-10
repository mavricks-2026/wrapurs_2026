"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { hero as defaultHero } from "@/config/content";
import type {
  HeroBannerSize,
  HeroSlide,
  HeroTransitionEffect,
  SiteSettings,
} from "@/services/settings.service";

const TRANSITION_VARIANTS: Record<HeroTransitionEffect, Variants> = {
  slide: {
    enter: (direction: number) => ({ x: direction > 0 ? "100%" : "-100%", opacity: 0.5 }),
    center: { x: "0%", opacity: 1 },
    exit: (direction: number) => ({ x: direction > 0 ? "-100%" : "100%", opacity: 0.5 }),
  },
  fade: {
    enter: { opacity: 0 },
    center: { opacity: 1 },
    exit: { opacity: 0 },
  },
  zoom: {
    enter: { opacity: 0, scale: 1.08 },
    center: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.94 },
  },
  flip: {
    enter: (direction: number) => ({
      opacity: 0,
      rotateY: direction > 0 ? 45 : -45,
      scale: 0.95,
    }),
    center: { opacity: 1, rotateY: 0, scale: 1 },
    exit: (direction: number) => ({
      opacity: 0,
      rotateY: direction > 0 ? -45 : 45,
      scale: 0.95,
    }),
  },
  "ken-burns": {
    enter: { opacity: 0, scale: 1 },
    center: { opacity: 1, scale: 1.06 },
    exit: { opacity: 0, scale: 1.08 },
  },
};

const SIZE_CLASSES: Record<Exclude<HeroBannerSize, "custom">, string> = {
  auto: "",
  compact: "h-[180px] sm:h-[270px] md:h-[310px] lg:h-[350px]",
  standard: "h-[220px] sm:h-[340px] md:h-[400px] lg:h-[460px] xl:h-[520px]",
  tall: "h-[280px] sm:h-[420px] md:h-[500px] lg:h-[580px] xl:h-[640px]",
};

function slideCtaLabel(href: string): string {
  if (href.startsWith("/product/")) return "View Product";
  if (href.startsWith("/collections/")) return "Explore Category";
  return "Shop Now";
}

/**
 * Hero — full-width promotional banner carousel at the top of the homepage.
 * Supports admin-adjustable banner height, image fit, and 5 transition effects.
 */
export function Hero({ settings }: { settings?: Partial<SiteSettings["hero"]> } = {}) {
  const router = useRouter();
  const fallbackHref = settings?.primaryCtaHref || defaultHero.primaryCta.href || "/shop";

  const heroSlides: HeroSlide[] = (() => {
    const fromSlides = (settings?.slides ?? [])
      .map((s) => ({
        imageUrl: typeof s?.imageUrl === "string" ? s.imageUrl.trim() : "",
        mobileImageUrl:
          typeof s?.mobileImageUrl === "string" && s.mobileImageUrl.trim()
            ? s.mobileImageUrl.trim()
            : undefined,
        href: typeof s?.href === "string" && s.href.trim() ? s.href.trim() : fallbackHref,
        ctaLabel:
          typeof s?.ctaLabel === "string" && s.ctaLabel.trim() ? s.ctaLabel.trim() : undefined,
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

  const bannerSize: HeroBannerSize = settings?.bannerSize ?? "auto";
  const desktopHeightPx = settings?.desktopHeightPx ?? 480;
  const mobileHeightPx = settings?.mobileHeightPx ?? 240;
  const imageFit = settings?.imageFit ?? "cover";
  const transitionEffect: HeroTransitionEffect = settings?.transitionEffect ?? "slide";
  const autoPlaySeconds = settings?.autoPlaySeconds ?? 4.5;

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
    if (!hasMultiple || paused || autoPlaySeconds <= 0) return;
    const timer = window.setInterval(next, autoPlaySeconds * 1000);
    return () => window.clearInterval(timer);
  }, [hasMultiple, paused, autoPlaySeconds, next]);

  const currentSlide = heroSlides[safeIndex] ?? {
    imageUrl: defaultHero.image,
    href: fallbackHref,
  };
  const currentSrc = currentSlide.imageUrl;
  const hasSeparateMobile = Boolean(currentSlide.mobileImageUrl);
  const currentMobileSrc = currentSlide.mobileImageUrl || currentSrc;
  const currentHref = currentSlide.href || fallbackHref;
  const useSmartMobileFrame = bannerSize === "auto" && !hasSeparateMobile;

  function openSlideTarget() {
    if (draggedRef.current) return;
    if (/^https?:\/\//i.test(currentHref)) {
      window.open(currentHref, "_blank", "noopener,noreferrer");
    } else {
      router.push(currentHref);
    }
  }

  const heightClass =
    bannerSize === "custom"
      ? "h-[var(--hero-mobile-h)] sm:h-[var(--hero-desktop-h)]"
      : SIZE_CLASSES[bannerSize];

  const customStyle =
    bannerSize === "custom"
      ? ({
          "--hero-mobile-h": `${mobileHeightPx}px`,
          "--hero-desktop-h": `${desktopHeightPx}px`,
        } as React.CSSProperties)
      : undefined;

  const fitClass = imageFit === "contain" ? "object-contain bg-black/90" : "object-cover";
  const transitionDuration = transitionEffect === "ken-burns" ? 4.2 : 0.48;

  return (
    <section
      aria-label="Promotional Hero Banner"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      className="group relative w-full overflow-hidden bg-section py-0 sm:py-5"
      style={{ perspective: transitionEffect === "flip" ? 1200 : undefined }}
    >
      <div className="mx-auto w-full max-w-6xl px-0 sm:px-6">
        <div
          role="link"
          tabIndex={0}
          aria-label={`${currentSlide.ctaLabel || slideCtaLabel(currentHref)}: slide ${safeIndex + 1}`}
          onClick={openSlideTarget}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openSlideTarget();
            }
          }}
          style={customStyle}
          className={`relative w-full cursor-pointer overflow-hidden rounded-none shadow-card sm:rounded-[24px] ${
            useSmartMobileFrame ? "aspect-[16/10] sm:aspect-auto" : ""
          } ${heightClass} ${hasMultiple ? "touch-pan-y" : ""}`}
        >
        {/* Auto-fit natural aspect spacer so 100% of the banner fits every screen without cropping */}
        {bannerSize === "auto" ? (
          <>
            {hasSeparateMobile ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={currentMobileSrc}
                alt=""
                aria-hidden="true"
                className="pointer-events-none invisible block h-auto w-full select-none sm:hidden"
              />
            ) : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentSrc}
              alt=""
              aria-hidden="true"
              className="pointer-events-none invisible hidden h-auto max-h-[560px] w-full select-none sm:block"
            />
          </>
        ) : null}

        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={`${safeIndex}-${currentSrc}-${transitionEffect}`}
            custom={direction}
            variants={TRANSITION_VARIANTS[transitionEffect]}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: transitionDuration,
              ease: transitionEffect === "ken-burns" ? "linear" : [0.22, 1, 0.36, 1],
            }}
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
            {/* Mobile banner: smart blurred backdrop + uncropped foreground when single image */}
            {useSmartMobileFrame ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentSrc}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-90 blur-2xl sm:hidden"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentSrc}
                  alt={currentSlide.ctaLabel || `Promotional banner ${safeIndex + 1}`}
                  draggable={false}
                  className="relative z-[1] h-full w-full select-none object-contain sm:hidden"
                />
              </>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={currentMobileSrc}
                alt={currentSlide.ctaLabel || `Promotional banner ${safeIndex + 1}`}
                draggable={false}
                className={`h-full w-full select-none sm:hidden ${fitClass}`}
              />
            )}
            {/* Desktop / Tablet wide banner */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentSrc}
              alt={currentSlide.ctaLabel || `Promotional banner ${safeIndex + 1}`}
              draggable={false}
              className={`hidden h-full w-full select-none sm:block ${fitClass}`}
            />

            {currentSlide.ctaLabel ? (
              <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center sm:bottom-12">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-6 py-2.5 font-mono text-[13px] font-bold uppercase tracking-wider text-plum shadow-card transition-transform group-hover:scale-105 sm:px-7 sm:py-3 sm:text-[14px]">
                  <span>{currentSlide.ctaLabel}</span>
                  <Icon name="chevron_right" className="text-[18px]" />
                </span>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Left / Right Arrows */}
        {hasMultiple ? (
          <>
            <button
              type="button"
              aria-label="Previous banner slide"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="absolute left-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-all hover:bg-black/65 sm:left-5 sm:h-11 sm:w-11 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <Icon name="chevron_left" className="text-[18px] sm:text-[22px]" />
            </button>
            <button
              type="button"
              aria-label="Next banner slide"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-all hover:bg-black/65 sm:right-5 sm:h-11 sm:w-11 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <Icon name="chevron_right" className="text-[18px] sm:text-[22px]" />
            </button>
          </>
        ) : null}

        {/* Bottom Center Dot Indicators */}
        {hasMultiple ? (
          <div className="absolute inset-x-0 bottom-2 z-10 flex items-center justify-center gap-1.5 sm:bottom-4">
            {heroSlides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to banner slide ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  goTo(idx, idx > safeIndex ? 1 : -1);
                }}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIndex
                    ? "w-5 bg-white shadow-sm"
                    : "w-2 bg-white/55 hover:bg-white/85"
                }`}
              />
            ))}
          </div>
        ) : null}
        </div>
      </div>
    </section>
  );
}
