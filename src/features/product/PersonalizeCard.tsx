"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LedColor } from "@/config/product-details";
import { animationConfig } from "@/config/motion";
import {
  GIFT_WRAP_PRICE_INR,
  type CustomizationField,
  type ProductCustomizationConfig,
} from "@/config/personalization";
import type { GiftWrapOption } from "@/lib/gift-wrap";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export type UploadedCustomerPhoto = {
  url: string;
  name: string;
};

const DEFAULT_PHOTO_INFO =
  "Max file size: 10 MB · Permitted file types: jpg, jpeg, png, webp, heic";

function FieldInfoTooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={text}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-plum-muted/80 text-[11px] font-bold text-white transition-colors hover:bg-brand"
      >
        i
      </button>
      <AnimatePresence>
        {open ? (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.16, ease: animationConfig.ease.out }}
            className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-56 -translate-x-1/2 rounded-[10px] bg-plum px-3 py-2 text-center font-body text-[11.5px] font-medium leading-snug text-white shadow-card"
          >
            {text}
            <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-plum" />
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}

function CustomPhotoDropzone({
  field,
  uploaded,
  uploading,
  onUpload,
  onRemove,
}: {
  field: CustomizationField;
  uploaded?: UploadedCustomerPhoto;
  uploading: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5 font-body text-[13.5px] font-bold uppercase tracking-[0.04em] text-plum">
        <span>{field.label}</span>
        {field.required ? <span className="text-red-500">*</span> : null}
        <FieldInfoTooltip text={field.info || DEFAULT_PHOTO_INFO} />
      </div>

      {uploaded ? (
        <div className="flex items-center justify-between gap-3 rounded-[14px] border border-brand/35 bg-section/50 p-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={uploaded.url}
              alt={uploaded.name || field.label}
              className="h-14 w-14 shrink-0 rounded-[10px] border border-line bg-white object-cover"
            />
            <div className="min-w-0">
              <p className="truncate font-body text-[13px] font-semibold text-plum">
                {uploaded.name || "Uploaded photo"}
              </p>
              <p className="font-body text-[11.5px] font-semibold text-emerald-700">
                ✓ Uploaded successfully
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-line bg-white px-3 py-1 font-body text-[12px] font-semibold text-plum hover:border-brand hover:text-brand"
            >
              Change
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={onRemove}
              aria-label={`Remove ${field.label}`}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-plum-muted hover:border-red-300 hover:bg-red-50 hover:text-red-600"
            >
              <Icon name="close" className="text-[15px]" />
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file && !uploading) onUpload(file);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed px-4 py-5 text-center transition-colors",
            dragging
              ? "border-brand bg-section"
              : "border-line bg-surface/60 hover:border-brand hover:bg-section/60",
            uploading && "cursor-wait opacity-70",
          )}
        >
          <span className="rounded-[8px] border border-brand/25 bg-brand/10 px-3.5 py-1.5 font-body text-[13px] font-semibold text-brand-dark">
            {uploading ? "Uploading…" : "Choose file"}
          </span>
          <span className="font-body text-[12.5px] text-plum-muted">
            or drop file to upload
          </span>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/**
 * PersonalizeCard — dynamically renders only the customer personalization
 * inputs configured by the Admin for this product (photo upload(s), name/text,
 * music/song link or audio clip, LED colour swatches, and layout notes).
 */
export function PersonalizeCard({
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
  customPhotos = {},
  customTexts = {},
  uploadingFieldId = null,
  onUploadFieldPhoto,
  onRemoveFieldPhoto,
  onCustomTextChange,
  giftWrap = false,
  giftWrapPrice: giftWrapPriceProp,
  giftWrapOptions = [],
  giftWrapStyle = "",
  onGiftWrapChange,
  onGiftWrapStyleChange,
  giftMessageEnabled = false,
  onGiftMessageToggle,
  giftMessage = "",
  onGiftMessageChange,
  validationError,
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
  customPhotos?: Record<string, UploadedCustomerPhoto>;
  customTexts?: Record<string, string>;
  uploadingFieldId?: string | null;
  onUploadFieldPhoto?: (fieldId: string, file: File) => void;
  onRemoveFieldPhoto?: (fieldId: string) => void;
  onCustomTextChange?: (fieldId: string, value: string) => void;
  giftWrap?: boolean;
  giftWrapPrice?: number;
  giftWrapOptions?: GiftWrapOption[];
  giftWrapStyle?: string;
  onGiftWrapChange?: (enabled: boolean) => void;
  onGiftWrapStyleChange?: (styleName: string) => void;
  giftMessageEnabled?: boolean;
  onGiftMessageToggle?: (enabled: boolean) => void;
  giftMessage?: string;
  onGiftMessageChange?: (value: string) => void;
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

  const customFields = config.fields ?? [];
  const showGiftWrap = config.giftWrap?.enabled ?? true;
  const giftWrapPrice =
    giftWrapPriceProp ?? config.giftWrap?.priceInr ?? GIFT_WRAP_PRICE_INR;
  const showGiftMessage = config.giftMessage?.enabled ?? true;

  const hasAnyInputField =
    customFields.length > 0 ||
    config.photo.enabled ||
    config.text.enabled ||
    config.music.enabled ||
    Boolean(ledColors?.length) ||
    config.notes.enabled;
  const requirements = (config.requirements ?? []).filter((r) => r.trim().length > 0);
  const canAddMorePhotos = photos.length < config.photo.maxFiles;

  return (
    <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 shadow-soft sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h2 className="flex items-center gap-2 font-body text-[17px] font-bold text-plum">
          <Icon name="auto_fix_high" className="text-[22px] text-brand" />
          {hasAnyInputField ? "Personalize Your Keepsake" : "Product Requirements"}
        </h2>
        {hasAnyInputField ? (
          <span className="font-body text-[12px] font-semibold text-brand">Step 1 of 2</span>
        ) : null}
      </div>

      {requirements.length > 0 ? (
        <div className="rounded-[16px] border border-brand/25 bg-section/80 p-3.5">
          <p className="mb-2 flex items-center gap-1.5 font-mono text-[12px] font-bold uppercase tracking-[0.12em] text-brand-dark">
            <Icon name="checklist" className="text-[16px] text-brand" />
            REQUIREMENTS:
          </p>
          <ol className="flex flex-col gap-1.5 font-body text-[13.5px] font-semibold text-plum">
            {requirements.map((item, idx) => (
              <li key={`${idx}-${item}`} className="flex items-start gap-2">
                <span className="shrink-0 font-mono text-[13px] font-bold text-brand-dark">
                  {idx + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {validationError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[14px] border border-red-200 bg-red-50 px-3.5 py-2.5 font-body text-[13px] font-semibold text-red-700"
        >
          <Icon name="error_outline" className="shrink-0 text-[18px]" />
          <span>{validationError}</span>
        </div>
      ) : null}

      {/* Separate Custom Requirement Fields (e.g. Photo 1, Photo 2, Name 1, Name 2) */}
      {customFields.length > 0 ? (
        <div className="flex flex-col gap-3.5">
          {customFields.map((field) =>
            field.type === "photo" ? (
              <CustomPhotoDropzone
                key={field.id}
                field={field}
                uploaded={customPhotos[field.id]}
                uploading={uploadingFieldId === field.id}
                onUpload={(file) => onUploadFieldPhoto?.(field.id, file)}
                onRemove={() => onRemoveFieldPhoto?.(field.id)}
              />
            ) : (
              <div key={field.id} className="flex flex-col gap-1.5">
                <label
                  htmlFor={`custom-field-${field.id}`}
                  className="flex flex-wrap items-center gap-1.5 font-body text-[13.5px] font-bold uppercase tracking-[0.04em] text-plum"
                >
                  <span>{field.label}</span>
                  {field.required ? <span className="text-red-500">*</span> : null}
                  <FieldInfoTooltip
                    text={
                      field.info ||
                      `Enter up to ${field.maxLength ?? 40} characters for this engraving/print`
                    }
                  />
                </label>
                <input
                  id={`custom-field-${field.id}`}
                  type="text"
                  maxLength={field.maxLength ?? 40}
                  value={customTexts[field.id] ?? ""}
                  onChange={(e) => onCustomTextChange?.(field.id, e.target.value)}
                  placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                  className="w-full rounded-[12px] border border-line bg-white px-4 py-3 font-body text-[15px] text-plum shadow-soft outline-none transition-all placeholder:text-plum-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </div>
            ),
          )}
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

      {/* Gift Wrap (+ ₹30.00) & Gift Message Toggles */}
      {showGiftWrap || showGiftMessage ? (
        <div className="flex flex-col gap-3 border-t border-line/70 pt-3">
          <div className="flex flex-wrap items-center gap-6">
            {showGiftWrap ? (
              <div className="flex flex-col gap-1.5">
                <span className="font-body text-[13.5px] font-bold text-plum">
                  {giftWrapPrice > 0
                    ? `Gift Wrap (+ ₹${giftWrapPrice}.00)`
                    : "Gift Wrap (Free)"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={giftWrap}
                  onClick={() => onGiftWrapChange?.(!giftWrap)}
                  className="inline-flex w-fit items-center gap-2.5 text-left"
                >
                  <span
                    className={cn(
                      "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors",
                      giftWrap ? "bg-brand" : "bg-line",
                    )}
                  >
                    <span
                      className={cn(
                        "h-5 w-5 rounded-full bg-white shadow transition-transform",
                        giftWrap ? "translate-x-5" : "translate-x-0",
                      )}
                    />
                  </span>
                  <span
                    className={cn(
                      "font-body text-[13.5px] font-semibold",
                      giftWrap ? "text-brand-dark" : "text-plum-muted",
                    )}
                  >
                    {giftWrap ? "Yes" : "No"}
                  </span>
                </button>
              </div>
            ) : null}

            {showGiftMessage ? (
              <div className="flex flex-col gap-1.5">
                <span className="font-body text-[13.5px] font-bold text-plum">
                  Gift Message
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={giftMessageEnabled}
                  onClick={() => onGiftMessageToggle?.(!giftMessageEnabled)}
                  className="inline-flex w-fit items-center gap-2.5 text-left"
                >
                  <span
                    className={cn(
                      "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors",
                      giftMessageEnabled ? "bg-brand" : "bg-line",
                    )}
                  >
                    <span
                      className={cn(
                        "h-5 w-5 rounded-full bg-white shadow transition-transform",
                        giftMessageEnabled ? "translate-x-5" : "translate-x-0",
                      )}
                    />
                  </span>
                  <span
                    className={cn(
                      "font-body text-[13.5px] font-semibold",
                      giftMessageEnabled ? "text-brand-dark" : "text-plum-muted",
                    )}
                  >
                    {giftMessageEnabled ? "Yes" : "No"}
                  </span>
                </button>
              </div>
            ) : null}
          </div>

          <AnimatePresence initial={false}>
            {showGiftWrap && giftWrap && giftWrapOptions.length > 0 ? (
              <motion.div
                key="gift-wrap-picker"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: animationConfig.duration.fast, ease: animationConfig.ease.out }}
                className="overflow-hidden"
              >
                <div className="rounded-[14px] border border-brand/25 bg-section/60 p-3">
                  <p className="mb-2 font-body text-[12.5px] font-bold text-plum">
                    Choose Gift Paper Design / Color:
                    {giftWrapStyle ? (
                      <span className="ml-1.5 text-brand-dark">{giftWrapStyle}</span>
                    ) : null}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {giftWrapOptions.map((opt) => {
                      const selected = giftWrapStyle === opt.name;
                      return (
                        <motion.button
                          key={opt.id}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => onGiftWrapStyleChange?.(opt.name)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-[12px] border px-3 py-2 text-left transition-all",
                            selected
                              ? "border-brand bg-white ring-1 ring-brand shadow-soft"
                              : "border-line bg-white/80 hover:border-brand/60 hover:bg-white",
                          )}
                        >
                          {opt.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={opt.imageUrl}
                              alt={opt.name}
                              className="h-9 w-9 shrink-0 rounded-[8px] border border-line object-cover"
                            />
                          ) : (
                            <span
                              className="h-6 w-6 shrink-0 rounded-full border border-black/15 shadow-sm"
                              style={{ backgroundColor: opt.colorHex }}
                            />
                          )}
                          <span className="truncate font-body text-[13px] font-semibold text-plum">
                            {opt.name}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {showGiftMessage && giftMessageEnabled ? (
              <motion.div
                key="gift-message-box"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: animationConfig.duration.fast, ease: animationConfig.ease.out }}
                className="overflow-hidden"
              >
                <textarea
                  rows={2}
                  maxLength={250}
                  value={giftMessage}
                  onChange={(e) => onGiftMessageChange?.(e.target.value)}
                  placeholder="Write your personalized gift card message…"
                  className="w-full rounded-[12px] border border-line bg-white px-3.5 py-2.5 font-body text-[14px] text-plum shadow-soft outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}
    </div>
  );
}
