"use client";

import type { ProductCustomizationConfig } from "@/config/personalization";
import { Icon } from "@/components/ui/Icon";

export type MockupVariant =
  | "bracelet"
  | "eye-frame"
  | "lamp"
  | "spotify"
  | "album"
  | "keychain"
  | "frame";

export type FrameFinish = "pine" | "black" | "rose-gold";

export function detectMockupVariant(
  slug: string,
  title: string,
  config?: ProductCustomizationConfig,
): MockupVariant {
  const hay = `${slug} ${title}`.toLowerCase();
  if (hay.includes("bracelet")) return "bracelet";
  if (hay.includes("eye-frame") || hay.includes("eye frame")) return "eye-frame";
  if (hay.includes("lamp") || hay.includes("crystal")) return "lamp";
  if (hay.includes("spotify") || hay.includes("music") || config?.music.enabled) return "spotify";
  if (hay.includes("album") || hay.includes("magazine") || hay.includes("book")) return "album";
  if (hay.includes("keychain")) return "keychain";
  return "frame";
}

const FRAME_STYLES: Record<
  FrameFinish,
  { border: string; inner: string; text: string; bg: string }
> = {
  pine: {
    border: "linear-gradient(135deg, #d7b387 0%, #b88754 45%, #cfa676 100%)",
    inner: "#FFFDF9",
    text: "#4B3520",
    bg: "#F8F3EC",
  },
  black: {
    border: "linear-gradient(135deg, #2d292e 0%, #161417 55%, #342f36 100%)",
    inner: "#FFFFFF",
    text: "#241D24",
    bg: "#F3F1F4",
  },
  "rose-gold": {
    border: "linear-gradient(135deg, #e7b5a9 0%, #c78175 50%, #ecc2b7 100%)",
    inner: "#FFF9F8",
    text: "#5A2F2A",
    bg: "#FBF2F0",
  },
};

/**
 * ProductMockupPreview — renders a realistic in-frame composite preview of how
 * the customer's uploaded photo(s), typed name, music selection, and LED glow
 * look crafted onto the actual keepsake (Pine Eye Frame, Rose-Gold Name
 * Bracelet, LED Lamp Arch, Spotify Glass Plaque, Keepsake Album, etc.).
 */
