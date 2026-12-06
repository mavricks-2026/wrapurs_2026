import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin · Reports" };
export const dynamic = "force-dynamic";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const { days: daysParam = "30" } = await searchParams;
  const days = daysParam === "all" ? 3650 : Math.min(Math.max(Number(daysParam) || 30, 1), 365);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  let grossRevenue = 0;
  let paidRevenue = 0;
  let cancelledCount = 0;
  const methodTotals: Record<string, { count: number; total: number }> = {};
  const productTotals = new Map<string, { title: string; qty: number; revenue: number }>();

  for (const o of orders) {
    const total =
      o.amounts && typeof o.amounts === "object" && "total" in o.amounts
        ? Number((o.amounts as { total?: unknown }).total ?? 0) || 0
        : 0;

    if (o.status === "CANCELLED") {
      cancelledCount += 1;
      continue;
    }

    grossRevenue += total;
    if (o.paid) paidRevenue += total;

    const m = methodTotals[o.paymentMethod] ?? { count: 0, total: 0 };
    m.count += 1;
    m.total += total;
    methodTotals[o.paymentMethod] = m;

    for (const item of o.items) {
      const p = productTotals.get(item.slug) ?? { title: item.title, qty: 0, revenue: 0 };
      p.qty += item.qty;
      p.revenue += item.unitPriceInr * item.qty;
      productTotals.set(item.slug, p);
    }
  }

  const topProducts = Array.from(productTotals.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  const activeOrderCount = orders.length - cancelledCount;
  const avgOrderValue = activeOrderCount > 0 ? Math.round(grossRevenue / activeOrderCount) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold text-plum">
            Sales &amp; Performance Reports
          </h1>
          <p className="mt-1 text-[14px] text-plum-muted">
            Revenue analytics, top-selling products, and CSV exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "7", label: "7 Days" },
            { key: "30", label: "30 Days" },
            { key: "90", label: "90 Days" },
            { key: "all", label: "All Time" },
          ].map((opt) => (
            <Link
              key={opt.key}
              href={`/admin/reports?days=${opt.key}`}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                daysParam === opt.key
                  ? "bg-brand text-white"
                  : "border border-line bg-white text-plum-muted hover:border-brand hover:text-brand"
              }`}
            >
              {opt.label}
            </Link>
          ))}
          <a
            href={`/api/admin/reports/export?days=${days}`}
            className="rounded-full bg-plum px-4 py-1.5 text-[12px] font-semibold text-white hover:opacity-90"
          >
            ⬇ Export CSV
          </a>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <p className="text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
            Gross Order Value
          </p>
          <p className="mt-1 font-display text-[28px] text-plum">{formatPrice(grossRevenue)}</p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <p className="text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
            Collected (Paid)
          </p>
          <p className="mt-1 font-display text-[28px] text-emerald-700">
            {formatPrice(paidRevenue)}
          </p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <p className="text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
            Average Order Value
          </p>
          <p className="mt-1 font-display text-[28px] text-plum">{formatPrice(avgOrderValue)}</p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <p className="text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
            Active / Cancelled
          </p>
          <p className="mt-1 font-display text-[28px] text-plum">
            {activeOrderCount} <span className="text-[16px] text-plum-muted">/ {cancelledCount}</span>
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <h2 className="font-display text-[20px] text-plum">Top Products by Revenue</h2>
          <div className="mt-3 divide-y divide-line">
            {topProducts.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-plum-muted">
                No product sales in this period.
              </p>
            ) : (
              topProducts.map((p) => (
                <div key={p.title} className="flex items-center justify-between py-2.5 text-[13px]">
                  <div>
                    <p className="font-semibold text-plum">{p.title}</p>
                    <p className="text-[11.5px] text-plum-muted">{p.qty} sold</p>
                  </div>
                  <p className="font-bold text-plum">{formatPrice(p.revenue)}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-white p-5 shadow-card">
          <h2 className="font-display text-[20px] text-plum">Payment Method Breakdown</h2>
          <div className="mt-3 divide-y divide-line">
            {Object.keys(methodTotals).length === 0 ? (
              <p className="py-6 text-center text-[13px] text-plum-muted">
                No orders in this period.
              </p>
            ) : (
              Object.entries(methodTotals).map(([method, info]) => (
                <div key={method} className="flex items-center justify-between py-2.5 text-[13px]">
                  <div>
                    <p className="font-semibold text-plum">{method}</p>
                    <p className="text-[11.5px] text-plum-muted">{info.count} orders</p>
                  </div>
                  <p className="font-bold text-plum">{formatPrice(info.total)}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
