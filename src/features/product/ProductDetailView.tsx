"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/config/catalog";
import type { ProductDetail } from "@/config/product-details";
import {
  computeFieldPriceDelta,
  DEFAULT_CUSTOMIZATION_CONFIG,
  evaluateFieldCondition,
  formatDynamicFieldDisplay,
  getDefaultValueForField,
  hasAnyCustomizationInput,
  isFieldValueFilled,
  parseRepeatableRows,
  parseStringArray,
  resolveEffectiveOptionGroups,
  validateDynamicField,
} from "@/config/personalization";
import { productTrustBadges } from "@/config/product-details";
import { motion } from "framer-motion";
import { AnimatedText, Reveal } from "@/components/motion";
import { Icon } from "@/components/ui/Icon";
import { StarRating } from "@/components/common/StarRating";
import { useCartStore } from "@/features/cart/useCartStore";
import { useWishlistStore } from "@/features/wishlist/useWishlistStore";
import { useMounted } from "@/hooks/useMounted";
import {
  useDeliverySettings,
  useGiftWrapSettings,
  useStoreWhatsApp,
} from "@/components/providers/DeliverySettingsProvider";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { checkPincodeDelivery, type PincodeCheckResult } from "@/lib/delivery";
import { cn, discountPercent, formatPrice } from "@/lib/utils";
import { ProductGallery } from "./ProductGallery";
import { PersonalizeCard, type UploadedCustomerPhoto } from "./PersonalizeCard";
import { PreviewModal } from "./PreviewModal";
import { StickyAddBar } from "./StickyAddBar";

const OFFER_ICONS = ["percent", "local_shipping", "redeem"];

/**
 * ProductDetailView — the top of the PDP: sticky gallery on the left, purchase
 * + personalization panel on the right, with the simulated-carving preview
 * modal and the sticky add bar.
 */
