import { Prisma, type OrderStatus, type PaymentMethod, type PaymentProvider } from "@prisma/client";
import { getPaymentMethod, type PaymentMethodId, type PaymentProviderId } from "@/config/payments";
import { prisma } from "@/lib/prisma";
import { priceRawLines, type OrderAmounts } from "@/services/pricing.service";
import { evaluateCoupon } from "@/services/coupon.service";
import { getSiteSettings } from "@/services/settings.service";
import { checkPincodeDelivery } from "@/lib/delivery";
import { features } from "@/config/site";
import { customerUploadNames, ownsUpload } from "@/lib/customer-upload";

/**
 * order.service.ts — validated, server-side order creation and persistence.
 *
 * The client may only send product slugs, quantities, an address, an email and
 * a payment method. Prices, totals and the paid flag are computed/assigned here
 * and are never accepted from the browser. Order + OrderItem rows are written
 * in one atomic nested create.
 */

export type Result<T> =
  { ok: true; data: T } | { ok: false; status: number; error: string; detail?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ORDER_NUMBER_ATTEMPTS = 6;
class OrderValidationError extends Error {}

const METHOD_ENUM: Record<PaymentMethodId, PaymentMethod> = {
  upi: "UPI",
  card: "CARD",
  netbanking: "NETBANKING",
  cod: "COD",
};

const PROVIDER_ENUM: Record<PaymentProviderId, PaymentProvider> = {
  razorpay: "RAZORPAY",
  cod: "COD",
};

const METHOD_ID: Record<PaymentMethod, PaymentMethodId> = {
  UPI: "upi",
  CARD: "card",
  NETBANKING: "netbanking",
  COD: "cod",
};

const PROVIDER_ID: Record<PaymentProvider, PaymentProviderId> = {
  RAZORPAY: "razorpay",
  COD: "cod",
};

export type OrderAddressInput = {
  name: string;
  mobile: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  type: "HOME" | "WORK";
};

export type CreateOrderLine = {
  slug: string;
  qty: number;
  variant?: string;
  personalization?: Record<string, string> | null;
};

export type CreateOrderInput = {
  email: string;
  address: OrderAddressInput;
  method: PaymentMethodId;
  lines: CreateOrderLine[];
  couponCode?: string | null;
  checkoutKey?: string;
  expectedTotal?: number;
  guestUploadHash?: string | null;
};

export type CreatedOrder = {
  id: string;
  orderNumber: string;
  email: string;
  status: OrderStatus;
  paid: boolean;
  amounts: OrderAmounts;
  currency: string;
  createdAt: string;
  itemCount: number;
};

/** The minimal view of a stored order needed to start/verify a payment. */
export type OrderPaymentContext = {
  id: string;
  orderNumber: string;
  email: string;
  paid: boolean;
  /** Server-computed total in the order's currency (the ONLY trusted amount). */
  amount: number;
  currency: string;
  methodId: PaymentMethodId;
  providerId: PaymentProviderId;
  razorpayOrderId: string | null;
  status: OrderStatus;
};

function validation(detail: string): Result<never> {
  return { ok: false, status: 400, error: "validation", detail };
}

/** Trim + cap an optional string field, returning null when empty. */
function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

/** Validate the untrusted request body into a CreateOrderInput. */
export function parseCreateOrderInput(raw: unknown): Result<CreateOrderInput> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, status: 400, error: "invalid_body" };
  }
  const body = raw as Record<string, unknown>;

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_RE.test(email))
    return validation("A valid email address is required.");

  const methodId = typeof body.method === "string" ? body.method.trim().toLowerCase() : "";
  const method = getPaymentMethod(methodId);
  if (!method || (method.provider === "razorpay" && !features.razorpay) || (method.provider === "cod" && !features.cod)) return validation("Choose an enabled payment method.");

  const rawAddress = body.address;
  if (typeof rawAddress !== "object" || rawAddress === null || Array.isArray(rawAddress))
    return validation("A delivery address is required.");
  const a = rawAddress as Record<string, unknown>;

  const name = clean(a.name, 120);
  if (!name) return validation("Please provide the recipient name.");
  const mobile = clean(a.mobile, 20);
  if (!mobile || !/^(?:\+91[ -]?)?[6-9]\d{9}$/.test(mobile.replace(/\s/g, ""))) return validation("Please provide a valid Indian mobile number.");
  const line1 = clean(a.line1, 200);
  if (!line1) return validation("Please provide the street address.");
  const city = clean(a.city, 80);
  if (!city) return validation("Please provide the city.");
  const state = clean(a.state, 80);
  if (!state) return validation("Please provide the state.");
  const pincode = clean(a.pincode, 12);
  if (!pincode || !/^[1-9]\d{5}$/.test(pincode)) return validation("Please provide a valid six-digit pincode.");
  const type: "HOME" | "WORK" = clean(a.type, 8)?.toUpperCase() === "WORK" ? "WORK" : "HOME";

  const rawLines = Array.isArray(body.lines) ? body.lines : [];
  if (rawLines.length === 0) return validation("Your cart is empty.");
  if (rawLines.length > 50) return validation("An order can contain at most 50 products.");
  const lines: CreateOrderLine[] = [];
  for (const entry of rawLines) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry))
      return validation("One of the items in your cart is invalid.");
    const l = entry as Record<string, unknown>;
    const slug = typeof l.slug === "string" ? l.slug.trim() : "";
    if (!slug) return validation("One of the items in your cart is invalid.");
    const personalization =
      l.personalization &&
      typeof l.personalization === "object" &&
      !Array.isArray(l.personalization)
        ? (l.personalization as Record<string, string>)
        : null;
    lines.push({
      slug,
      qty: typeof l.qty === "number" ? l.qty : Number(l.qty),
      variant: typeof l.variant === "string" ? l.variant : undefined,
      personalization,
    });
  }

  const checkoutKey = typeof body.checkoutKey === "string" ? body.checkoutKey : undefined;
  if (checkoutKey !== undefined && !/^[a-zA-Z0-9_-]{16,80}$/.test(checkoutKey))
    return validation("Invalid checkout request identifier.");
  const expectedTotal = body.expectedTotal;
  if (expectedTotal !== undefined && (typeof expectedTotal !== "number" || !Number.isSafeInteger(expectedTotal) || expectedTotal < 0))
    return validation("Invalid checkout total.");

  return {
    ok: true,
    data: {
      email,
      checkoutKey,
      expectedTotal: expectedTotal as number | undefined,
      address: {
        name,
        mobile,
        line1,
        line2: clean(a.line2, 200),
        city,
        state,
        pincode,
        type,
      },
      method: method.id,
      lines,
      couponCode: clean(body.couponCode, 40),
    },
  };
}

