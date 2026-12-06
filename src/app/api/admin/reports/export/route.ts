import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function csvCell(value: unknown): string {
  const str = String(value ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

export async function GET(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const days = Math.min(Math.max(Number(searchParams.get("days") ?? "30") || 30, 1), 3650);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { title: true, qty: true } } },
  });

  const header = [
    "OrderNumber",
    "Date",
    "CustomerEmail",
    "Status",
    "PaymentMethod",
    "Paid",
    "CouponCode",
    "TotalINR",
    "Items",
  ].join(",");

  const rows = orders.map((o) => {
    const amounts = (o.amounts ?? {}) as { total?: number; couponCode?: string | null };
    const itemsSummary = o.items.map((i) => `${i.title} x${i.qty}`).join(" | ");
    return [
      csvCell(o.orderNumber),
      csvCell(o.createdAt.toISOString()),
      csvCell(o.email),
      csvCell(o.status),
      csvCell(o.paymentMethod),
      csvCell(o.paid ? "Yes" : "No"),
      csvCell(amounts.couponCode ?? ""),
      csvCell(amounts.total ?? 0),
      csvCell(itemsSummary),
    ].join(",");
  });

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wrapurs-orders-${days}d.csv"`,
    },
  });
}
