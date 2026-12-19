import { Prisma, type OrderStatus, type PaymentMethod, type PaymentProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/services/activity.service";

/**
 * order-admin.service.ts — validated, admin-side access to orders.
 *
 * Every caller must have already verified the ADMIN role (services/admin/guard.ts).
 * This module is READ-mostly: the only mutation is the order STATUS, and it is
 * strictly limited to an allow-list of transitions. A caller can never change
 * `paid`, amounts/totals, payment references or gateway identifiers through it —
 * those fields are not even read from the request body.
 */

export const ORDER_STATUSES = [
  "PLACED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const satisfies readonly OrderStatus[];

/**
 * Allowed forward/side transitions. A status may only move along one of these
 * edges; anything else (including no-ops and backward moves) is rejected.
 * Terminal states (DELIVERED, CANCELLED) have no outgoing edges.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; detail?: string };

export type OrderListRow = {
  id: string;
  orderNumber: string;
  email: string;
  status: OrderStatus;
  paid: boolean;
  paymentMethod: PaymentMethod;
  paymentProvider: PaymentProvider;
  currency: string;
  total: number;
  itemCount: number;
  createdAt: string;
};

export type OrderDetail = OrderListRow & {
  address: unknown;
  amounts: unknown;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paymentReference: string | null;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  refundStatus: string | null;
  refundNotes: string | null;
  refundedAt: string | null;
  updatedAt: string;
  items: {
    id: string;
    slug: string;
    title: string;
    image: string;
    unitPriceInr: number;
    compareAtInr: number | null;
    qty: number;
    personalization: unknown;
  }[];
};

const PAGE_SIZE = 20;

const LIST_SELECT = {
  id: true,
  orderNumber: true,
  email: true,
  status: true,
  paid: true,
  paymentMethod: true,
  paymentProvider: true,
  currency: true,
  amounts: true,
  createdAt: true,
  _count: { select: { items: true } },
} as const;

type OrderListRecord = Prisma.OrderGetPayload<{ select: typeof LIST_SELECT }>;

/** Pull the stored `total` out of the JSON amounts blob (never recomputed here). */
function totalFromAmounts(amounts: unknown): number {
  if (amounts && typeof amounts === "object" && "total" in amounts) {
    const total = (amounts as { total?: unknown }).total;
    if (typeof total === "number" && Number.isFinite(total)) return total;
  }
  return 0;
}

function toListRow(row: OrderListRecord): OrderListRow {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    email: row.email,
    status: row.status,
    paid: row.paid,
    paymentMethod: row.paymentMethod,
    paymentProvider: row.paymentProvider,
    currency: row.currency,
    total: totalFromAmounts(row.amounts),
    itemCount: row._count.items,
    createdAt: row.createdAt.toISOString(),
  };
}

function validation(detail: string): Result<never> {
  return { ok: false, status: 400, error: "validation", detail };
}

function mapError(e: unknown): Result<never> {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2025") return { ok: false, status: 404, error: "not_found" };
  }
  return { ok: false, status: 500, error: "database_error" };
}

/** Search by order number or email, filter by status, paginate. */
export async function listOrdersAdmin(options: {
  q?: string;
  status?: string;
  page?: number;
}): Promise<{ items: OrderListRow[]; total: number; page: number; totalPages: number }> {
  const q = (options.q ?? "").trim().slice(0, 100);
  const status = ORDER_STATUSES.includes(options.status as OrderStatus)
    ? (options.status as OrderStatus)
    : undefined;
  const page = Math.max(1, options.page ?? 1);

  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: LIST_SELECT,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: rows.map(toListRow),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

function toDetail(row: Prisma.OrderGetPayload<{ include: { items: true } }>): OrderDetail {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    email: row.email,
    status: row.status,
    paid: row.paid,
    paymentMethod: row.paymentMethod,
    paymentProvider: row.paymentProvider,
    currency: row.currency,
    total: totalFromAmounts(row.amounts),
    itemCount: row.items.length,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    address: row.address,
    amounts: row.amounts,
    razorpayOrderId: row.razorpayOrderId,
    razorpayPaymentId: row.razorpayPaymentId,
    paymentReference: row.paymentReference,
    courierName: row.courierName,
    trackingNumber: row.trackingNumber,
    trackingUrl: row.trackingUrl,
    shippedAt: row.shippedAt ? row.shippedAt.toISOString() : null,
    deliveredAt: row.deliveredAt ? row.deliveredAt.toISOString() : null,
    refundStatus: row.refundStatus,
    refundNotes: row.refundNotes,
    refundedAt: row.refundedAt ? row.refundedAt.toISOString() : null,
    items: row.items.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      image: item.image,
      unitPriceInr: item.unitPriceInr,
      compareAtInr: item.compareAtInr,
      qty: item.qty,
      personalization: item.personalization,
    })),
  };
}