export function ProductDetailView({
  product,
  detail,
}: {
  product: Product;
  detail: ProductDetail;
}) {
  const router = useRouter();
  const add = useCartStore((s) => s.add);
  const mounted = useMounted();
  const inWishlist = useWishlistStore((s) => s.items.some((i) => i.id === product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);

  const config = product.customization ?? DEFAULT_CUSTOMIZATION_CONFIG;
  const customFields = config.fields ?? [];
  const optionGroups = resolveEffectiveOptionGroups(config);
  const hasInteractiveInputs =
    customFields.length > 0 ||
    config.photo.enabled ||
    config.text.enabled ||
    config.music.enabled ||
    config.notes.enabled ||
    Boolean(detail.ledColors?.length);
  const showPersonalize = hasAnyCustomizationInput(config) || Boolean(detail.ledColors?.length);

  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const group of optionGroups) {
      const firstAvailable =
        group.options.find((o) => o.inStock !== false)?.label ?? group.options[0]?.label ?? "";
      if (firstAvailable) initial[group.id] = firstAvailable;
    }
    return initial;
  });
  const [photos, setPhotos] = useState<UploadedCustomerPhoto[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [name, setName] = useState("");
  const [musicText, setMusicText] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [audioName, setAudioName] = useState("");
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [ledColor, setLedColor] = useState(detail.ledColors?.[0]?.name ?? "");
  const [notes, setNotes] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of customFields) {
      const def = getDefaultValueForField(field);
      if (def !== "") initial[field.id] = def;
    }
    return initial;
  });
  const delivery = useDeliverySettings();
  const giftWrapSettings = useGiftWrapSettings();
  const storeWhatsApp = useStoreWhatsApp();
  const effectiveGiftWrapPrice = config.giftWrap?.priceInr ?? giftWrapSettings.priceInr;
  const effectiveGiftWrapOptions =
    config.giftWrap?.options && config.giftWrap.options.length > 0
      ? config.giftWrap.options
      : giftWrapSettings.options;
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftWrapStyle, setGiftWrapStyle] = useState(effectiveGiftWrapOptions[0]?.name ?? "");
  const [giftMessageEnabled, setGiftMessageEnabled] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [copiedShare, setCopiedShare] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [pincode, setPincode] = useState("");
  const [deliveryResult, setDeliveryResult] = useState<PincodeCheckResult | null>(null);
  const [added, setAdded] = useState(false);

  function handleCheckPincode() {
    setDeliveryResult(checkPincodeDelivery(pincode, delivery));
  }

  const optionsAddon = optionGroups.reduce((sum, group) => {
    const chosenLabel = selectedOptions[group.id];
    const chosen = group.options.find((o) => o.label === chosenLabel);
    if (!chosen || chosen.inStock === false) return sum;
    return sum + (chosen.priceDeltaInr ?? 0);
  }, 0);
  const customFieldsAddon = customFields.reduce((sum, field) => {
    if (!evaluateFieldCondition(field, fieldValues, customFields)) return sum;
    return sum + computeFieldPriceDelta(field, fieldValues[field.id]);
  }, 0);
  const livePrice = product.price + optionsAddon + customFieldsAddon;
  const liveCompareAt = product.compareAt + optionsAddon + customFieldsAddon;

  const { rating, total } = detail.reviewSummary;
  const discount = discountPercent(livePrice, liveCompareAt);

  async function uploadCustomerPhotos(files: FileList) {
    const remaining = Math.max(0, config.photo.maxFiles - photos.length);
    const chosen = Array.from(files).slice(0, remaining);
    if (chosen.length === 0) return;

    setUploadingPhoto(true);
    setValidationError(null);
    const uploaded: UploadedCustomerPhoto[] = [];
    try {
      for (const file of chosen) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.url) {
          throw new Error(payload.message || "Could not upload photo. Please try a JPG/PNG under 10 MB.");
        }
        uploaded.push({ url: payload.url as string, name: file.name });
      }
      if (uploaded.length > 0) {
        setPhotos((prev) => [...prev, ...uploaded].slice(0, config.photo.maxFiles));
      }
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Could not upload photo. Please try again.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function uploadCustomerAudio(file: File) {
    setUploadingAudio(true);
    setValidationError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.url) {
        throw new Error(payload.message || "Could not upload audio clip. Please try MP3/M4A/WAV.");
      }
      setAudioUrl(payload.url as string);
      setAudioName(file.name);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Could not upload audio file.",
      );
    } finally {
      setUploadingAudio(false);
    }
  }

  function validatePersonalization(): boolean {
    if (uploadingPhoto || uploadingAudio) {
      setValidationError("Please wait a moment for your file upload to finish.");
      scrollToPersonalize();
      return false;
    }
    for (const field of customFields) {
      if (!evaluateFieldCondition(field, fieldValues, customFields)) continue;
      const err = validateDynamicField(field, fieldValues[field.id]);
      if (err) {
        setValidationError(err);
        scrollToPersonalize();
        return false;
      }
    }
    if (config.photo.enabled && config.photo.required && photos.length === 0) {
      setValidationError("Please upload at least 1 photo before adding to cart.");
      scrollToPersonalize();
      return false;
    }
    if (config.text.enabled && config.text.required && !name.trim()) {
      setValidationError(`Please enter "${config.text.label}" before continuing.`);
      scrollToPersonalize();
      return false;
    }
    if (config.music.enabled && config.music.required && !musicText.trim() && !audioUrl) {
      setValidationError("Please enter a song name / link or upload an audio clip.");
      scrollToPersonalize();
      return false;
    }
    setValidationError(null);
    return true;
  }

  function handleAdd(): boolean {
    if (!validatePersonalization()) return false;

    const customFieldEntries = customFields
      .filter((field) => evaluateFieldCondition(field, fieldValues, customFields))
      .map((field) => {
        const val = fieldValues[field.id] ?? "";
        if (!isFieldValueFilled(field, val)) return null;
        return {
          id: field.id,
          key: field.key,
          label: field.label,
          type: field.type,
          value: val,
          displayValue: formatDynamicFieldDisplay(field, val),
          showInPreview: field.showInPreview !== false,
          showInCart: field.showInCart !== false,
          showInOrderDetails: field.showInOrderDetails !== false,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

    const customPhotoUrls: string[] = [];
    for (const entry of customFieldEntries) {
      if (entry.type === "image_single" || entry.type === "image_cropper" || entry.type === "signature") {
        customPhotoUrls.push(entry.value);
      } else if (entry.type === "image_multi") {
        customPhotoUrls.push(...parseStringArray(entry.value));
      } else if (entry.type === "repeatable_group") {
        for (const row of parseRepeatableRows(entry.value)) {
          for (const v of Object.values(row)) {
            if (typeof v === "string" && (v.startsWith("/uploads/") || /^https?:\/\//i.test(v))) {
              customPhotoUrls.push(v);
            }
          }
        }
      }
    }
    const customTextSummary = customFieldEntries
      .filter((e) => e.type === "text" || e.type === "textarea")
      .map((e) => e.displayValue)
      .join(" · ");

    const photoUrls = [...customPhotoUrls, ...photos.map((p) => p.url)];
    const trimmedName = name.trim() || customTextSummary;
    const trimmedMusic = musicText.trim();
    const trimmedNotes = notes.trim();
    const trimmedGiftMessage = giftMessageEnabled ? giftMessage.trim() : "";
    const giftWrapEnabledForProduct = config.giftWrap?.enabled ?? true;
    const isGiftWrapped = giftWrapEnabledForProduct && giftWrap;
    const giftWrapAddon = isGiftWrapped ? effectiveGiftWrapPrice : 0;
    const selectedGiftWrapStyle =
      isGiftWrapped ? giftWrapStyle || effectiveGiftWrapOptions[0]?.name || "" : "";
    const finalPrice = livePrice + giftWrapAddon;
    const finalCompareAt = liveCompareAt + giftWrapAddon;
    const customFieldsSignature = customFieldEntries
      .map((e) => `${e.label}=${e.value}`)
      .join("|");

    const selectedOptionEntries = optionGroups
      .map((group) => {
        const label = selectedOptions[group.id];
        const choice = group.options.find((o) => o.label === label);
        if (!choice) return null;
        return {
          group: group.name,
          label: choice.label,
          ...(choice.imageUrl ? { imageUrl: choice.imageUrl } : {}),
        };
      })
      .filter(
        (entry): entry is { group: string; label: string; imageUrl?: string } => Boolean(entry),
      );

    const activeVariant =
      [...selectedOptionEntries.map((e) => `${e.group}: ${e.label}`), ledColor]
        .filter(Boolean)
        .join(" · ") || undefined;

    add({
      id: `${product.id}::${trimmedName}::${activeVariant ?? ""}::${trimmedMusic}::${audioUrl}::${photoUrls.join(",")}::${customFieldsSignature}::gw=${isGiftWrapped}:${selectedGiftWrapStyle}::gm=${trimmedGiftMessage}`,
      productId: product.id,
      slug: product.slug,
      title: product.title,
      price: finalPrice,
      compareAt: finalCompareAt,
      image: detail.gallery[0],
      qty,
      variant: activeVariant,
      personalization: {
        ...(photoUrls[0] ? { photo: photoUrls[0] } : {}),
        ...(photoUrls.length > 0 ? { photos: photoUrls.join("\n") } : {}),
        ...(trimmedName ? { name: trimmedName } : {}),
        ...(selectedOptionEntries.length > 0
          ? { selectedOptions: JSON.stringify(selectedOptionEntries) }
          : {}),
        ...(trimmedMusic ? { music: trimmedMusic } : {}),
        ...(audioUrl ? { audio: audioUrl } : {}),
        ...(ledColor ? { led: ledColor } : {}),
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        ...(customFieldEntries.length > 0
          ? { customFields: JSON.stringify(customFieldEntries) }
          : {}),
        ...(isGiftWrapped
          ? {
              giftWrap:
                giftWrapAddon > 0 ? `Yes (+ ₹${giftWrapAddon})` : "Yes (Free)",
            }
          : {}),
        ...(selectedGiftWrapStyle ? { giftWrapStyle: selectedGiftWrapStyle } : {}),
        ...(trimmedGiftMessage ? { giftMessage: trimmedGiftMessage } : {}),
      },
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
    return true;
  }

  function handleBuyNow() {
    if (handleAdd()) {
      router.push("/checkout");
    }
  }

  function scrollToPersonalize() {
    document.getElementById("personalize")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <>
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6">
          <ProductGallery
            images={detail.gallery}
            videoUrl={detail.videoUrl}
            title={product.title}
            badge={product.badge}
            active={activeImage}
            onSelect={setActiveImage}
            liked={mounted && inWishlist}
            onToggleLike={() => toggleWishlist(product)}
          />
        </div>

        {/* Purchase panel */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <AnimatedText
                as="h1"
                text={product.title}
                onView={false}
                className="font-display text-[34px] leading-tight text-plum sm:text-[40px]"
              />
              {product.badge ? (
                <span className="rounded-full bg-brand px-3 py-1 font-mono uppercase tracking-[0.12em] text-[12px] font-bold text-white shadow-soft">
                  {product.badge}
                </span>
              ) : null}
            </div>

            <Reveal delay={0.08}>
              <p className="mt-1.5 font-body text-[15px] text-plum-muted">
                {product.description}
              </p>
            </Reveal>

            <Reveal delay={0.12}>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                <StarRating rating={rating} allowHalf />
                <span className="font-body text-[14px] font-bold text-plum">
                  {rating.toFixed(1)}
                </span>
                <span className="font-body text-[14px] text-line">·</span>
                <span className="font-body text-[14px] text-plum-muted underline underline-offset-2">
                  {total.toLocaleString("en-IN")} verified ratings
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-section px-3 py-1 font-body text-[12px] font-semibold text-brand-dark">
                  <Icon
                    name={hasInteractiveInputs ? "auto_fix_high" : "featured_seasonal_and_gifts"}
                    className="text-[14px]"
                  />
                  {hasInteractiveInputs ? "Customizable Keepsake" : "Ready-to-Gift Keepsake"}
                </span>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.16}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-body text-[34px] font-bold leading-none text-brand-dark">
                {formatPrice(livePrice)}
              </span>
              {liveCompareAt > livePrice ? (
                <span className="font-body text-[16px] leading-none text-plum-muted line-through">
                  {formatPrice(liveCompareAt)}
                </span>
              ) : null}
              {discount > 0 ? (
                <span className="rounded-full bg-section px-2.5 py-1 font-body text-[12px] font-bold text-brand">
                  {discount}% OFF
                </span>
              ) : null}
              <span className="font-body text-[12px] text-plum-muted">
                Inclusive of all taxes
              </span>
            </div>
          </Reveal>

          {/* Offers */}
          <Reveal delay={0.2}>
            <div className="rounded-[18px] border border-line bg-section p-4">
              <p className="mb-2 flex items-center gap-1.5 font-body text-[13px] font-bold text-brand-dark">
                <Icon name="redeem" filled className="text-[16px]" />
                Boutique Offers &amp; Savings
              </p>
              <ul className="flex flex-col gap-1.5">
                {detail.offers.map((offer, i) => (
                  <li
                    key={offer}
                    className="flex items-start gap-2 font-body text-[13px] text-plum"
                  >
                    <Icon
                      name={OFFER_ICONS[i % OFFER_ICONS.length]}
                      className="mt-0.5 text-[15px] text-brand"
                    />
                    <span>{offer}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          {/* Share this product */}
          <Reveal delay={0.22}>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-line bg-white px-4 py-2.5 shadow-soft">
              <span className="font-display text-[17px] font-bold text-plum">
                Share this product
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Copy product link"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      void navigator.clipboard?.writeText(window.location.href);
                      setCopiedShare(true);
                      window.setTimeout(() => setCopiedShare(false), 1600);
                    }
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3 font-body text-[12.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                >
                  <Icon name={copiedShare ? "check" : "content_copy"} className="text-[16px]" />
                  <span>{copiedShare ? "Copied!" : "Copy"}</span>
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Check out ${product.title} on WrapUrs!`)}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on WhatsApp"
                  onClick={(e) => {
                    if (typeof window !== "undefined") {
                      e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(
                        `Check out ${product.title} on WrapUrs: ${window.location.href}`,
                      )}`;
                    }
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-surface text-emerald-600 transition-colors hover:border-emerald-400 hover:bg-emerald-50"
                >
                  <Icon name="chat" className="text-[18px]" />
                </a>
                <button
                  type="button"
                  aria-label="Share product"
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.share) {
                      void navigator
                        .share({ title: product.title, url: window.location.href })
                        .catch(() => {});
                    } else if (typeof window !== "undefined") {
                      void navigator.clipboard?.writeText(window.location.href);
                      setCopiedShare(true);
                      window.setTimeout(() => setCopiedShare(false), 1600);
                    }
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-surface text-brand transition-colors hover:border-brand hover:bg-section"
                >
                  <Icon name="share" className="text-[18px]" />
                </button>
              </div>
            </div>
          </Reveal>

          {/* Personalize */}
          {showPersonalize ? (
            <Reveal delay={0.24}>
              <div id="personalize" className="scroll-mt-28">
                <PersonalizeCard
                  productSlug={product.slug}
                  productTitle={product.title}
                  productImage={detail.previewImage}
                  config={config}
                  photos={photos}
                  uploadingPhoto={uploadingPhoto}
                  onUploadPhotos={uploadCustomerPhotos}
                  onRemovePhoto={(url) =>
                    setPhotos((prev) => prev.filter((item) => item.url !== url))
                  }
                  name={name}
                  onNameChange={(val) => {
                    setName(val);
                    if (validationError) setValidationError(null);
                  }}
                  musicText={musicText}
                  onMusicTextChange={(val) => {
                    setMusicText(val);
                    if (validationError) setValidationError(null);
                  }}
                  audioUrl={audioUrl}
                  audioName={audioName}
                  uploadingAudio={uploadingAudio}
                  onUploadAudio={uploadCustomerAudio}
                  onRemoveAudio={() => {
                    setAudioUrl("");
                    setAudioName("");
                  }}
                  ledColors={detail.ledColors}
                  ledColor={ledColor}
                  onLedColorChange={setLedColor}
                  notes={notes}
                  onNotesChange={setNotes}
                  fieldValues={fieldValues}
                  onFieldValueChange={(fieldId, val) => {
                    setFieldValues((prev) => ({ ...prev, [fieldId]: val }));
                    if (validationError) setValidationError(null);
                  }}
                  giftWrap={giftWrap}
                  giftWrapPrice={effectiveGiftWrapPrice}
                  giftWrapOptions={effectiveGiftWrapOptions}
                  giftWrapStyle={giftWrapStyle}
                  onGiftWrapChange={(next) => {
                    setGiftWrap(next);
                    if (next && !giftWrapStyle && effectiveGiftWrapOptions[0]) {
                      setGiftWrapStyle(effectiveGiftWrapOptions[0].name);
                    }
                  }}
                  onGiftWrapStyleChange={setGiftWrapStyle}
                  giftMessageEnabled={giftMessageEnabled}
                  onGiftMessageToggle={setGiftMessageEnabled}
                  giftMessage={giftMessage}
                  onGiftMessageChange={setGiftMessage}
                  validationError={validationError}
                  onPreview={() => setPreviewing(true)}
                />
              </div>
            </Reveal>
          ) : null}

          {/* Dynamic Admin-Configured Option Groups (Colors, Uploaded Designs, Sizes, Lights, Custom Options) */}
          {optionGroups.some((g) => g.options.length > 0) ? (
            <Reveal delay={0.26}>
              <div className="flex flex-col gap-3.5">
                {optionGroups.map((group) => {
                  if (group.options.length === 0) return null;
                  const activeLabel = selectedOptions[group.id] ?? "";
                  const activeChoice = group.options.find((o) => o.label === activeLabel);

                  if (group.style === "swatch") {
                    return (
                      <div key={group.id} className="flex flex-col gap-2">
                        <span className="font-body text-[14px] text-plum">
                          <span className="font-semibold text-plum-muted">{group.name}:</span>{" "}
                          <span className="font-bold text-plum">{activeLabel}</span>
                          {activeChoice &&
                          activeChoice.inStock !== false &&
                          (activeChoice.priceDeltaInr ?? 0) > 0 ? (
                            <span className="ml-1.5 text-[12.5px] font-semibold text-brand-dark">
                              (+₹{activeChoice.priceDeltaInr})
                            </span>
                          ) : null}
                        </span>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {group.options.map((opt) => {
                            const available = opt.inStock !== false;
                            const isSelected = opt.label === activeLabel;
                            const delta = opt.priceDeltaInr ?? 0;
                            const titleText = `${opt.label}${delta > 0 ? ` (+₹${delta})` : ""}${available ? "" : " (Out of stock)"}`;

                            if (opt.imageUrl || opt.colorHex) {
                              return (
                                <motion.button
                                  key={opt.id}
                                  type="button"
                                  disabled={!available}
                                  whileTap={available ? { scale: 0.9 } : undefined}
                                  animate={isSelected && available ? { scale: 1.06 } : { scale: 1 }}
                                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                                  aria-label={titleText}
                                  title={titleText}
                                  onClick={() =>
                                    setSelectedOptions((prev) => ({
                                      ...prev,
                                      [group.id]: opt.label,
                                    }))
                                  }
                                  className={cn(
                                    "relative overflow-hidden border transition-shadow",
                                    opt.imageUrl ? "h-11 w-11 rounded-[12px]" : "h-9 w-9 rounded-full",
                                    opt.colorHex?.toLowerCase() === "#ffffff"
                                      ? "border-line"
                                      : "border-black/15",
                                    isSelected && available
                                      ? "ring-2 ring-plum ring-offset-2"
                                      : available
                                        ? "hover:ring-2 hover:ring-brand/40 hover:ring-offset-1"
                                        : "cursor-not-allowed opacity-60",
                                  )}
                                  style={
                                    !opt.imageUrl && opt.colorHex
                                      ? { backgroundColor: opt.colorHex }
                                      : undefined
                                  }
                                >
                                  {opt.imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={opt.imageUrl}
                                      alt={opt.label}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : null}
                                  {!available ? (
                                    <span
                                      aria-hidden
                                      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/40"
                                    >
                                      <span className="h-[1.5px] w-7 -rotate-45 bg-plum" />
                                    </span>
                                  ) : null}
                                </motion.button>
                              );
                            }

                            return (
                              <motion.button
                                key={opt.id}
                                type="button"
                                disabled={!available}
                                whileTap={available ? { scale: 0.96 } : undefined}
                                onClick={() =>
                                  setSelectedOptions((prev) => ({
                                    ...prev,
                                    [group.id]: opt.label,
                                  }))
                                }
                                className={cn(
                                  "rounded-full border px-3.5 py-1.5 font-body text-[13px] font-semibold transition-all",
                                  isSelected && available
                                    ? "border-plum bg-plum text-white shadow-soft"
                                    : available
                                      ? "border-line bg-white text-plum hover:border-brand"
                                      : "cursor-not-allowed border-line bg-surface text-plum-muted/60 line-through",
                                )}
                              >
                                <span>{opt.label}</span>
                                {delta > 0 ? (
                                  <span
                                    className={cn(
                                      "ml-1 text-[11.5px]",
                                      isSelected ? "text-white/85" : "text-plum-muted",
                                    )}
                                  >
                                    (+₹{delta})
                                  </span>
                                ) : null}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={group.id}
                      className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3"
                    >
                      <span className="shrink-0 pt-2 font-body text-[14px] font-bold text-plum">
                        {group.name}:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {group.options.map((opt) => {
                          const available = opt.inStock !== false;
                          const isSelected = opt.label === activeLabel;
                          const delta = opt.priceDeltaInr ?? 0;
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              disabled={!available}
                              whileTap={available ? { scale: 0.96 } : undefined}
                              onClick={() =>
                                setSelectedOptions((prev) => ({
                                  ...prev,
                                  [group.id]: opt.label,
                                }))
                              }
                              className={cn(
                                "inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 font-body text-[13.5px] font-semibold transition-all",
                                isSelected && available
                                  ? "border-plum bg-plum text-white shadow-soft"
                                  : available
                                    ? "border-line bg-white text-plum hover:border-brand hover:text-brand-dark"
                                    : "cursor-not-allowed border-line bg-surface text-plum-muted/60 line-through",
                              )}
                            >
                              {opt.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={opt.imageUrl}
                                  alt=""
                                  className="h-5 w-5 shrink-0 rounded object-cover"
                                />
                              ) : opt.colorHex ? (
                                <span
                                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                                  style={{ backgroundColor: opt.colorHex }}
                                />
                              ) : null}
                              <span>{opt.label}</span>
                              {delta > 0 ? (
                                <span
                                  className={cn(
                                    "text-[12px]",
                                    isSelected ? "text-white/85" : "text-plum-muted",
                                  )}
                                >
                                  (+₹{delta})
                                </span>
                              ) : null}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Reveal>
          ) : null}

          {/* Quantity + delivery */}
          <Reveal delay={0.28}>
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="font-body text-[13px] font-bold text-plum">Quantity</span>
                <div className="inline-flex items-center rounded-[12px] border border-line bg-white shadow-soft">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-l-[12px] text-plum transition-colors hover:text-brand"
                  >
                    <Icon name="remove" className="text-[18px]" />
                  </button>
                  <span className="w-10 text-center font-body text-[15px] font-bold text-plum">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-r-[12px] text-plum transition-colors hover:text-brand"
                  >
                    <Icon name="add" className="text-[18px]" />
                  </button>
                </div>
              </div>

              <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
                <label htmlFor="pincode" className="font-body text-[13px] font-bold text-plum">
                  Estimated Delivery Date
                </label>
                <div className="flex gap-2">
                  <input
                    id="pincode"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
                      if (deliveryResult) setDeliveryResult(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCheckPincode();
                      }
                    }}
                    aria-invalid={
                      deliveryResult?.status === "invalid" || deliveryResult?.status === "unavailable"
                    }
                    placeholder="Enter 6-digit Pincode"
                    className="w-full rounded-[12px] border border-line bg-white px-4 py-3 font-body text-[15px] text-plum shadow-soft outline-none transition-all placeholder:text-plum-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                  <button
                    type="button"
                    onClick={handleCheckPincode}
                    className="shrink-0 rounded-[12px] border border-brand px-4 py-3 font-body text-[14px] font-semibold text-brand transition-colors hover:bg-section"
                  >
                    Check
                  </button>
                </div>
              </div>
            </div>

            {deliveryResult?.status === "available" ? (
              <p className="mt-2.5 flex items-center gap-1.5 font-body text-[13px] text-plum">
                <Icon name="local_shipping" className="text-[16px] text-brand" />
                <span>
                  Delivery to{" "}
                  <span className="font-semibold">
                    {deliveryResult.region} ({deliveryResult.pincode})
                  </span>{" "}
                  expected by{" "}
                  <span className="font-semibold text-brand-dark">
                    {deliveryResult.estimatedDate}
                  </span>{" "}
                  · {deliveryResult.shippingNote}
                </span>
              </p>
            ) : deliveryResult ? (
              <p
                role="alert"
                className="mt-2.5 flex items-center gap-1.5 font-body text-[13px] font-medium text-red-600"
              >
                <Icon name="error" className="text-[16px]" />
                <span>{deliveryResult.message}</span>
              </p>
            ) : null}
          </Reveal>

          {/* CTAs */}
          <Reveal delay={0.32}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-brand bg-white px-6 py-3.5 font-mono uppercase tracking-[0.12em] text-[13px] font-medium text-brand transition-colors hover:bg-section"
              >
                <Icon name={added ? "check" : "shopping_bag"} className="text-[19px]" />
                {added ? "Added to Cart ✓" : "Add to Cart"}
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 font-mono uppercase tracking-[0.12em] text-[15px] font-semibold text-white shadow-soft transition-colors hover:bg-brand-dark"
              >
                <Icon name="flash_on" className="text-[19px]" />
                Buy It Now
              </button>
            </div>
            {(config.whatsappBooking?.enabled ?? true) ? (
              <a
                href={(() => {
                  const digits = storeWhatsApp.replace(/\D/g, "") || "919043369943";
                  const chosenOpts = optionGroups
                    .map((g) => (selectedOptions[g.id] ? `${g.name}: ${selectedOptions[g.id]}` : null))
                    .filter(Boolean)
                    .join(", ");
                  const lines = [
                    `Hi! I want to book: *${product.title}* (${formatPrice(livePrice)})`,
                    chosenOpts ? `Options: ${chosenOpts}` : null,
                    giftWrap ? `Gift Wrap: Yes${giftWrapStyle ? ` (${giftWrapStyle})` : ""}` : null,
                    typeof window !== "undefined" ? `Link: ${window.location.href}` : null,
                  ]
                    .filter(Boolean)
                    .join("\n");
                  return `https://wa.me/${digits}?text=${encodeURIComponent(lines)}`;
                })()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-emerald-600 bg-emerald-600 px-6 py-3 font-mono uppercase tracking-[0.12em] text-[13.5px] font-semibold text-white shadow-soft transition-colors hover:bg-emerald-700"
              >
                <WhatsAppIcon className="h-[19px] w-[19px]" />
                {config.whatsappBooking?.label || "Book Now on WhatsApp"}
              </a>
            ) : null}
          </Reveal>

          {/* Trust badges */}
          <Reveal delay={0.36}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {productTrustBadges.map((badge) => (
                <div
                  key={badge.label}
                  className="flex flex-col items-center gap-1 rounded-[16px] border border-line bg-white p-3 text-center shadow-soft"
                >
                  <Icon name={badge.icon} className="text-[22px] text-brand" />
                  <span className="font-body text-[12px] font-bold text-plum">{badge.label}</span>
                  <span className="font-body text-[11px] text-plum-muted">{badge.sub}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>

      <PreviewModal
        open={previewing}
        onClose={() => setPreviewing(false)}
        productSlug={product.slug}
        productTitle={product.title}
        image={detail.previewImage}
        config={config}
        photos={
          photos.length > 0
            ? photos
            : customFields
                .filter(
                  (f) =>
                    f.showInPreview !== false &&
                    (f.type === "image_single" || f.type === "image_cropper") &&
                    Boolean(fieldValues[f.id]),
                )
                .map((f) => ({ url: fieldValues[f.id], name: f.label }))
        }
        name={
          name ||
          customFields
            .filter((f) => f.showInPreview !== false && (f.type === "text" || f.type === "textarea"))
            .map((f) => fieldValues[f.id])
            .filter(Boolean)
            .join(" · ")
        }
        musicText={musicText}
        audioUrl={audioUrl}
        ledColor={ledColor}
        ledHex={detail.ledColors?.find((c) => c.name === ledColor)?.hex}
        notes={notes}
      />

      <StickyAddBar
        title={product.title}
        image={detail.gallery[0]}
        price={livePrice}
        compareAt={liveCompareAt}
        added={added}
        onEdit={scrollToPersonalize}
        onAdd={handleAdd}
        onBuy={handleBuyNow}
      />
    </>
  );
}
