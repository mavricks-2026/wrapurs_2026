import { cartContent } from "@/config/cart";
import {
  computeFieldPriceDelta,
  evaluateFieldCondition,
  parseSelectedOptions,
  resolveEffectiveOptionGroups,
  validateDynamicField,
} from "@/config/personalization";
import { getPaymentMethod, type PaymentMethodId } from "@/config/payments";
import { resolveProductForPricing } from "@/services/product.service";
import { getSiteSettings } from "@/services/settings.service";
import { site } from "@/config/site";
import { validateAndCalculateCoupon } from "@/services/coupon.service";

/**
 * pricing.service.ts — the ONE trusted, server-side price calculator.
 *
 * The browser sends only product slugs and quantities; every price, discount,
 * coupon and total is recomputed here from the server-owned catalogue and the
 * shared pricing configuration. A tampered client therefore cannot change what
 * is charged.
 *
 * Products resolve static-catalogue-first, then ACTIVE database rows — exactly
 * matching the storefront's slug resolution. DRAFT, ARCHIVED, missing or
 * invalid products are rejected. If the database is required and the read
 * fails, pricing fails CLOSED (`error: "unavailable"`): the order is refused
 * rather than charged an incorrect or fallback price.
 */

const MAX_LINES = 50;
const MAX_QTY_PER_LINE = 99;
const MAX_TOTAL_QTY = 200;

export type RawLine = {
  slug: string;
  qty: number;
  variant?: string;
  personalization?: Record<string, string> | null;
};

export type PricedLine = {
  slug: string;
  title: string;
  image: string;
  unitPriceInr: number;
  compareAtInr: number | null;
  qty: number;
  variant: string | null;
  personalization: Record<string, string> | null;
};

export type OrderAmounts = {
  mrp: number;
  discount: number;
  coupon: number;
  couponCode: string | null;
  delivery: number;
  codFee: number;
  total: number;
};

export type PricedOrder = {
  lines: PricedLine[];
  amounts: OrderAmounts;
  currency: string;
};

export type PriceResult =
  | { ok: true; data: PricedOrder }
  | { ok: false; kind: "invalid"; detail: string }
  | { ok: false; kind: "unavailable"; detail: string };

/** Keep only short, non-empty string values from an untrusted personalization blob. */
function normalizeStringMap(value: unknown): Record<string, string> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => typeof v === "string")
    .map(([k, v]) => [k.slice(0, 40), (v as string).trim().slice(0, 12000)] as const)
    .filter(([, v]) => v.length > 0)
    .slice(0, 25);
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

/**
 * Recompute a fully-priced order from raw (untrusted) lines and a method id.
 * Products resolve static-first, then ACTIVE database rows. Unknown, DRAFT,
 * ARCHIVED or imageless products are rejected; a required-but-failed database
 * read fails closed rather than charging a fallback price.
 */
