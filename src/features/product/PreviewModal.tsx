"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ProductCustomizationConfig } from "@/config/personalization";
import { Icon } from "@/components/ui/Icon";
import { animationConfig } from "@/config/motion";
import type { UploadedCustomerPhoto } from "./PersonalizeCard";

/**
 * PreviewModal — live customer personalization preview.
 * - For photo-enabled products (e.g. Couple Eye Frame, Photo Lamp, Album),
 *   displays the customer's actual uploaded photo(s) with optional toggle back
 *   to the product reference photo.
 * - For text/name-only products (e.g. Name Bracelet), displays an engraved
 *   nameplate preview over the product image.
 * - For music-enabled products, overlays a music track/Spotify preview bar.
 */
export function PreviewModal({
  open,
  onClose,
  productTitle,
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
  const [photoIdx, setPhotoIdx] = useState(0);
  const [viewMode, setViewMode] = useState<"customer" | "product">("customer");

  useEffect(() => {
    if (!open) return;
    setPhotoIdx(0);
    setViewMode(photos.length > 0 ? "customer" : "product");
  }, [open, photos.length]);

  // Lock scroll + close on Escape while the modal is open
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

  const hasCustomerPhotos = Boolean(config?.photo.enabled && photos.length > 0);
  const safePhotoIdx = photoIdx < photos.length ? photoIdx : 0;
  const activeSrc =
    hasCustomerPhotos && viewMode === "customer" ? photos[safePhotoIdx].url : image;
  const isNameOnlyStyle = !config?.photo.enabled && Boolean(config?.text.enabled);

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
            aria-label="Personalization preview"
            className="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[24px] border border-line bg-white p-4 shadow-cardHover sm:p-5"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.35, ease: animationConfig.ease.out }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-body text-[16px] font-bold text-plum">
                  Live Personalization Preview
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

            {/* Compare Customer Photo vs Product Reference when customer uploaded a photo */}
            {hasCustomerPhotos ? (
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-line bg-surface p-0.5 text-[11.5px] font-bold">
                  <button
                    type="button"
                    onClick={() => setViewMode("customer")}
                    className={`rounded-full px-3 py-1 transition-colors ${
                      viewMode === "customer" ? "bg-brand text-white" : "text-plum-muted"
                    }`}
                  >
                    Your Uploaded Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("product")}
                    className={`rounded-full px-3 py-1 transition-colors ${
                      viewMode === "product" ? "bg-brand text-white" : "text-plum-muted"
                    }`}
                  >
                    Frame Style
                  </button>
                </div>
                {photos.length > 1 && viewMode === "customer" ? (
                  <span className="text-[11.5px] font-semibold text-plum-muted">
                    {safePhotoIdx + 1} / {photos.length}
                  </span>
                ) : null}
              </div>
            ) : null}

            {/* Visual Mockup Frame */}
            <div
              className="relative aspect-[4/5] overflow-hidden rounded-[18px] border-2 bg-surface transition-shadow"
              style={{
                borderColor: ledHex || "rgba(185, 108, 180, 0.28)",
                boxShadow: ledHex ? `0 0 28px ${ledHex}55` : undefined,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSrc}
                alt={
                  hasCustomerPhotos && viewMode === "customer"
                    ? `Uploaded photo ${safePhotoIdx + 1}`
                    : productTitle || "Product personalization preview"
                }
                className="h-full w-full object-cover"
              />

              {/* Nameplate / Engraving Preview */}
              {isNameOnlyStyle ? (
                <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
                  <div className="rounded-full border border-amber-200/80 bg-plum/85 px-5 py-2 text-center shadow-lg backdrop-blur-sm">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200">
                      Engraved Preview
                    </p>
                    <p className="mt-0.5 font-display text-[22px] tracking-wide text-white">
                      {name.trim() || "Your Name Here"}
                    </p>
                  </div>
                </div>
              ) : (config?.text.enabled || config?.music.enabled) &&
                (name.trim() || musicText?.trim() || audioUrl || !hasCustomerPhotos) ? (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum/85 via-plum/45 to-transparent p-4 text-center">
                  {config?.text.enabled ? (
                    <p className="font-display text-[22px] leading-tight text-white drop-shadow">
                      {name.trim() || "Your Text Appears Here"}
                    </p>
                  ) : null}
                  {config?.music.enabled && (musicText?.trim() || audioUrl) ? (
                    <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11.5px] font-bold text-plum shadow">
                      <Icon name="music_note" className="text-[15px] text-brand" />
                      <span className="max-w-[220px] truncate">
                        {musicText?.trim() || "Custom Audio Clip Attached"}
                      </span>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {config?.photo.enabled && photos.length === 0 ? (
                <div className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-brand-dark shadow">
                  Upload your photo to preview it here
                </div>
              ) : null}
            </div>

            {/* Thumbnail Strip for Multi-Photo Products (e.g., Photo Album) */}
            {hasCustomerPhotos && photos.length > 1 ? (
              <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                {photos.map((photo, idx) => (
                  <button
                    key={`${photo.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setViewMode("customer");
                      setPhotoIdx(idx);
                    }}
                    className={`h-12 w-12 shrink-0 overflow-hidden rounded-[10px] border-2 transition-all ${
                      idx === safePhotoIdx && viewMode === "customer"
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

            {/* Structured Summary of Entered Inputs */}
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
