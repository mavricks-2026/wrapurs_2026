"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { animationConfig } from "@/config/motion";
import { cn } from "@/lib/utils";

function toYouTubeEmbedUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = url.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}?rel=0`;
      const parts = url.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "embed") && parts[1]) {
        return `https://www.youtube.com/embed/${parts[1]}?rel=0`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

const SLIDE_VARIANTS = {
  enter: (dir: number) => ({
    x: dir === 0 ? 0 : dir > 0 ? 48 : -48,
    opacity: 0,
    scale: 0.99,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    x: dir === 0 ? 0 : dir > 0 ? -48 : 48,
    opacity: 0,
    scale: 0.99,
  }),
};

/**
 * ProductGallery — thumbnail rail + swipeable main image carousel (and optional
 * video slide) with drag/touch swipe, arrow controls, dot indicators, hover zoom,
 * and wishlist toggle. State is owned by `ProductDetailView`.
 */
export function ProductGallery({
  images,
  videoUrl,
  title,
  badge,
  active,
  onSelect,
  liked,
  onToggleLike,
}: {
  images: string[];
  videoUrl?: string;
  title: string;
  badge?: string;
  active: number;
  onSelect: (index: number) => void;
  liked: boolean;
  onToggleLike: () => void;
}) {
  const hasVideo = Boolean(videoUrl?.trim());
  const videoIndex = images.length;
  const totalSlides = images.length + (hasVideo ? 1 : 0);
  const canSwipe = totalSlides > 1;
  const isVideoActive = hasVideo && active === videoIndex;
  const activeImageSrc = images[active] ?? images[0];
  const youtubeEmbed = hasVideo && videoUrl ? toYouTubeEmbedUrl(videoUrl) : null;

  const [direction, setDirection] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  function goToSlide(nextIndex: number) {
    if (totalSlides <= 1) return;
    const wrapped = (nextIndex + totalSlides) % totalSlides;
    if (wrapped === active) return;
    const isForwardWrap = active === totalSlides - 1 && wrapped === 0;
    const isBackwardWrap = active === 0 && wrapped === totalSlides - 1;
    const dir = isForwardWrap ? 1 : isBackwardWrap ? -1 : wrapped > active ? 1 : -1;
    setDirection(dir);
    onSelect(wrapped);
  }

  function handleDragEnd(_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (!canSwipe) return;
    const swipeThreshold = 45;
    const velocityThreshold = 280;
    if (info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold) {
      goToSlide(active + 1);
    } else if (info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold) {
      goToSlide(active - 1);
    }
  }

  return (
    <motion.div
      className="flex flex-col gap-3 sm:flex-row lg:sticky lg:top-24"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Thumbnail rail */}
      <div className="order-2 flex shrink-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:order-1 sm:flex-col sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
        {images.map((src, i) => (
          <button
            key={src + i}
            type="button"
            onClick={() => goToSlide(i)}
            aria-label={`View image ${i + 1} of ${images.length}`}
            aria-current={i === active}
            className={cn(
              "h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-surface shadow-soft transition-all duration-200",
              i === active ? "border-2 border-brand" : "border border-line hover:border-brand",
            )}
          >
            <Image
              src={src}
              alt=""
              width={64}
              height={64}
              unoptimized={/^https?:\/\//i.test(src)}
              className="h-full w-full object-cover"
            />
          </button>
        ))}

        {hasVideo ? (
          <button
            type="button"
            onClick={() => goToSlide(videoIndex)}
            aria-label="Play product video"
            aria-current={isVideoActive}
            className={cn(
              "flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[14px] bg-section text-brand shadow-soft transition-all duration-200",
              isVideoActive
                ? "border-2 border-brand bg-brand text-white"
                : "border border-line hover:border-brand",
            )}
          >
            <Icon name="play_circle" className="text-[24px]" />
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider">
              Video
            </span>
          </button>
        ) : null}
      </div>

      {/* Main image or Video (swipeable) */}
      <div
        tabIndex={canSwipe ? 0 : undefined}
        onKeyDown={(e) => {
          if (!canSwipe) return;
          if (e.key === "ArrowRight") {
            e.preventDefault();
            goToSlide(active + 1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            goToSlide(active - 1);
          }
        }}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(e) => {
          if (!isVideoActive || !canSwipe || !touchStartRef.current) return;
          const touch = e.changedTouches[0];
          if (!touch) return;
          const dx = touch.clientX - touchStartRef.current.x;
          const dy = touch.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            goToSlide(dx < 0 ? active + 1 : active - 1);
          }
        }}
        className="group relative order-1 flex-1 overflow-hidden rounded-[24px] border border-line bg-white p-3 shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-brand sm:order-2"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] bg-surface">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            {isVideoActive && videoUrl ? (
              <motion.div
                key={`video-${videoUrl}`}
                custom={direction}
                variants={SLIDE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: animationConfig.duration.fast, ease: animationConfig.ease.out }}
                className="h-full w-full"
              >
                {youtubeEmbed ? (
                  <iframe
                    src={youtubeEmbed}
                    title={`${title} video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <video
                    src={videoUrl}
                    controls
                    playsInline
                    autoPlay
                    muted
                    loop
                    className="h-full w-full bg-black object-contain"
                  />
                )}
              </motion.div>
            ) : (
              <motion.div
                key={`img-${active}-${activeImageSrc}`}
                custom={direction}
                variants={SLIDE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.24, ease: animationConfig.ease.out }}
                drag={canSwipe ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                dragDirectionLock
                onDragEnd={handleDragEnd}
                style={{ touchAction: "pan-y" }}
                className={cn(
                  "relative h-full w-full select-none",
                  canSwipe && "cursor-grab active:cursor-grabbing",
                )}
              >
                <Image
                  src={activeImageSrc}
                  alt={title}
                  fill
                  draggable={false}
                  unoptimized={/^https?:\/\//i.test(activeImageSrc)}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="pointer-events-none object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  priority
                />
              </motion.div>
            )}
          </AnimatePresence>

          {canSwipe ? (
            <>
              <button
                type="button"
                onClick={() => goToSlide(active - 1)}
                aria-label="Previous product photo"
                className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-plum shadow-soft backdrop-blur transition-all hover:scale-105 hover:bg-white hover:text-brand sm:opacity-0 sm:group-hover:opacity-100"
              >
                <Icon name="chevron_left" className="text-[22px]" />
              </button>
              <button
                type="button"
                onClick={() => goToSlide(active + 1)}
                aria-label="Next product photo"
                className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-plum shadow-soft backdrop-blur transition-all hover:scale-105 hover:bg-white hover:text-brand sm:opacity-0 sm:group-hover:opacity-100"
              >
                <Icon name="chevron_right" className="text-[22px]" />
              </button>
            </>
          ) : null}

          {!isVideoActive ? (
            <div className="absolute right-3 top-3 z-10 flex flex-col gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={onToggleLike}
                aria-pressed={liked}
                aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-brand shadow-soft backdrop-blur transition-transform duration-200 hover:scale-110"
              >
                <motion.span
                  className="inline-flex"
                  animate={liked ? { scale: [1, 1.4, 1] } : { scale: 1 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Icon name="favorite" filled={liked} className="text-[20px]" />
                </motion.span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                aria-label="Share this product"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-plum-muted shadow-soft backdrop-blur transition-transform duration-200 hover:scale-110 hover:text-brand"
              >
                <Icon name="share" className="text-[20px]" />
              </motion.button>
            </div>
          ) : null}

          {badge && !isVideoActive ? (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-brand px-3 py-0.5 font-mono uppercase tracking-[0.12em] text-[12px] font-bold text-white shadow-soft">
              {badge}
            </span>
          ) : null}

          {canSwipe ? (
            <div
              role="tablist"
              aria-label="Product gallery slides"
              className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1.5 shadow-soft backdrop-blur sm:left-3 sm:translate-x-0"
            >
              {Array.from({ length: totalSlides }).map((_, idx) => {
                const isCurrent = idx === active;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={
                      hasVideo && idx === videoIndex
                        ? "Show product video"
                        : `Show photo ${idx + 1}`
                    }
                    onClick={() => goToSlide(idx)}
                    className={cn(
                      "h-2 rounded-full transition-all duration-200",
                      isCurrent ? "w-5 bg-brand" : "w-2 bg-plum-muted/40 hover:bg-brand/60",
                    )}
                  />
                );
              })}
            </div>
          ) : null}

          {!isVideoActive ? (
            <span className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 font-body text-[12px] font-semibold text-plum-muted shadow-soft backdrop-blur sm:flex">
              <Icon name="zoom_in" className="text-[16px] text-brand" />
              Roll over to zoom
            </span>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}
