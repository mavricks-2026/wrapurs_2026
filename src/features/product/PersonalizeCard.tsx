"use client";

import { useRef } from "react";
import type { LedColor } from "@/config/product-details";
import type { ProductCustomizationConfig } from "@/config/personalization";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import {
  detectMockupVariant,
  ProductMockupPreview,
} from "./ProductMockupPreview";

export type UploadedCustomerPhoto = {
  url: string;
  name: string;
};

/**
 * PersonalizeCard — dynamically renders only the customer personalization
 * inputs configured by the Admin for this product (photo upload(s), name/text,
 * music/song link or audio clip, LED colour swatches, and layout notes).
 */
export function PersonalizeCard({
  productSlug = "",
  productTitle = "",
  productImage = "/images/shop/hero.jpg",
  config,
  photos,
  uploadingPhoto,
  onUploadPhotos,
  onRemovePhoto,
  name,
  onNameChange,
  musicText,
  onMusicTextChange,
  audioUrl,
  audioName,
  uploadingAudio,
  onUploadAudio,
  onRemoveAudio,
  ledColors,
  ledColor,
  onLedColorChange,
  notes,
  onNotesChange,
  validationError,
  onPreview,
}: {
  productSlug?: string;
  productTitle?: string;
  productImage?: string;
  config: ProductCustomizationConfig;
  photos: UploadedCustomerPhoto[];
  uploadingPhoto?: boolean;
  onUploadPhotos: (files: FileList) => void;
  onRemovePhoto: (url: string) => void;
  name: string;
  onNameChange: (value: string) => void;
  musicText: string;
  onMusicTextChange: (value: string) => void;
  audioUrl?: string;
  audioName?: string;
  uploadingAudio?: boolean;
  onUploadAudio: (file: File) => void;
  onRemoveAudio: () => void;
  ledColors?: LedColor[];
  ledColor?: string;
  onLedColorChange: (name: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  validationError?: string | null;
  onPreview: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLInputElement>(null);

  let step = 0;
  const nextStep = () => {
    step += 1;
    return step;
  };

  const photoStep = config.photo.enabled ? nextStep() : 0;
  const textStep = config.text.enabled ? nextStep() : 0;
  const musicStep = config.music.enabled ? nextStep() : 0;
  const ledStep = ledColors?.length ? nextStep() : 0;
  const notesStep = config.notes.enabled ? nextStep() : 0;

  const canAddMorePhotos = photos.length < config.photo.maxFiles;

  return (
    <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 shadow-soft sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h2 className="flex items-center gap-2 font-body text-[17px] font-bold text-plum">
          <Icon name="auto_fix_high" className="text-[22px] text-brand" />
          Personalize Your Keepsake
        </h2>
        <span className="font-body text-[12px] font-semibold text-brand">Step 1 of 2</span>
      </div>

      {validationError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[14px] border border-red-200 bg-red-50 px-3.5 py-2.5 font-body text-[13px] font-semibold text-red-700"
        >
          <Icon name="error_outline" className="shrink-0 text-[18px]" />
          <span>{validationError}</span>
        </div>
      ) : null}

      {/* Photo Upload (single or multi-photo) */}
      {config.photo.enabled ? (
        <div className="flex flex-col gap-2">
          <label className="flex flex-wrap items-center justify-between gap-1 font-body text-[14px] font-bold text-plum">
            <span>
              {photoStep}. {config.photo.label}{" "}
              {config.photo.required ? <span className="text-brand">*</span> : null}
            </span>
            <span className="text-[12px] font-normal text-plum-muted">
              {config.photo.maxFiles > 1
                ? `${photos.length} / ${config.photo.maxFiles} uploaded`
                : config.photo.hint}
            </span>
          </label>

          {photos.length > 0 ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {photos.map((photo, idx) => (
                <div
                  key={`${photo.url}-${idx}`}
                  className="group relative aspect-square overflow-hidden rounded-[12px] border border-line bg-surface"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={photo.name || `Uploaded photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${photo.name}`}
                    onClick={() => onRemovePhoto(photo.url)}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-plum/80 text-white shadow-sm transition-colors hover:bg-red-600"
                  >
                    <Icon name="close" className="text-[14px]" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {canAddMorePhotos ? (
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] bg-surface px-4 py-5 text-center transition-colors hover:bg-section disabled:cursor-wait disabled:opacity-70"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-section text-brand">
                <Icon name="cloud_upload" className="text-[24px]" />
              </span>
              <span className="font-body text-[14px] font-semibold text-plum">
                {uploadingPhoto ? (
                  "Uploading your photo(s)…"
                ) : (
                  <>
                    Click to browse{" "}
                    <span className="font-normal text-plum-muted">
                      {config.photo.maxFiles > 1
                        ? `or select up to ${config.photo.maxFiles - photos.length} more photos`
                        : "your photo"}
                    </span>
                  </>
                )}
              </span>
              <span className="font-body text-[12px] text-plum-muted">{config.photo.hint}</span>
            </button>
          ) : null}

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
            multiple={config.photo.maxFiles > 1}
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                onUploadPhotos(e.target.files);
                e.target.value = "";
              }
            }}
          />
        </div>
      ) : null}

      {/* Name / Engraved Text */}
      {config.text.enabled ? (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="gift-name"
            className="flex flex-wrap items-center justify-between gap-1 font-body text-[14px] font-bold text-plum"
          >
            <span>
              {textStep}. {config.text.label}{" "}
              {config.text.required ? <span className="text-brand">*</span> : null}
            </span>
            <span className="text-[12px] font-normal text-plum-muted">
              {name.length} / {config.text.maxLength} chars
            </span>
          </label>
          <div className="relative flex items-center">
            <input
              id="gift-name"
              type="text"
              value={name}
              maxLength={config.text.maxLength}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder={config.text.placeholder}
              className="w-full rounded-[14px] border border-line bg-white px-4 py-3 pr-11 font-body text-[15px] text-plum shadow-soft outline-none transition-all placeholder:text-plum-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            <Icon
              name="edit"
              className="pointer-events-none absolute right-4 text-[19px] text-plum-muted"
            />
          </div>
        </div>
      ) : null}

      {/* Music / Song Choice + Optional Audio Clip */}
      {config.music.enabled ? (
        <div className="flex flex-col gap-2">
          <label
            htmlFor="gift-music"
            className="flex flex-wrap items-center justify-between gap-1 font-body text-[14px] font-bold text-plum"
          >
            <span>
              {musicStep}. {config.music.label}{" "}
              {config.music.required ? <span className="text-brand">*</span> : null}
            </span>
            <span className="text-[12px] font-normal text-plum-muted">
              Spotify, YouTube, or song name
            </span>
          </label>
          <div className="relative flex items-center">
            <input
              id="gift-music"
              type="text"
              value={musicText}
              maxLength={240}
              onChange={(e) => onMusicTextChange(e.target.value)}
              placeholder={config.music.placeholder}
              className="w-full rounded-[14px] border border-line bg-white px-4 py-3 pr-11 font-body text-[15px] text-plum shadow-soft outline-none transition-all placeholder:text-plum-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            <Icon
              name="music_note"
              className="pointer-events-none absolute right-4 text-[19px] text-brand"
            />
          </div>

          {config.music.allowAudioUpload ? (
            <div className="flex flex-col gap-2 rounded-[14px] bg-surface p-3">
              {audioUrl ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-body text-[12.5px] font-bold text-plum">
                      Uploaded audio: {audioName || "Audio clip"}
                    </p>
                    <audio controls src={audioUrl} className="mt-1.5 h-8 w-full max-w-xs" />
                  </div>
                  <button
                    type="button"
                    onClick={onRemoveAudio}
                    className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-red-600 hover:border-red-400"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-body text-[12.5px] text-plum-muted">
                    Or attach your own song / voice recording (MP3, M4A, WAV)
                  </span>
                  <button
                    type="button"
                    disabled={uploadingAudio}
                    onClick={() => audioRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand bg-white px-3.5 py-1.5 font-body text-[12px] font-semibold text-brand transition-colors hover:bg-section disabled:opacity-60"
                  >
                    <Icon name="graphic_eq" className="text-[16px]" />
                    {uploadingAudio ? "Uploading audio…" : "Upload Audio Clip"}
                  </button>
                </div>
              )}
              <input
                ref={audioRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/mp4,audio/m4a,audio/wav,audio/ogg,audio/aac"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onUploadAudio(file);
                    e.target.value = "";
                  }
                }}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* LED colour (when available for lamp items) */}
      {ledColors?.length ? (
        <div className="flex flex-col gap-1.5">
          <span className="font-body text-[14px] font-bold text-plum">
            {ledStep}. Select LED Base Illumination
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {ledColors.map((color) => {
              const isActive = color.name === ledColor;
              return (
                <button
                  key={color.name}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onLedColorChange(color.name)}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3.5 py-2 font-body text-[13px] font-semibold transition-all",
                    isActive
                      ? "border-2 border-brand bg-section text-plum"
                      : "border border-line bg-surface text-plum hover:bg-section",
                  )}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full shadow-sm"
                    style={{ backgroundColor: color.hex }}
                  />
                  {color.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Special notes */}
      {config.notes.enabled ? (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="gift-notes"
            className="flex flex-wrap items-center justify-between gap-1 font-body text-[14px] font-bold text-plum"
          >
            <span>
              {notesStep}. {config.notes.label}
            </span>
            <span className="text-[12px] font-normal text-plum-muted">Optional</span>
          </label>
          <input
            id="gift-notes"
            type="text"
            value={notes}
            maxLength={300}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="e.g. keep the whole face in frame, names at the bottom"
            className="w-full rounded-[14px] border border-line bg-white px-4 py-3 font-body text-[15px] text-plum shadow-soft outline-none transition-all placeholder:text-plum-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </div>
      ) : null}

      {config.photo.enabled || config.text.enabled || config.music.enabled ? (
        <>
          {photos.length > 0 || name.trim().length > 0 || musicText.trim().length > 0 ? (
            <div className="flex flex-col gap-2 rounded-[16px] border border-brand/25 bg-surface/60 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold uppercase tracking-wide text-brand-dark">
                  ✨ Live Preview
                </span>
                <button
                  type="button"
                  onClick={onPreview}
                  className="text-[12px] font-bold text-brand hover:underline"
                >
                  Zoom &amp; Adjust Frame ↗
                </button>
              </div>
              <ProductMockupPreview
                compact
                variant={detectMockupVariant(productSlug, productTitle, config)}
                photoUrl={photos[0]?.url}
                productImage={productImage}
                name={name}
                musicText={musicText}
                audioUrl={audioUrl}
                ledHex={ledColors?.find((c) => c.name === ledColor)?.hex}
              />
            </div>
          ) : null}

          <button
            type="button"
            onClick={onPreview}
            className="flex w-full items-center justify-center gap-2 rounded-[14px] border border-line bg-section py-3 font-body text-[14px] font-semibold text-brand-dark transition-colors hover:bg-line"
          >
            <Icon name="visibility" className="text-[20px]" />
            Open Interactive Frame Preview
          </button>
        </>
      ) : null}
    </div>
  );
}