export async function priceRawLines(
  rawLines: RawLine[],
  methodId: PaymentMethodId,
  couponCode?: string | null,
): Promise<PriceResult> {
  if (!Array.isArray(rawLines) || rawLines.length === 0)
    return { ok: false, kind: "invalid", detail: "Your cart is empty." };
  if (rawLines.length > MAX_LINES)
    return { ok: false, kind: "invalid", detail: `An order can contain at most ${MAX_LINES} products.` };

  const siteSettings = await getSiteSettings();
  const defaultGiftWrapPrice = siteSettings.giftWrap.priceInr;
  const lines: PricedLine[] = [];
  let totalQty = 0;

  for (const raw of rawLines) {
    const slug = typeof raw?.slug === "string" ? raw.slug.trim() : "";
    const resolved = slug ? await resolveProductForPricing(slug) : { status: "missing" as const };
    if (resolved.status === "error")
      return {
        ok: false,
        kind: "unavailable",
        detail: "We couldn't verify pricing right now. Please try again in a moment.",
      };
    if (resolved.status === "missing")
      return { ok: false, kind: "invalid", detail: `"${slug || "Unknown product"}" is no longer available.` };
    const product = resolved.product;

    const qty = Number(raw.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_LINE)
      return {
        ok: false,
        kind: "invalid",
        detail: `Quantity for "${product.title}" must be a whole number (1–${MAX_QTY_PER_LINE}).`,
      };

    totalQty += qty;
    if (totalQty > MAX_TOTAL_QTY)
      return { ok: false, kind: "invalid", detail: "This order contains too many items." };

    const variant =
      typeof raw.variant === "string" && raw.variant.trim()
        ? raw.variant.trim().slice(0, 120)
        : null;

    const normalizedPersonalization = normalizeStringMap(raw.personalization);
    const config = product.customization;
    const bad = (detail: string): PriceResult => ({ ok: false, kind: "invalid", detail: `${product.title}: ${detail}` });
    if (config?.photo.enabled && config.photo.required && !normalizedPersonalization?.photo && !normalizedPersonalization?.photos)
      return bad("Upload the required photo before checkout.");
    if (config?.text.enabled && config.text.required && !normalizedPersonalization?.name)
      return bad("Enter the required personalization text.");
    if (config?.text.enabled && (normalizedPersonalization?.name?.length ?? 0) > config.text.maxLength)
      return bad("Personalization text is too long.");
    if (config?.music.enabled && config.music.required && !normalizedPersonalization?.music && !normalizedPersonalization?.audio)
      return bad("Enter the required music details.");
    const hasGiftWrap =
      (product.customization?.giftWrap?.enabled ?? true) &&
      Boolean(normalizedPersonalization?.giftWrap?.startsWith("Yes"));
    const configuredWrapPrice =
      product.customization?.giftWrap?.priceInr ?? defaultGiftWrapPrice;
    const giftWrapAddon = hasGiftWrap ? configuredWrapPrice : 0;

    const effectiveGroups = product.customization
      ? resolveEffectiveOptionGroups(product.customization)
      : [];
    const submittedOptions = parseSelectedOptions(normalizedPersonalization?.selectedOptions);
    let optionsAddon = 0;

    if (submittedOptions.length > 0 && effectiveGroups.length > 0) {
      for (const group of effectiveGroups) {
        const submitted = submittedOptions.find(
          (entry) => entry.group.toLowerCase() === group.name.toLowerCase(),
        );
        if (!submitted) { if (group.required) return bad(`Select "${group.name}".`); continue; }
        const matched = group.options.find(
          (o) => o.label === submitted.label && o.inStock !== false,
        );
        if (!matched) return bad(`"${group.name}" selection is unavailable.`);
        optionsAddon += matched.priceDeltaInr ?? 0;
      }
    } else if (effectiveGroups.length > 0) {
      // Fallback for legacy cart items saved with standalone `size` / `ledLight` keys
      const selectedSizeLabel = normalizedPersonalization?.size;
      const selectedLightLabel = normalizedPersonalization?.ledLight;
      for (const group of effectiveGroups) {
        const candidateLabel =
          group.id === "legacy-sizes"
            ? selectedSizeLabel
            : group.id === "legacy-light"
              ? selectedLightLabel
              : undefined;
        if (!candidateLabel) { if (group.required) return bad(`Select "${group.name}".`); continue; }
        const matched = group.options.find(
          (o) => o.label === candidateLabel && o.inStock !== false,
        );
        if (!matched) return bad(`"${group.name}" selection is unavailable.`);
        optionsAddon += matched.priceDeltaInr ?? 0;
      }
    }

    let customFieldsAddon = 0;
    const configuredFields = product.customization?.fields ?? [];
    const submittedMap: Record<string, string> = {};
    if (normalizedPersonalization?.customFields) {
      try {
        const parsed: unknown = JSON.parse(normalizedPersonalization.customFields);
        if (!Array.isArray(parsed)) return bad("Invalid personalization details.");
        for (const entry of parsed) {
          if (!entry || typeof entry !== "object") continue;
          const e = entry as { id?: unknown; key?: unknown; label?: unknown; value?: unknown };
          const field = configuredFields.find(f => f.id === e.id || f.key === e.key || f.label === e.label);
          if (field && typeof e.value === "string") submittedMap[field.id] = e.value;
        }
      } catch { return bad("Invalid personalization details."); }
    }
    for (const field of configuredFields) {
      if (!evaluateFieldCondition(field, submittedMap, configuredFields)) continue;
      const message = validateDynamicField(field, submittedMap[field.id]);
      if (message) return bad(message);
      customFieldsAddon += computeFieldPriceDelta(field, submittedMap[field.id]);
    }

    const totalAddon = giftWrapAddon + optionsAddon + customFieldsAddon;

    lines.push({
      slug: product.slug,
      title: product.title,
      image: product.image,
      unitPriceInr: product.price + totalAddon,
      compareAtInr:
        (typeof product.compareAt === "number" ? product.compareAt : product.price) +
        totalAddon,
      qty,
      variant,
      personalization: normalizedPersonalization,
    });
  }

  const method = getPaymentMethod(methodId);
  const codFee = method?.fee ?? 0;

  const subtotal = lines.reduce((n, l) => n + l.qty * l.unitPriceInr, 0);
  const mrp = lines.reduce((n, l) => n + l.qty * (l.compareAtInr ?? l.unitPriceInr), 0);
  const discount = lines.reduce(
    (n, l) => n + l.qty * Math.max(0, (l.compareAtInr ?? l.unitPriceInr) - l.unitPriceInr),
    0,
  );
  const couponResult = await validateAndCalculateCoupon(couponCode, subtotal);
  if (couponCode?.trim() && !couponResult.valid)
    return { ok: false, kind: "invalid", detail: couponResult.message ?? "Coupon is no longer available." };
  const coupon = couponResult.valid ? couponResult.discountInr : 0;
  const resolvedCouponCode = couponResult.valid ? couponResult.code : null;
  const delivery = subtotal >= cartContent.freeDeliveryThreshold ? 0 : cartContent.deliveryFee;
  const total = Math.max(0, subtotal - coupon) + delivery + codFee;

  return {
    ok: true,
    data: {
      lines,
      amounts: {
        mrp,
        discount,
        coupon,
        couponCode: resolvedCouponCode,
        delivery,
        codFee,
        total,
      },
      currency: site.currency.code,
    },
  };
}