function newOrderNumber(): string {
  return `WU-${100000 + Math.floor(Math.random() * 900000)}`;
}

function mapError(e: unknown): Result<never> {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2003") return { ok: false, status: 400, error: "invalid_reference" };
    if (e.code === "P2025") return { ok: false, status: 404, error: "not_found" };
  }
  return { ok: false, status: 500, error: "database_error" };
}

/**
 * Persist a new unpaid order. Prices are recomputed from the catalogue; the
 * Order, items, tracked inventory and coupon redemption are written in one transaction.
 */
export async function createOrder(input: CreateOrderInput): Promise<Result<CreatedOrder>> {
  const existingOrder = async () => {
    if (!input.checkoutKey) return null;
    const row = await prisma.order.findFirst({
      where: { email: input.email, checkoutKey: input.checkoutKey },
      include: { _count: { select: { items: true } } },
    });
    if (!row) return null;
    const data: CreatedOrder = {
      id: row.id, orderNumber: row.orderNumber, email: row.email, status: row.status, paid: row.paid,
      amounts: row.amounts as unknown as OrderAmounts, currency: row.currency,
      createdAt: row.createdAt.toISOString(), itemCount: row._count.items,
    };
    return { ok: true as const, data };
  };
  const existing = await existingOrder();
  if (existing) return existing;
  const settings = await getSiteSettings();
  const delivery = checkPincodeDelivery(input.address.pincode, settings.delivery);
  if (delivery.status !== "available") return validation(delivery.message);
  const priced = await priceRawLines(input.lines, input.method, input.couponCode);
  if (!priced.ok) {
    // A required database read failed → retryable server error; never fall back
    // to a different product or an incorrect price.
    if (priced.kind === "unavailable")
      return { ok: false, status: 503, error: "pricing_unavailable", detail: priced.detail };
    return validation(priced.detail);
  }

  if (input.expectedTotal !== undefined && input.expectedTotal !== priced.data.amounts.total)
    return validation("Your order total has changed. Review your cart before paying.");

  const method = getPaymentMethod(input.method);
  if (!method) return validation("Choose a valid payment method.");

  // Best-effort link to a catalogue product row (nullable until the storefront
  // itself is DB-backed). Matched on slug, never on a client-supplied id.
  const slugs = priced.data.lines.map((line) => line.slug);
  const [dbProducts, dbUser] = await Promise.all([
    prisma.product.findMany({
      where: { slug: { in: slugs } },
      select: { id: true, slug: true },
    }),
    prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
      select: { id: true },
    }),
  ]);
  const productIdBySlug = new Map(dbProducts.map((p) => [p.slug, p.id]));

  const addressJson = input.address as unknown as Prisma.InputJsonValue;
  const amountsJson = priced.data.amounts as unknown as Prisma.InputJsonValue;

  for (let attempt = 0; attempt < ORDER_NUMBER_ATTEMPTS; attempt += 1) {
    try {
      const order = await prisma.$transaction(async (tx) => {
        const media = customerUploadNames(priced.data.lines.map(line => line.personalization));
        for (const filename of media) {
          const upload = await tx.customerUpload.findUnique({ where: { filename } });
          if (!upload || !ownsUpload(upload, input.email, input.guestUploadHash))
            throw new OrderValidationError("An uploaded file is no longer accessible. Please upload it again.");
          if (!upload.ownerEmail) {
            const claimed = await tx.customerUpload.updateMany({
              where: { filename, ownerEmail: null, guestHash: input.guestUploadHash },
              data: { ownerEmail: input.email, guestHash: null },
            });
            if (!claimed.count) throw new OrderValidationError("An uploaded file could not be linked. Please upload it again.");
          }
        }
        const created = await tx.order.create({
          data: {
            orderNumber: newOrderNumber(),
            userId: dbUser?.id ?? null,
            email: input.email,
            checkoutKey: input.checkoutKey,
            status: "PLACED",
            address: addressJson,
            paymentProvider: PROVIDER_ENUM[method.provider],
            paymentMethod: METHOD_ENUM[method.id],
            paid: false,
            razorpayOrderId: null,
            razorpayPaymentId: null,
            paymentReference: null,
            amounts: amountsJson,
            currency: priced.data.currency,
            items: {
              create: priced.data.lines.map((line) => ({
                productId: productIdBySlug.get(line.slug) ?? null,
                slug: line.slug,
                title: line.title,
                image: line.image,
                unitPriceInr: line.unitPriceInr,
                compareAtInr: line.compareAtInr,
                qty: line.qty,
                personalization: (line.personalization ?? undefined) as
                  Prisma.InputJsonValue | undefined,
              })),
            },
          },
          select: {
            id: true,
            orderNumber: true,
            email: true,
            status: true,
            paid: true,
            currency: true,
            createdAt: true,
            _count: { select: { items: true } },
          },
        });

        // Stable lock order and atomic decrement. An invalid line rolls back
        // the order, every previous decrement, and the coupon redemption.
        const quantities = new Map<string, { qty: number; title: string }>();
        for (const line of priced.data.lines) {
          const pid = productIdBySlug.get(line.slug);
          if (!pid) continue;
          quantities.set(pid, {
            qty: (quantities.get(pid)?.qty ?? 0) + line.qty,
            title: line.title,
          });
        }
        for (const [pid, line] of [...quantities].sort(([a], [b]) => a.localeCompare(b))) {
          const inv = await tx.inventory.findUnique({ where: { productId: pid } });
          if (!inv?.trackQuantity) continue;
          const updated = await tx.inventory.updateMany({
            where: { productId: pid, trackQuantity: true, quantity: { gte: line.qty } },
            data: { quantity: { decrement: line.qty } },
          });
          if (updated.count === 0)
            throw new OrderValidationError(`"${line.title}" does not have enough stock available.`);
          // Record exactly which quantities were reserved for safe cancellation.
          const items = await tx.orderItem.findMany({ where: { orderId: created.id, productId: pid } });
          for (const item of items) await tx.orderItem.update({ where: { id: item.id }, data: { reservedQty: item.qty } });
        }

        const couponCode = priced.data.amounts.couponCode;
        if (couponCode) {
          const coupon = await tx.coupon.findUnique({ where: { code: couponCode } });
          const subtotal = priced.data.lines.reduce(
            (n, line) => n + line.qty * line.unitPriceInr,
            0,
          );
          const evaluated = evaluateCoupon(coupon, subtotal);
          if (!coupon || !evaluated.valid || evaluated.discountInr !== priced.data.amounts.coupon)
            throw new OrderValidationError(
              "The coupon has changed or is no longer available. Please review your cart.",
            );
          const updated = await tx.coupon.updateMany({
            where: { id: coupon.id, updatedAt: coupon.updatedAt, usedCount: coupon.usedCount },
            data: { usedCount: { increment: 1 } },
          });
          if (updated.count === 0)
            throw new OrderValidationError(
              "The coupon has changed. Please review your cart and try again.",
            );
          await tx.order.update({ where: { id: created.id }, data: { couponReserved: true } });
        }

        return created;
      });

      return {
        ok: true,
        data: {
          id: order.id,
          orderNumber: order.orderNumber,
          email: order.email,
          status: order.status,
          paid: order.paid,
          amounts: priced.data.amounts,
          currency: order.currency,
          createdAt: order.createdAt.toISOString(),
          itemCount: order._count.items,
        },
      };
    } catch (e) {
      if (e instanceof OrderValidationError) return validation(e.message);
      // Retry rolled-back transactions on rare order-number collisions or write conflicts.
      if (e instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(e.code)) {
        const saved = await existingOrder();
        if (saved) return saved;
        continue;
      }
      return mapError(e) as Result<CreatedOrder>;
    }
  }

  return { ok: false, status: 500, error: "order_number_exhausted" };
}

