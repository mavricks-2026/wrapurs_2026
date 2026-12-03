"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Product } from "@/config/catalog";
import type { HomepageVideoItem, SiteSettings } from "@/services/settings.service";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/motion";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Icon } from "@/components/ui/Icon";
import { formatPrice } from "@/lib/utils";

function extractYouTubeId(raw: string): string | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] ?? null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = url.searchParams.get("v");
      if (v) return v;
      const parts = url.pathname.split("/").filter(Boolean);
      if ((parts[0] === "shorts" || parts[0] === "embed") && parts[1]) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

function matchProductByHref(href: string, products: Product[]): Product | undefined {
  const match = href.match(/\/product\/([^/?#]+)/i);
  if (!match?.[1]) return undefined;
  return products.find((p) => p.slug === match[1]);
}

function ReelCard({
  item,
  linkedProduct,
}: {
  item: HomepageVideoItem;
  linkedProduct?: Product;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const ytId = extractYouTubeId(item.videoUrl);
  const targetHref = item.href || "/shop";

  function toggleAudio(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  }

  return (
    <Link
      href={targetHref}
      className="group relative flex w-[72vw] max-w-[280px] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] border border-line bg-black shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover sm:w-[260px] lg:w-full"
    >
      <div className="relative aspect-[9/14] w-full overflow-hidden bg-black">
        {ytId ? (
          <iframe
            src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&playsinline=1&modestbranding=1`}
            title={item.title}
            allow="autoplay; encrypted-media"
            className="pointer-events-none h-full w-full scale-[1.06] border-0"
          />
        ) : (
          <video
            ref={videoRef}
            src={item.videoUrl}
            autoPlay
            muted={muted}
            loop
            playsInline
            preload="metadata"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}

        {/* Top badge + audio toggle */}
        <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
          {item.badge ? (
            <span className="rounded-full bg-brand px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-white shadow-sm">
              {item.badge}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
              <Icon name="play_arrow" className="text-[13px]" />
              Reel
            </span>
          )}

          {!ytId ? (
            <button
              type="button"
              onClick={toggleAudio}
              aria-label={muted ? "Unmute video" : "Mute video"}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-brand"
            >
              <Icon name={muted ? "volume_off" : "volume_up"} className="text-[16px]" />
            </button>
          ) : null}
        </div>

        {/* Gradient + Linked Product Buy Strip */}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3.5 pt-12">
          <div className="flex items-center gap-2.5 rounded-[16px] bg-white/95 p-2 shadow-card backdrop-blur-md">
            {linkedProduct?.image ? (
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px] border border-line bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={linkedProduct.image}
                  alt={linkedProduct.title}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="truncate font-body text-[12.5px] font-bold text-plum">
                {linkedProduct?.title || item.title}
              </p>
              <div className="flex items-center gap-1.5">
                {linkedProduct ? (
                  <span className="text-[12px] font-extrabold text-brand-dark">
                    {formatPrice(linkedProduct.price)}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-brand group-hover:underline">
                  <span>Buy Now</span>
                  <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

/**
 * VideoShowcase — shoppable homepage video reel section. Each video auto-plays
 * muted and links straight to its product's buy/personalization section.
 */
export function VideoShowcase({
  settings,
  products,
}: {
  settings: SiteSettings["videoSection"];
  products: Product[];
}) {
  if (!settings.enabled || settings.items.length === 0) return null;

  return (
    <section className="bg-white py-12 sm:py-16">
      <Container>
        <SectionHeading
          title={settings.title}
          highlight={settings.highlight}
          subtitle={settings.subtitle || undefined}
        />

        <Reveal delay={0.1}>
          <div
            className={
              settings.items.length <= 4
                ? "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden"
                : "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3"
            }
          >
            {settings.items.map((item) => (
              <ReelCard
                key={item.id}
                item={item}
                linkedProduct={matchProductByHref(item.href, products)}
              />
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
