import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin · Payments" };
export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "ALL" } = await searchParams;

  const orders = await prisma.order.findMany({
    where:
      status === "PAID"
        ? { paid: true }
        : status === "UNPAID"
          ? { paid: false }
          : status === "REFUNDED"
            ? { refundStatus: "REFUNDED" }
            : undefined,
    orderBy: { createdAt: "desc" },
    take: 150,
    select: {
      id: true,
      orderNumber: true,
      email: true,
      paid: true,
      paymentMethod: true,
      paymentProvider: true,
      razorpayOrderId: true,
      razorpayPaymentId: true,
      refundStatus: true,
      amounts: true,
      status: true,
      createdAt: true,
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold text-plum">
            Payments &amp; Transactions
          </h1>
          <p className="mt-1 text-[14px] text-plum-muted">
            Audit Razorpay payment IDs, COD settlements, and refund statuses across orders.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "PAID", "UNPAID", "REFUNDED"].map((tab) => (
            <Link
              key={tab}
              href={`/admin/payments?status=${tab}`}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                status === tab
                  ? "bg-brand text-white"
                  : "border border-line bg-white text-plum-muted hover:border-brand hover:text-brand"
              }`}
            >
              {tab}
            </Link>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-line bg-section text-[11.5px] font-semibold uppercase tracking-wider text-plum-muted">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Gateway Payment ID</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-plum-muted">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => {
                  const total =
                    o.amounts && typeof o.amounts === "object" && "total" in o.amounts
                      ? Number((o.amounts as { total?: unknown }).total ?? 0) || 0
                      : 0;
                  return (
                    <tr key={o.id} className="hover:bg-section/40">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-plum">{o.orderNumber}</p>
                        <p className="text-[11px] text-plum-muted">
                          {o.createdAt.toLocaleDateString("en-IN")}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-plum-muted">{o.email}</td>
                      <td className="px-4 py-3 text-plum">
                        {o.paymentMethod} ({o.paymentProvider})
                      </td>
                      <td className="px-4 py-3 font-mono text-[11.5px] text-plum-muted">
                        {o.razorpayPaymentId ?? o.razorpayOrderId ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-plum">{formatPrice(total)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              o.paid
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {o.paid ? "Paid" : "Unpaid"}
                          </span>
                          {o.refundStatus ? (
                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                              {o.refundStatus}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="text-[12px] font-semibold text-brand hover:underline"
                        >
                          Order / Refund →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