export function ProductMockupPreview({
  variant,
  photoUrl,
  productImage,
  name,
  musicText,
  audioUrl,
  ledHex,
  finish = "pine",
  zoom = 1,
  posX = 50,
  posY = 50,
  compact = false,
}: {
  variant: MockupVariant;
  photoUrl?: string;
  productImage: string;
  name: string;
  musicText?: string;
  audioUrl?: string;
  ledHex?: string;
  finish?: FrameFinish;
  zoom?: number;
  posX?: number;
  posY?: number;
  compact?: boolean;
}) {
  const activePhoto = photoUrl;
  const imgTransformStyle = {
    objectPosition: `${posX}% ${posY}%`,
    transform: `scale(${zoom})`,
    transformOrigin: `${posX}% ${posY}%`,
  };

  /* ── 1. BRAIDED ROSE-GOLD NAME BRACELET ──────────────────────────────── */
  if (variant === "bracelet") {
    const engravedText = name.trim() || "Your Name";
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[18px] border border-line bg-gradient-to-br from-[#fdf5f8] via-[#f9eef5] to-[#f4e4ef] ${
          compact ? "px-4 py-5" : "aspect-[4/3] px-6 py-8"
        }`}
      >
        <div className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-brand-dark">
          Braided Rose-Gold Engraved Bar Preview
        </div>

        {/* Bracelet straps + engraved center metal bar */}
        <div className="relative flex w-full max-w-[360px] items-center justify-center py-3">
          {/* Left braided rose cord */}
          <div className="h-3.5 flex-1 rounded-l-full bg-gradient-to-r from-[#d8898d] via-[#b85f67] to-[#df9b9f] shadow-inner" />
          {/* Left clasp ring */}
          <div className="h-5 w-2.5 rounded-full border-2 border-[#c8867d] bg-gradient-to-b from-[#f7d8cf] to-[#c98479] shadow-sm" />

          {/* Curved Rose Gold Engraved Plate */}
          <div
            className="relative flex min-w-[175px] max-w-[235px] items-center justify-center rounded-full border border-[#f5d0c5] px-6 py-2.5 shadow-[0_8px_18px_rgba(142,75,138,0.22),inset_0_2px_4px_rgba(255,255,255,0.85)]"
            style={{
              background:
                "linear-gradient(180deg, #fae0d8 0%, #e4ab9e 42%, #cf897b 62%, #f0c2b6 100%)",
            }}
          >
            <span
              className="truncate font-display text-[22px] font-bold italic tracking-wider sm:text-[25px]"
              style={{
                color: "#572822",
                textShadow:
                  "0 1px 0 rgba(255,255,255,0.65), 0 -0.5px 0 rgba(45,15,10,0.35)",
              }}
            >
              {engravedText}
            </span>
          </div>

          {/* Right clasp ring */}
          <div className="h-5 w-2.5 rounded-full border-2 border-[#c8867d] bg-gradient-to-b from-[#f7d8cf] to-[#c98479] shadow-sm" />
          {/* Right braided rose cord */}
          <div className="h-3.5 flex-1 rounded-r-full bg-gradient-to-l from-[#d8898d] via-[#b85f67] to-[#df9b9f] shadow-inner" />
        </div>

        <p className="mt-2 text-center text-[11.5px] text-plum-muted">
          Custom laser-engraved onto braided rose-gold bar · Font sized to fit clean
        </p>
      </div>
    );
  }

  /* ── 2. KEYCHAIN ENGRAVING / PHOTO MOCKUP ────────────────────────────── */
  if (variant === "keychain") {
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[18px] border border-line bg-gradient-to-b from-surface to-section ${
          compact ? "px-4 py-5" : "aspect-[4/3] px-6 py-8"
        }`}
      >
        {/* Split ring */}
        <div className="h-7 w-7 rounded-full border-4 border-slate-400 shadow-sm" />
        <div className="h-3 w-1 bg-slate-400" />
        {/* Acrylic/Metal charm */}
        <div className="flex min-w-[190px] max-w-[260px] flex-col items-center gap-2 rounded-[16px] border-2 border-white bg-plum px-5 py-3.5 text-center shadow-card">
          {activePhoto ? (
            <div className="h-24 w-24 overflow-hidden rounded-[12px] border border-white/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto}
                alt="Keychain preview"
                style={imgTransformStyle}
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}
          <p className="font-display text-[22px] tracking-wide text-amber-100">
            {name.trim() || "Your Name Here"}
          </p>
        </div>
      </div>
    );
  }

  /* ── 3. LED PHOTO LAMP ARCH ──────────────────────────────────────────── */
  if (variant === "lamp") {
    const glow = ledHex || "#FFB547";
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[18px] bg-[#1e1220] ${
          compact ? "px-4 py-5" : "aspect-[4/4.3] px-6 py-7"
        }`}
      >
        {/* Warm studio ambient glow behind crystal arch */}
        <div
          className="pointer-events-none absolute h-56 w-56 rounded-full opacity-35 blur-3xl"
          style={{ backgroundColor: glow }}
        />

        {/* Cast Acrylic Arch */}
        <div
          className={`relative overflow-hidden rounded-t-full rounded-b-[12px] border-[3px] bg-white/10 backdrop-blur-[2px] ${
            compact ? "h-44 w-36" : "h-64 w-52"
          }`}
          style={{
            borderColor: glow,
            boxShadow: `0 0 26px ${glow}66, inset 0 0 18px rgba(255,255,255,0.28)`,
          }}
        >
          {activePhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activePhoto}
              alt="Lamp photo preview"
              style={imgTransformStyle}
              className="h-full w-full object-cover brightness-105 contrast-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-white/10 px-3 text-center text-white/80">
              <Icon name="add_photo_alternate" className="text-[28px]" />
              <span className="text-[11px] font-semibold">
                Upload your photo to see it glowing in the lamp
              </span>
            </div>
          )}

          {/* Etched text plate inside arch */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2.5 pb-2 pt-5 text-center">
            <p className="truncate font-display text-[17px] leading-tight text-white drop-shadow">
              {name.trim() || "Names & Date Here"}
            </p>
          </div>
        </div>

        {/* Wooden LED Base */}
        <div
          className={`relative -mt-1 flex items-center justify-center rounded-[10px] border-t-2 shadow-lg ${
            compact ? "h-7 w-40" : "h-9 w-56"
          }`}
          style={{
            background: "linear-gradient(180deg, #cda274 0%, #9b6b3e 100%)",
            borderColor: glow,
            boxShadow: `0 -4px 16px ${glow}80`,
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-100/80 shadow" />
        </div>
      </div>
    );
  }

  /* ── 4. SPOTIFY / MUSIC GLASS PLAQUE ─────────────────────────────────── */
  if (variant === "spotify") {
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[18px] bg-gradient-to-b from-[#f8eef6] to-[#eddde9] ${
          compact ? "px-4 py-5" : "aspect-[4/4.3] px-6 py-7"
        }`}
      >
        <div
          className={`flex flex-col rounded-[16px] border border-white/90 bg-white/85 p-3 shadow-card backdrop-blur-md ${
            compact ? "w-48" : "w-64"
          }`}
        >
          <div className="relative aspect-square w-full overflow-hidden rounded-[10px] bg-surface">
            {activePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePhoto}
                alt="Spotify plaque photo"
                style={imgTransformStyle}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-section px-3 text-center text-plum-muted">
                <Icon name="add_photo_alternate" className="text-[26px] text-brand" />
                <span className="text-[11px] font-semibold">Upload cover photo</span>
              </div>
            )}
          </div>

          {/* Song code wave + Track name */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate font-body text-[13px] font-bold text-plum">
                {musicText?.trim() || (audioUrl ? "Your Custom Voice / Song" : "Your Song Name")}
              </p>
              <p className="truncate text-[11px] text-plum-muted">
                {name.trim() || "Dedicated To Someone Special"}
              </p>
            </div>
            <Icon name="favorite" filled className="shrink-0 text-[18px] text-brand" />
          </div>

          {/* Scrubber bar */}
          <div className="mt-2">
            <div className="h-1 w-full overflow-hidden rounded-full bg-line">
              <div className="h-full w-2/5 rounded-full bg-plum" />
            </div>
            <div className="mt-2 flex items-center justify-center gap-5 text-plum">
              <Icon name="skip_previous" className="text-[18px]" />
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-plum text-white">
                <Icon name="play_arrow" className="text-[18px]" />
              </span>
              <Icon name="skip_next" className="text-[18px]" />
            </div>
          </div>
        </div>

        {/* Wooden stand under plaque */}
        <div
          className={`-mt-1 rounded-b-[10px] rounded-t-[4px] shadow-md ${
            compact ? "h-5 w-44" : "h-6 w-56"
          }`}
          style={{ background: "linear-gradient(180deg, #cda274 0%, #9b6b3e 100%)" }}
        />
      </div>
    );
  }

  /* ── 5. KEEPSAKE PHOTO ALBUM / MEMORY BOOK SPREAD ────────────────────── */
  if (variant === "album") {
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[18px] border border-line bg-[#f5edf3] ${
          compact ? "px-4 py-5" : "aspect-[4/3.6] px-6 py-7"
        }`}
      >
        <div className="relative w-full max-w-[290px] rounded-[14px] border border-[#e3d2dd] bg-[#fffdf9] p-4 shadow-card">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-line bg-surface">
            {activePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePhoto}
                alt="Album page photo"
                style={imgTransformStyle}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-section px-3 text-center text-plum-muted">
                <Icon name="photo_library" className="text-[28px] text-brand" />
                <span className="text-[11px] font-semibold">Upload album photos to preview</span>
              </div>
            )}
          </div>
          <div className="mt-3 text-center">
            <p className="font-display text-[19px] italic text-plum">
              {name.trim() || "Album Title / Page Caption"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ── 6. COUPLE EYE FRAME & PHOTO FRAMES ──────────────────────────────── */
  const palette = FRAME_STYLES[finish];
  const isEyeFrame = variant === "eye-frame";

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[18px] ${
        compact ? "px-4 py-5" : "aspect-[4/4.2] px-6 py-7"
      }`}
      style={{ backgroundColor: palette.bg }}
    >
      {/* Realistic Beveled Frame Border */}
      <div
        className="relative w-full max-w-[300px] rounded-[10px] p-[12px] shadow-[0_18px_36px_rgba(45,25,40,0.22)]"
        style={{ background: palette.border }}
      >
        {/* Cream Passe-Partout Mat Board */}
        <div
          className="relative flex flex-col items-center rounded-[4px] p-4 shadow-[inset_0_2px_6px_rgba(0,0,0,0.12)] sm:p-5"
          style={{ backgroundColor: palette.inner }}
        >
          {/* Inner Beveled Photo Cutout */}
          <div
            className={`relative w-full overflow-hidden border border-black/15 bg-surface shadow-[inset_0_2px_6px_rgba(0,0,0,0.16)] ${
              isEyeFrame ? "aspect-[16/8]" : "aspect-[4/4.2]"
            }`}
          >
            {activePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePhoto}
                alt="Photo inside keepsake frame"
                style={imgTransformStyle}
                className="h-full w-full object-cover transition-transform duration-150"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={productImage}
                alt="Frame preview"
                className="h-full w-full object-cover opacity-55"
              />
            )}

            {/* Glass reflection glaze */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25" />

            {!activePhoto ? (
              <div className="absolute inset-0 flex items-center justify-center bg-plum/25 px-3 text-center">
                <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-plum shadow">
                  Upload photo to see inside frame
                </span>
              </div>
            ) : null}
          </div>

          {/* Caption printed below photo inside the frame mat */}
          <div className="mt-3 text-center">
            <p
              className="font-display text-[17px] font-semibold tracking-wide"
              style={{ color: palette.text }}
            >
              {name.trim() || (isEyeFrame ? "Couple Names · Forever" : "Your Caption Here")}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-center text-[11px] font-medium text-plum-muted">
        {isEyeFrame
          ? "Macro wide-strip preview inside natural frame"
          : "Framed matte keepsake preview"}
      </p>
    </div>
  );
}