/**
 * Load the server-owned payment context for an order id. The amount returned
 * here is the ONLY amount a gateway may ever be asked to charge — the client
 * value is never read.
 */
export async function getOrderPaymentContext(id: string): Promise<Result<OrderPaymentContext>> {
  if (typeof id !== "string" || !id.trim()) return validation("An order id is required.");

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        id: true,
        orderNumber: true,
        email: true,
        paid: true,
        status: true,
        currency: true,
        paymentMethod: true,
        paymentProvider: true,
        razorpayOrderId: true,
        amounts: true,
      },
    });
    if (!order) return { ok: false, status: 404, error: "not_found" };

    const amounts = order.amounts as { total?: unknown } | null;
    const total = amounts && typeof amounts.total === "number" ? amounts.total : NaN;
    if (!Number.isFinite(total) || total <= 0)
      return { ok: false, status: 409, error: "invalid_amount" };

    return {
      ok: true,
      data: {
        id: order.id,
        orderNumber: order.orderNumber,
        email: order.email,
        paid: order.paid,
        status: order.status,
        amount: total,
        currency: order.currency,
        methodId: METHOD_ID[order.paymentMethod],
        providerId: PROVIDER_ID[order.paymentProvider],
        razorpayOrderId: order.razorpayOrderId,
      },
    };
  } catch (e) {
    return mapError(e) as Result<OrderPaymentContext>;
  }
}

