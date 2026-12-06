import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin · Customers" };
export const dynamic = "force-dynamic";

type CustomerSummary = {
  email: string;
  name: string;
  phone: string | null;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: Date | null;
  isRegistered: boolean;
};

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim().toLowerCase();

  const [users, orders] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      select: { email: true, name: true, phone: true, createdAt: true },
    }),
    prisma.order.findMany({
      select: {
        email: true,
        address: true,
        amounts: true,
        paid: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const map = new Map<string, CustomerSummary>();

  for (const u of users) {
    const email = u.email.toLowerCase();
    map.set(email, {
      email,
      name: u.name,
      phone: u.phone,
      orderCount: 0,
      totalSpent: 0,
      lastOrderAt: null,
      isRegistered: true,
    });
  }

  for (const o of orders) {
    const email = o.email.toLowerCase();
    const addr = (o.address ?? {}) as { name?: string; mobile?: string };
    const total =
      o.amounts && typeof o.amounts === "object" && "total" in o.amounts
        ? Number((o.amounts as { total?: unknown }).total ?? 0) || 0
        : 0;

    const existing = map.get(email) ?? {
      email,
      name: addr.name ?? "Guest Buyer",
      phone: addr.mobile ?? null,
      orderCount: 0,
      totalSpent: 0,
      lastOrderAt: null,
      isRegistered: false,
    };

    existing.orderCount += 1;
    if (o.status !== "CANCELLED") {
      existing.totalSpent += total;
    }
    if (!existing.phone && addr.mobile) existing.phone = addr.mobile;
    if (!existing.lastOrderAt || o.createdAt > existing.lastOrderAt) {
      existing.lastOrderAt = o.createdAt;
    }
    map.set(email, existing);
  }

  const customers = Array.from(map.values())
    .filter(
      (c) =>
        !query ||
        c.email.includes(query) ||
        c.name.toLowerCase().includes(query) ||
        (c.phone ?? "").includes(query),
    )
    .sort((a, b) => b.totalSpent - a.totalSpent);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold text-plum">Customers</h1>
          <p className="mt-1 text-[14px] text-plum-muted">
            {customers.length} customer{customers.length === 1 ? "" : "s"} across registered accounts
            and checkout orders.
          </p>
        </div>
        <form className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search name, email, phone…"
            className="rounded-full border border-line bg-white px-4 py-2 text-[13px] text-plum outline-none focus:border-brand"
          />
          <button
            type="submit"
            className="rounded-full bg-brand px-4 py-2 text-[13px] font-semibold text-white hover:bg-brand-dark"
          >
            Search
          </button>
        </form>
      </div>

      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-line bg-section text-[11.5px] font-semibold uppercase tracking-wider text-plum-muted">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Lifetime Spend</th>
                <th className="px-4 py-3 text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-plum-muted">
                    No matching customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.email} className="hover:bg-section/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-plum">{c.name}</p>
                      <p className="text-[12px] text-plum-muted">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-plum">{c.phone ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          c.isRegistered
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.isRegistered ? "Registered" : "Checkout"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-plum">{c.orderCount}</td>
                    <td className="px-4 py-3 font-semibold text-plum">
                      {formatPrice(c.totalSpent)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders?q=${encodeURIComponent(c.email)}`}
                        className="text-[12px] font-semibold text-brand hover:underline"
                      >
                        View orders →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
