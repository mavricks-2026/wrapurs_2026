"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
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

/**
 * ProductGallery — thumbnail rail + main image (or product showcase video)
 * with hover zoom, wishlist and share controls. State is owned by `ProductDetailView`.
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
  const isVideoActive = hasVideo && active === videoIndex;
  const activeImageSrc = images[active] ?? images[0];
  const youtubeEmbed = hasVideo && videoUrl ? toYouTubeEmbedUrl(videoUrl) : null;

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
            onClick={() => onSelect(i)}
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
            onClick={() => onSelect(videoIndex)}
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

      {/* Main image or Video */}
      <div className="group relative order-1 flex-1 overflow-hidden rounded-[24px] border border-line bg-white p-3 shadow-soft sm:order-2">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] bg-surface">
          <AnimatePresence mode="wait" initial={false}>
            {isVideoActive && videoUrl ? (
              <motion.div
                key={`video-${videoUrl}`}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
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
                key={`img-${activeImageSrc}`}
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: animationConfig.ease.out }}
                className="relative h-full w-full"
              >
                <Image
                  src={activeImageSrc}
                  alt={title}
                  fill
                  unoptimized={/^https?:\/\//i.test(activeImageSrc)}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  priority
                />
              </motion.div>
            )}
          </AnimatePresence>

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

          {!isVideoActive ? (
            <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 font-body text-[12px] font-semibold text-plum-muted shadow-soft backdrop-blur">
              <Icon name="zoom_in" className="text-[16px] text-brand" />
              Roll over to zoom
            </span>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}