/** Never replace an attached gateway order. Parallel requests expose only the winner. */
export async function attachGatewayOrderId(orderId: string, gatewayOrderId: string): Promise<string> {
  await prisma.order.updateMany({
    where: { id: orderId, razorpayOrderId: null, paid: false, status: "PLACED" },
    data: { razorpayOrderId: gatewayOrderId },
  });
  const row = await prisma.order.findUnique({ where: { id: orderId } });
  if (!row?.razorpayOrderId || row.status !== "PLACED" || row.paid)
    throw new Error("This order can no longer accept payment.");
  return row.razorpayOrderId;
}

/** Used only after an authenticated provider response or verified captured webhook. */
export async function markOrderPaid(input: {
  orderId: string;
  paymentId: string;
  storedRazorpayOrderId: string;
}): Promise<Result<{ orderId: string; paid: boolean }>> {
  try {
    const read = () => prisma.order.findUnique({ where: { id: input.orderId } });
    let order = await read();
    if (!order) return { ok: false, status: 404, error: "not_found" };
    if (order.paymentProvider !== "RAZORPAY" || order.razorpayOrderId !== input.storedRazorpayOrderId)
      return { ok: false, status: 409, error: "gateway_order_mismatch" };
    if (!order.paid) {
      // A captured payment that arrives after cancellation needs reconciliation,
      // never a transition back into fulfilment.
      await prisma.order.updateMany({
        where: { id: order.id, paid: false, status: order.status, razorpayOrderId: input.storedRazorpayOrderId },
        data: {
          paid: true,
          status: order.status === "PLACED" ? "PROCESSING" : order.status,
          ...(order.status === "CANCELLED" ? { refundStatus: "REVIEW_REQUIRED" } : {}),
          razorpayPaymentId: input.paymentId,
          paymentReference: input.paymentId,
        },
      });
      order = await read();
    }
    if (!order?.paid || order.razorpayPaymentId !== input.paymentId)
      return { ok: false, status: 409, error: "payment_conflict" };
    return { ok: true, data: { orderId: order.id, paid: true } };
  } catch (e) {
    return mapError(e);
  }
}
