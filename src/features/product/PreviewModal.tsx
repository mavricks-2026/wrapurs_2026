"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ProductCustomizationConfig } from "@/config/personalization";
import { Icon } from "@/components/ui/Icon";
import { animationConfig } from "@/config/motion";
import type { UploadedCustomerPhoto } from "./PersonalizeCard";
import {
  detectMockupVariant,
  ProductMockupPreview,
  type FrameFinish,
} from "./ProductMockupPreview";

/**
 * PreviewModal — interactive in-frame preview modal:
 * Lets the customer preview their actual uploaded photo cropped inside the
 * Couple Eye Frame / Photo Lamp / Spotify Plaque / Photo Album (with zoom,
 * X/Y alignment, and frame finish options) or see their engraved name on a
 * Rose-Gold Name Bracelet, plus compare with the original product photo.
 */
export function PreviewModal({
  open,
  onClose,
  productSlug = "",
  productTitle = "",
  image,
  config,
  photos = [],
  name,
  musicText,
  audioUrl,
  ledColor,
  ledHex,
  notes,
}: {
  open: boolean;
  onClose: () => void;
  productSlug?: string;
  productTitle?: string;
  image: string;
  config?: ProductCustomizationConfig;
  photos?: UploadedCustomerPhoto[];
  name: string;
  musicText?: string;
  audioUrl?: string;
  ledColor?: string;
  ledHex?: string;
  notes?: string;
}) {
  const variant = detectMockupVariant(productSlug, productTitle, config);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [viewMode, setViewMode] = useState<"mockup" | "product">("mockup");
  const [finish, setFinish] = useState<FrameFinish>("pine");
  const [zoom, setZoom] = useState(1);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);

  useEffect(() => {
    if (!open) return;
    setPhotoIdx(0);
    setViewMode("mockup");
    setZoom(1);
    setPosX(50);
    setPosY(50);
  }, [open, photos.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const safePhotoIdx = photoIdx < photos.length ? photoIdx : 0;
  const activePhotoUrl = photos[safePhotoIdx]?.url;
  const showPhotoControls =
    viewMode === "mockup" && Boolean(activePhotoUrl) && variant !== "bracelet";

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: animationConfig.duration.fast }}
        >
          <button
            type="button"
            aria-label="Close preview"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-plum/50 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Interactive personalization preview"
            className="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[24px] border border-line bg-white p-4 shadow-cardHover sm:p-5"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.35, ease: animationConfig.ease.out }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-body text-[16px] font-bold text-plum">
                  Live Frame &amp; Keepsake Preview
                </h2>
                {productTitle ? (
                  <p className="truncate font-body text-[12px] text-plum-muted">{productTitle}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-plum-muted transition-colors hover:bg-section hover:text-brand"
              >
                <Icon name="close" className="text-[22px]" />
              </button>
            </div>

            {/* Switcher: In-Frame Mockup vs Reference Photo */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-full border border-line bg-surface p-0.5 text-[11.5px] font-bold">
                <button
                  type="button"
                  onClick={() => setViewMode("mockup")}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    viewMode === "mockup" ? "bg-brand text-white" : "text-plum-muted"
                  }`}
                >
                  Your Live Mockup
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("product")}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    viewMode === "product" ? "bg-brand text-white" : "text-plum-muted"
                  }`}
                >
                  Original Product Photo
                </button>
              </div>
              {photos.length > 1 && viewMode === "mockup" ? (
                <span className="text-[11.5px] font-semibold text-plum-muted">
                  Photo {safePhotoIdx + 1} / {photos.length}
                </span>
              ) : null}
            </div>

            {viewMode === "mockup" ? (
              <ProductMockupPreview
                variant={variant}
                photoUrl={activePhotoUrl}
                productImage={image}
                name={name}
                musicText={musicText}
                audioUrl={audioUrl}
                ledHex={ledHex}
                finish={finish}
                zoom={zoom}
                posX={posX}
                posY={posY}
              />
            ) : (
              <div className="relative aspect-[4/4.2] overflow-hidden rounded-[18px] border border-line bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image}
                  alt={productTitle || "Product reference"}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            {/* Frame Finish Selector for Framed Products */}
            {viewMode === "mockup" && (variant === "eye-frame" || variant === "frame") ? (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-[14px] border border-line bg-surface/60 px-3 py-2">
                <span className="text-[12px] font-bold text-plum-muted">Frame Style:</span>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "pine", label: "Natural Pine" },
                      { id: "black", label: "Matte Black" },
                      { id: "rose-gold", label: "Rose Gold" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFinish(item.id)}
                      className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                        finish === item.id
                          ? "bg-brand text-white"
                          : "border border-line bg-white text-plum"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Photo Crop / Zoom / Position Adjusters */}
            {showPhotoControls ? (
              <div className="mt-3 flex flex-col gap-2 rounded-[14px] border border-line bg-surface/70 px-3.5 py-2.5 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-plum">Adjust Photo Inside Frame</span>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setPosX(50);
                      setPosY(50);
                    }}
                    className="font-semibold text-brand hover:underline"
                  >
                    Reset
                  </button>
                </div>
                <label className="flex items-center gap-2 text-plum-muted">
                  <span className="w-16 shrink-0">Zoom ({zoom.toFixed(1)}×)</span>
                  <input
                    type="range"
                    min={1}
                    max={2.4}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 accent-brand"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-1.5 text-plum-muted">
                    <span className="shrink-0">Left/Right</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={posX}
                      onChange={(e) => setPosX(Number(e.target.value))}
                      className="w-full accent-brand"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-plum-muted">
                    <span className="shrink-0">Up/Down</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={posY}
                      onChange={(e) => setPosY(Number(e.target.value))}
                      className="w-full accent-brand"
                    />
                  </label>
                </div>
              </div>
            ) : null}

            {/* Multi-photo thumbnail strip */}
            {viewMode === "mockup" && photos.length > 1 ? (
              <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                {photos.map((photo, idx) => (
                  <button
                    key={`${photo.url}-${idx}`}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    className={`h-12 w-12 shrink-0 overflow-hidden rounded-[10px] border-2 transition-all ${
                      idx === safePhotoIdx
                        ? "border-brand scale-105"
                        : "border-line opacity-75 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}

            {/* Summary */}
            <div className="mt-3 rounded-[14px] border border-line bg-surface/70 px-3.5 py-2.5 text-[12px] text-plum">
              {config?.photo.enabled ? (
                <p>
                  <span className="font-bold text-plum-muted">Photos: </span>
                  {photos.length > 0
                    ? `${photos.length} photo${photos.length === 1 ? "" : "s"} uploaded`
                    : "Not uploaded yet"}
                </p>
              ) : null}
              {config?.text.enabled ? (
                <p>
                  <span className="font-bold text-plum-muted">Custom Text: </span>
                  {name.trim() || "—"}
                </p>
              ) : null}
              {config?.music.enabled ? (
                <p className="truncate">
                  <span className="font-bold text-plum-muted">Music / Song: </span>
                  {musicText?.trim() || (audioUrl ? "Audio clip attached" : "—")}
                </p>
              ) : null}
              {ledColor ? (
                <p>
                  <span className="font-bold text-plum-muted">LED Base: </span>
                  {ledColor}
                </p>
              ) : null}
              {notes?.trim() ? (
                <p className="truncate">
                  <span className="font-bold text-plum-muted">Notes: </span>
                  {notes.trim()}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full rounded-full bg-brand py-3 font-mono text-[14px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-brand-dark"
            >
              Looks Great, Continue
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
