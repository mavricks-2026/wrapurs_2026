import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import {
  getAdminOverviewStats,
  getDashboardRevenueAndTasks,
} from "@/services/order-admin.service";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin Dashboard" };

const STATUS_BADGE: Record<string, { label: string; style: string }> = {
  PLACED: { label: "New Order", style: "bg-amber-50 text-amber-700" },
  PROCESSING: { label: "Preparing", style: "bg-blue-50 text-blue-700" },
  SHIPPED: { label: "Shipped", style: "bg-indigo-50 text-indigo-700" },
  DELIVERED: { label: "Delivered", style: "bg-green-50 text-green-700" },
  CANCELLED: { label: "Cancelled", style: "bg-red-50 text-red-700" },
};

export default async function AdminDashboardPage() {
  const [session, stats, rev] = await Promise.all([
    auth(),
    getAdminOverviewStats(),
    getDashboardRevenueAndTasks(),
  ]);
  const name = session?.user?.name ?? "Admin";

  return (
    <div className="flex flex-col gap-6">
      {/* Studio Hero Banner */}
      <section className="flex flex-col justify-between gap-5 rounded-[24px] border border-brand/25 bg-gradient-to-br from-white via-white to-section p-6 shadow-soft sm:flex-row sm:items-center">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[11.5px] font-bold uppercase tracking-wide text-brand">
            ✨ Welcome back, {name}
          </span>
          <h1 className="mt-2.5 font-display text-[30px] leading-tight text-plum sm:text-[36px]">
            Edit Your Website Visually
          </h1>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-plum-muted">
            See your live WrapUrs store and click directly on banners, hero photos, categories, or
            product cards to edit, add items, or change customer photo &amp; music options.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 sm:shrink-0">
          <Link
            href="/admin/studio"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-[14px] font-bold text-white shadow-soft transition-colors hover:bg-brand-dark"
          >
            <span>✨ Open Visual Store Editor</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/admin/products?new=1"
            className="rounded-full border border-line bg-white px-5 py-3 text-[13.5px] font-bold text-plum transition-colors hover:border-brand hover:text-brand"
          >
            + Add Product
          </Link>
        </div>
      </section>

      {/* Live Store Metrics */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Link
          href="/admin/orders?status=PLACED"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            New Orders Waiting
          </p>
          <p className="mt-1 font-display text-[34px] leading-none text-brand">
            {stats.placedCount}
          </p>
          <p className="mt-2 text-[12px] font-semibold text-brand-dark">Review &amp; pack →</p>
        </Link>

        <Link
          href="/admin/orders?status=PROCESSING"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            Currently Preparing
          </p>
          <p className="mt-1 font-display text-[34px] leading-none text-plum">
            {stats.processingCount}
          </p>
          <p className="mt-2 text-[12px] text-plum-muted">In crafting queue</p>
        </Link>

        <Link
          href="/admin/products"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            Active Store Products
          </p>
          <p className="mt-1 font-display text-[34px] leading-none text-plum">
            {stats.activeProductCount}
          </p>
          <p className="mt-2 text-[12px] text-plum-muted">Live on storefront →</p>
        </Link>

        <Link
          href="/admin/categories"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            Categories
          </p>
          <p className="mt-1 font-display text-[34px] leading-none text-plum">
            {stats.categoryCount}
          </p>
          <p className="mt-2 text-[12px] text-plum-muted">Manage collections →</p>
        </Link>
      </section>

      {/* Revenue & Action Queue */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Link
          href="/admin/reports"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            Total Paid Revenue
          </p>
          <p className="mt-1 font-display text-[28px] leading-none text-emerald-700">
            {formatPrice(rev.paidRevenueInr)}
          </p>
          <p className="mt-2 text-[12px] text-plum-muted">View sales reports →</p>
        </Link>

        <Link
          href="/admin/reports"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            30-Day Sales
          </p>
          <p className="mt-1 font-display text-[28px] leading-none text-plum">
            {formatPrice(rev.revenue30dInr)}
          </p>
          <p className="mt-2 text-[12px] text-plum-muted">{rev.totalOrdersCount} total orders</p>
        </Link>

        <Link
          href="/admin/payments"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            Pending Payments
          </p>
          <p className="mt-1 font-display text-[28px] leading-none text-amber-700">
            {rev.pendingPaymentCount}
          </p>
          <p className="mt-2 text-[12px] text-plum-muted">COD &amp; unpaid orders →</p>
        </Link>

        <Link
          href="/admin/products?status=DRAFT"
          className="rounded-[20px] border border-line bg-white p-4 shadow-soft transition-colors hover:border-brand"
        >
          <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
            Pending Tasks
          </p>
          <p className="mt-1 font-display text-[28px] leading-none text-plum">
            {rev.draftProductCount + rev.lowStockCount}
          </p>
          <p className="mt-2 text-[12px] text-plum-muted">
            {rev.draftProductCount} drafts · {rev.lowStockCount} low stock
          </p>
        </Link>
      </section>

      {/* Recent Orders + Quick Workspaces */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[22px] border border-line bg-white p-5 shadow-soft lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[22px] text-plum">Recent Customer Orders</h2>
              <p className="text-[13px] text-plum-muted">
                Latest orders placed on your store ({stats.totalOrders} total).
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-semibold text-plum hover:border-brand hover:text-brand"
            >
              All orders →
            </Link>
          </div>

          {stats.recentOrders.length === 0 ? (
            <div className="mt-4 rounded-[16px] border border-dashed border-line bg-surface/60 p-6 text-center text-[13.5px] text-plum-muted">
              No orders yet. New orders will appear here with customer photos and customization
              notes.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-line/60">
              {stats.recentOrders.map((order) => {
                const badge = STATUS_BADGE[order.status] ?? {
                  label: order.status,
                  style: "bg-section text-plum-muted",
                };
                return (
                  <Link
                    key={order.id}
                    href={`/admin/orders/${order.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 transition-colors hover:bg-surface/60 px-2 rounded-[10px]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[13px] font-bold text-plum">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase ${badge.style}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="truncate text-[12.5px] text-plum-muted">
                        {order.email} · {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-plum">{formatPrice(order.total)}</p>
                      <p className="text-[11.5px] text-plum-muted">
                        {order.paid ? "Paid" : order.paymentMethod}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3 rounded-[22px] border border-line bg-white p-5 shadow-soft lg:col-span-5">
          <h2 className="font-display text-[22px] text-plum">Quick Tools</h2>
          <Link
            href="/admin/studio"
            className="rounded-[16px] border border-brand/25 bg-section/70 p-4 transition-colors hover:border-brand"
          >
            <p className="font-bold text-brand-dark">✨ Visual Store Editor</p>
            <p className="mt-0.5 text-[13px] text-plum-muted">
              Click any banner, hero photo, category, or product right on the storefront preview.
            </p>
          </Link>
          <Link
            href="/admin/products"
            className="rounded-[16px] border border-line bg-surface/60 p-4 transition-colors hover:border-brand"
          >
            <p className="font-bold text-plum">📦 Products &amp; Customer Inputs</p>
            <p className="mt-0.5 text-[13px] text-plum-muted">
              Manage pricing, photos, and Photo / Name / Music rules in a list view.
            </p>
          </Link>
          <Link
            href="/admin/categories"
            className="rounded-[16px] border border-line bg-surface/60 p-4 transition-colors hover:border-brand"
          >
            <p className="font-bold text-plum">🗂 Categories &amp; Sub-categories</p>
            <p className="mt-0.5 text-[13px] text-plum-muted">
              Organize storefront collections and sub-menus shown in the top bar.
            </p>
          </Link>
          <Link
            href="/admin/settings"
            className="rounded-[16px] border border-line bg-surface/60 p-4 transition-colors hover:border-brand"
          >
            <p className="font-bold text-plum">🎨 Full Theme &amp; Contact Settings</p>
            <p className="mt-0.5 text-[13px] text-plum-muted">
              Fine-tune brand colors, WhatsApp number, email, and announcement bar.
            </p>
          </Link>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link
              href="/admin/coupons"
              className="rounded-xl border border-line bg-surface/60 px-3 py-2 text-[12.5px] font-semibold text-plum hover:border-brand hover:text-brand"
            >
              🎟 Coupons
            </Link>
            <Link
              href="/admin/customers"
              className="rounded-xl border border-line bg-surface/60 px-3 py-2 text-[12.5px] font-semibold text-plum hover:border-brand hover:text-brand"
            >
              👥 Customers
            </Link>
            <Link
              href="/admin/payments"
              className="rounded-xl border border-line bg-surface/60 px-3 py-2 text-[12.5px] font-semibold text-plum hover:border-brand hover:text-brand"
            >
              💳 Payments
            </Link>
            <Link
              href="/admin/reports"
              className="rounded-xl border border-line bg-surface/60 px-3 py-2 text-[12.5px] font-semibold text-plum hover:border-brand hover:text-brand"
            >
              📊 Reports &amp; CSV
            </Link>
            <Link
              href="/admin/activity"
              className="col-span-2 rounded-xl border border-line bg-surface/60 px-3 py-2 text-[12.5px] font-semibold text-plum hover:border-brand hover:text-brand"
            >
              📜 Activity &amp; Audit Logs
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