/** Full order detail (including items) for the admin detail screen. */
export async function getOrderAdmin(id: string): Promise<Result<OrderDetail>> {
  if (!id.trim()) return { ok: false, status: 400, error: "invalid_body" };
  try {
    const row = await prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!row) return { ok: false, status: 404, error: "not_found" };
    return { ok: true, data: toDetail(row) };
  } catch (e) {
    return mapError(e) as Result<OrderDetail>;
  }
}

/**
 * Parse a status-update body. ONLY a `status` field is accepted; every other
 * key (paid, amounts, references, gateway ids…) is ignored outright.
 */
export function parseStatusUpdate(raw: unknown): Result<OrderStatus> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, status: 400, error: "invalid_body" };
  }
  const rawStatus = (raw as Record<string, unknown>).status;
  const status = typeof rawStatus === "string" ? rawStatus.trim().toUpperCase() : "";
  if (!ORDER_STATUSES.includes(status as OrderStatus))
    return validation("Status must be one of PLACED, PROCESSING, SHIPPED, DELIVERED, CANCELLED.");
  return { ok: true, data: status as OrderStatus };
}

/**
 * Update ONLY the order status, and only along an allowed transition. Payment
 * fields are not part of the write payload at all.
 */
export async function updateOrderStatus(
  id: string,
  next: OrderStatus,
): Promise<Result<{ id: string; status: OrderStatus }>> {
  if (!id.trim()) return { ok: false, status: 400, error: "invalid_body" };
  try {
    const result = await prisma.$transaction(async (tx): Promise<Result<{ id: string; status: OrderStatus }>> => {
      const current = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!current) return { ok: false, status: 404, error: "not_found" };
      if (!ORDER_STATUS_TRANSITIONS[current.status].includes(next))
        return { ok: false, status: 409, error: "invalid_transition", detail: "This status transition is not allowed." };
      if (current.paymentProvider === "RAZORPAY" && !current.paid && next !== "CANCELLED")
        return { ok: false, status: 409, error: "payment_pending", detail: "An unpaid online order cannot be fulfilled." };

      const updated = await tx.order.updateMany({
        where: { id, status: current.status, paid: current.paid },
        data: {
          status: next,
          ...(next === "SHIPPED" ? { shippedAt: new Date() } : {}),
          ...(next === "DELIVERED" ? { deliveredAt: new Date() } : {}),
          ...(next === "CANCELLED" && current.paid && current.refundStatus !== "REFUNDED" ? { refundStatus: "PENDING" } : {}),
        },
      });
      if (!updated.count) return { ok: false, status: 409, error: "order_changed", detail: "Reload and try again." };

      if (next === "CANCELLED" && !current.paid && current.status === "PLACED") {
        // Only restore quantities actually reserved by the new checkout code.
        for (const item of current.items) {
          if (item.productId && item.reservedQty > 0)
            await tx.inventory.updateMany({
              where: { productId: item.productId },
              data: { quantity: { increment: item.reservedQty } },
            });
        }
        if (current.couponReserved) {
          const amounts = current.amounts as { couponCode?: string } | null;
          if (amounts?.couponCode)
            await tx.coupon.updateMany({ where: { code: amounts.couponCode, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
        }
        await tx.orderItem.updateMany({ where: { orderId: id }, data: { reservedQty: 0 } });
        await tx.order.update({ where: { id }, data: { couponReserved: false } });
      }
      return { ok: true, data: { id, status: next } };
    });
    if (result.ok) await logActivity({
      action: "ORDER_STATUS", entityType: "ORDER", entityId: id, summary: `Order moved to ${next}`,
    });
    return result;
  } catch (e) {
    return mapError(e) as Result<{ id: string; status: OrderStatus }>;
  }
}

export async function updateOrderTrackingAndRefund(
  id: string,
  input: {
    courierName?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    refundStatus?: string | null;
    refundNotes?: string | null;
  },
): Promise<Result<{ id: string }>> {
  if (!id.trim()) return { ok: false, status: 400, error: "invalid_body" };
  if (input.trackingUrl) {
    try {
      const url = new URL(input.trackingUrl);
      if (url.protocol !== "https:" || url.username || url.password) return validation("Tracking URL must use HTTPS.");
    } catch { return validation("Tracking URL must be valid."); }
  }
  if (input.refundStatus && !["PENDING", "REFUNDED", "REVIEW_REQUIRED"].includes(input.refundStatus))
    return validation("Invalid refund status.");
  if (input.refundStatus === "REFUNDED" && !input.refundNotes?.trim())
    return validation("Record the verified refund reference before marking refunded.");
  try {
    const current = await prisma.order.findUnique({ where: { id } });
    if (!current) return { ok: false, status: 404, error: "not_found" };
    if (input.refundStatus && !current.paid) return validation("An unpaid order cannot have a refund.");
    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...(input.courierName !== undefined ? { courierName: input.courierName?.trim() || null } : {}),
        ...(input.trackingNumber !== undefined ? { trackingNumber: input.trackingNumber?.trim() || null } : {}),
        ...(input.trackingUrl !== undefined ? { trackingUrl: input.trackingUrl?.trim() || null } : {}),
        ...(input.refundStatus !== undefined
          ? {
              refundStatus: input.refundStatus?.trim() || null,
              refundedAt: input.refundStatus === "REFUNDED" ? current.refundedAt ?? new Date() : null,
            }
          : {}),
        ...(input.refundNotes !== undefined ? { refundNotes: input.refundNotes?.trim() || null } : {}),
      },
      select: { id: true, orderNumber: true },
    });
    await logActivity({
      action: "ORDER_UPDATE",
      entityType: "ORDER",
      entityId: updated.id,
      summary: `Updated tracking/refund info for order ${updated.orderNumber}`,
    });
    return { ok: true, data: { id: updated.id } };
  } catch (e) {
    return mapError(e) as Result<{ id: string }>;
  }
}

