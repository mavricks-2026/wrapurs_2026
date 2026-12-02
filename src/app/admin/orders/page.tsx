import type { Metadata } from "next";
import Link from "next/link";
import {
  ORDER_STATUSES,
  getAdminOverviewStats,
  listOrdersAdmin,
} from "@/services/order-admin.service";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin · Orders" };

type SearchParams = Promise<{ q?: string; status?: string; page?: string }>;

function pageHref(params: { q: string; status: string; page: number }) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.status) search.set("status", params.status);
  if (params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();
  return `/admin/orders${qs ? `?${qs}` : ""}`;
}

const STATUS_STYLES: Record<string, string> = {
  PLACED: "bg-amber-50 text-amber-700",
  PROCESSING: "bg-blue-50 text-blue-700",
  SHIPPED: "bg-indigo-50 text-indigo-700",
  DELIVERED: "bg-green-50 text-green-700",
  CANCELLED: "bg-red-50 text-red-700",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUS_LABELS: Record<string, string> = {
  PLACED: "New Order",
  PROCESSING: "Preparing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/** Admin orders screen — server-rendered list with status tabs, search, pagination. */
export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = ORDER_STATUSES.includes(sp.status as never) ? (sp.status as string) : "";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const [{ items, total, totalPages }, overview] = await Promise.all([
    listOrdersAdmin({ q, status, page }),
    getAdminOverviewStats(),
  ]);
  const filter = { q, status, page };

  const statusTabs = [
    { key: "", label: "All Orders", count: overview.totalOrders },
    { key: "PLACED", label: "New Orders", count: overview.statusCounts.PLACED },
    { key: "PROCESSING", label: "Preparing", count: overview.statusCounts.PROCESSING },
    { key: "SHIPPED", label: "Shipped", count: overview.statusCounts.SHIPPED },
    { key: "DELIVERED", label: "Delivered", count: overview.statusCounts.DELIVERED },
    { key: "CANCELLED", label: "Cancelled", count: overview.statusCounts.CANCELLED },
  ];

  return (
    <div>
      <h1 className="font-display text-[32px] text-plum">Orders</h1>
      <p className="mt-1 text-[15px] text-plum-muted">
        {total} {status ? `${STATUS_LABELS[status] ?? status} ` : ""}order{total === 1 ? "" : "s"}{" "}
        found. Click any order to download customer photos, view custom music/text notes, and update
        status.
      </p>

      {/* One-click Status Filter Tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {statusTabs.map((tab) => {
          const active = status === tab.key;
          return (
            <Link
              key={tab.key || "all"}
              href={pageHref({ q, status: tab.key, page: 1 })}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
                active
                  ? "border-brand bg-brand text-white shadow-soft"
                  : "border-line bg-white text-plum hover:border-brand hover:text-brand"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  active ? "bg-white/20 text-white" : "bg-section text-plum-muted"
                }`}
              >
                {tab.count}
              </span>
            </Link>
          );
        })}
      </div>

      <form method="get" action="/admin/orders" className="mt-6 flex flex-wrap items-end gap-3">
        <label className="flex w-full flex-col gap-1 text-[12.5px] font-bold text-plum-muted sm:w-auto">
          Search
          <input
            name="q"
            defaultValue={q}
            placeholder="Order number or email"
            className="w-full rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] text-plum outline-none focus:border-brand sm:w-64"
          />
        </label>
        <label className="flex w-full flex-col gap-1 text-[12.5px] font-bold text-plum-muted sm:w-auto">
          Status
          <select
            name="status"
            defaultValue={status}
            className="w-full rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] text-plum outline-none focus:border-brand sm:w-auto"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-full border border-line bg-white px-5 py-2 text-[13.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
        >
          Filter
        </button>
        {q || status ? (
          <Link
            href="/admin/orders"
            className="px-1 text-[13px] font-semibold text-plum-muted underline hover:text-brand"
          >
            Clear
          </Link>
        ) : null}
      </form>

      {/* Mobile card list */}
      <div className="mt-6 flex flex-col gap-3 md:hidden">
        {items.length === 0 ? (
          <div className="rounded-[20px] border border-line bg-white p-6 text-center text-[14px] text-plum-muted shadow-soft">
            No orders found.
          </div>
        ) : (
          items.map((order) => (
            <div
              key={order.id}
              className="flex flex-col gap-2.5 rounded-[18px] border border-line bg-white p-4 shadow-soft"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-[13px] font-bold text-plum">{order.orderNumber}</p>
                  <p className="truncate text-[12.5px] text-plum-muted">{order.email}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide ${
                    STATUS_STYLES[order.status] ?? "bg-section text-plum-muted"
                  }`}
                >
                  {order.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="font-bold text-plum">{formatPrice(order.total)}</span>
                <span className="text-plum-muted">
                  {order.itemCount} item{order.itemCount === 1 ? "" : "s"} · {order.paymentMethod}{" "}
                  <span
                    className={
                      order.paid
                        ? "ml-1 rounded-full bg-green-50 px-2 py-0.5 text-[10.5px] font-bold text-green-700"
                        : "ml-1 rounded-full bg-section px-2 py-0.5 text-[10.5px] font-bold text-plum-muted"
                    }
                  >
                    {order.paid ? "Paid" : "Unpaid"}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-line/60 pt-2 text-[12px] text-plum-muted">
                <span>{formatDate(order.createdAt)}</span>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="rounded-full border border-line px-3.5 py-1 font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                >
                  View
                </Link>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop table */}
      <div className="mt-6 hidden overflow-x-auto rounded-[20px] border border-line bg-white shadow-soft md:block">
        <table className="w-full min-w-[860px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-line bg-section/60 text-[12px] uppercase tracking-wide text-plum-muted">
              <th className="px-4 py-3 font-bold">Order</th>
              <th className="px-4 py-3 font-bold">Customer</th>
              <th className="px-4 py-3 font-bold">Placed</th>
              <th className="px-4 py-3 font-bold">Items</th>
              <th className="px-4 py-3 font-bold">Total</th>
              <th className="px-4 py-3 font-bold">Payment</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 text-right font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-plum-muted">
                  No orders found.
                </td>
              </tr>
            ) : (
              items.map((order) => (
                <tr key={order.id} className="border-b border-line/60 last:border-b-0">
                  <td className="px-4 py-3 font-mono text-[12.5px] font-semibold text-plum">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-plum-muted">{order.email}</td>
                  <td className="px-4 py-3 text-plum-muted">{formatDate(order.createdAt)}</td>
                  <td className="px-4 py-3 text-plum-muted">{order.itemCount}</td>
                  <td className="px-4 py-3 font-semibold text-plum">
                    {formatPrice(order.total)}
                  </td>
                  <td className="px-4 py-3 text-plum-muted">
                    {order.paymentMethod}
                    <span
                      className={
                        order.paid
                          ? "ml-2 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-green-700"
                          : "ml-2 rounded-full bg-section px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-plum-muted"
                      }
                    >
                      {order.paid ? "Paid" : "Unpaid"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                        STATUS_STYLES[order.status] ?? "bg-section text-plum-muted"
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                      >
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <nav className="mt-6 flex items-center gap-3 text-[13.5px] font-semibold">
          {page > 1 ? (
            <Link href={pageHref({ ...filter, page: page - 1 })} className="text-brand hover:underline">
              ← Previous
            </Link>
          ) : null}
          <span className="text-plum-muted">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={pageHref({ ...filter, page: page + 1 })} className="text-brand hover:underline">
              Next →
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
