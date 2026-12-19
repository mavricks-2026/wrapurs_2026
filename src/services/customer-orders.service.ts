import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getPaymentMethod, type PaymentMethodId } from "@/config/payments";
import type { Order, OrderAddress, OrderAmounts, OrderStatus } from "@/features/orders";
import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

type StoredOrder = Prisma.OrderGetPayload<{ include: { items: true } }>;

function serializeOrder(row: StoredOrder): Order {
  const method = row.paymentMethod.toLowerCase() as PaymentMethodId;
  const amounts = row.amounts as unknown as OrderAmounts;
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    createdAt: row.createdAt.toISOString(),
    email: row.email,
    status: row.status.toLowerCase() as OrderStatus,
    address: row.address as unknown as OrderAddress,
    amounts,
    items: row.items.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      image: item.image,
      price: item.unitPriceInr,
      qty: item.qty,
      personalization: (item.personalization ?? undefined) as Record<string, string> | undefined,
    })),
    payment: {
      method,
      label: getPaymentMethod(method)?.label ?? (method === "cod" ? "Cash on Delivery" : method),
      provider: row.paymentProvider.toLowerCase(),
      paid: row.paid,
      amount: amounts.total,
      reference: row.razorpayPaymentId ?? undefined,
    },
  };
}

/** Authorization is checked for every read; the order identifier alone grants no access. */
async function ownerFilter(callback: string): Promise<Prisma.OrderWhereInput> {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) redirect(`/login?callbackUrl=${encodeURIComponent(callback)}`);
  // Credentials and OAuth share the normalized authenticated email identity.
  return { email: { equals: email, mode: "insensitive" } };
}

export async function listCustomerOrders(callback: string): Promise<Order[]> {
  const rows = await prisma.order.findMany({
    where: await ownerFilter(callback),
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(serializeOrder);
}

export async function getCustomerOrder(id: string, callback: string): Promise<Order | null> {
  const row = await prisma.order.findFirst({
    where: { ...(await ownerFilter(callback)), id },
    include: { items: true },
  });
  return row ? serializeOrder(row) : null;
}