export async function getDashboardRevenueAndTasks() {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [orders, draftProductCount, lowStockCount] = await Promise.all([
      prisma.order.findMany({
        select: { paid: true, status: true, amounts: true, createdAt: true },
      }),
      prisma.product.count({ where: { status: "DRAFT" } }),
      prisma.inventory.count({
        where: { trackQuantity: true, quantity: { lte: 5 } },
      }),
    ]);

    let paidRevenueInr = 0;
    let revenue30dInr = 0;
    let pendingPaymentCount = 0;

    for (const o of orders) {
      const total = totalFromAmounts(o.amounts);
      if (o.paid && o.status !== "CANCELLED") {
        paidRevenueInr += total;
        if (o.createdAt >= thirtyDaysAgo) {
          revenue30dInr += total;
        }
      } else if (!o.paid && o.status !== "CANCELLED") {
        pendingPaymentCount += 1;
      }
    }

    return {
      paidRevenueInr,
      revenue30dInr,
      pendingPaymentCount,
      draftProductCount,
      lowStockCount,
      totalOrdersCount: orders.length,
    };
  } catch {
    return {
      paidRevenueInr: 0,
      revenue30dInr: 0,
      pendingPaymentCount: 0,
      draftProductCount: 0,
      lowStockCount: 0,
      totalOrdersCount: 0,
    };
  }
}

export async function getPlacedOrderCount(): Promise<number> {
  try {
    return await prisma.order.count({ where: { status: "PLACED" } });
  } catch {
    return 0;
  }
}

export type AdminOverviewStats = {
  placedCount: number;
  processingCount: number;
  shippedCount: number;
  deliveredCount: number;
  totalOrders: number;
  activeProductCount: number;
  categoryCount: number;
  recentOrders: OrderListRow[];
  statusCounts: Record<OrderStatus, number>;
};

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const statusCounts: Record<OrderStatus, number> = {
    PLACED: 0,
    PROCESSING: 0,
    SHIPPED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };

  try {
    const [grouped, activeProductCount, categoryCount, recentRows] = await Promise.all([
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.category.count(),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: LIST_SELECT,
      }),
    ]);

    for (const entry of grouped) {
      statusCounts[entry.status] = entry._count._all;
    }

    const totalOrders = Object.values(statusCounts).reduce((a, b) => a + b, 0);

    return {
      placedCount: statusCounts.PLACED,
      processingCount: statusCounts.PROCESSING,
      shippedCount: statusCounts.SHIPPED,
      deliveredCount: statusCounts.DELIVERED,
      totalOrders,
      activeProductCount,
      categoryCount,
      recentOrders: recentRows.map(toListRow),
      statusCounts,
    };
  } catch {
    return {
      placedCount: 0,
      processingCount: 0,
      shippedCount: 0,
      deliveredCount: 0,
      totalOrders: 0,
      activeProductCount: 0,
      categoryCount: 0,
      recentOrders: [],
      statusCounts,
    };
  }
}
