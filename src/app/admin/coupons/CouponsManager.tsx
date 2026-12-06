"use client";

import { useState } from "react";
import type { CouponDiscountType } from "@prisma/client";

export type AdminCouponItem = {
  id: string;
  code: string;
  description: string | null;
  discountType: CouponDiscountType;
  amount: number;
  minOrderInr: number;
  maxDiscountInr: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export function CouponsManager({ initialCoupons }: { initialCoupons: AdminCouponItem[] }) {
  const [coupons, setCoupons] = useState<AdminCouponItem[]>(initialCoupons);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<CouponDiscountType>("FLAT");
  const [amount, setAmount] = useState("100");
  const [minOrderInr, setMinOrderInr] = useState("0");
  const [maxDiscountInr, setMaxDiscountInr] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim() || null,
          discountType,
          amount: Number(amount),
          minOrderInr: Number(minOrderInr || 0),
          maxDiscountInr: maxDiscountInr ? Number(maxDiscountInr) : null,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          expiresAt: expiresAt || null,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.coupon) {
        setError(data.error ?? "Could not create coupon.");
      } else {
        setCoupons((prev) => [data.coupon, ...prev]);
        setCode("");
        setDescription("");
        setAmount("100");
        setMinOrderInr("0");
        setMaxDiscountInr("");
        setUsageLimit("");
        setExpiresAt("");
      }
    } catch {
      setError("Network error while creating coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(coupon: AdminCouponItem) {
    const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !coupon.isActive }),
    });
    const data = await res.json();
    if (res.ok && data.coupon) {
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? data.coupon : c)));
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this coupon permanently?")) return;
    const res = await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCoupons((prev) => prev.filter((c) => c.id !== id));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border border-line bg-white p-5 shadow-card"
      >
        <h2 className="font-display text-[20px] font-semibold text-plum">Create Coupon</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Code *
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="FESTIVE15"
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] font-mono uppercase text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Discount Type
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
            >
              <option value="FLAT">Flat (₹)</option>
              <option value="PERCENT">Percentage (%)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Amount ({discountType === "PERCENT" ? "%" : "₹"}) *
            <input
              type="number"
              required
              min={1}
              max={discountType === "PERCENT" ? 100 : undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Min Order (₹)
            <input
              type="number"
              min={0}
              value={minOrderInr}
              onChange={(e) => setMinOrderInr(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Max Discount Cap (₹)
            <input
              type="number"
              min={0}
              placeholder="Optional"
              value={maxDiscountInr}
              onChange={(e) => setMaxDiscountInr(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Usage Limit
            <input
              type="number"
              min={1}
              placeholder="Unlimited"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Expires At
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Description
            <input
              type="text"
              placeholder="Short promo note"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
            />
          </label>
        </div>

        {error ? <p className="mt-3 text-[13px] font-semibold text-rose-600">{error}</p> : null}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-brand px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
          >
            {saving ? "Saving…" : "+ Create Coupon"}
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-line bg-section text-[11.5px] font-semibold uppercase tracking-wider text-plum-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Rules</th>
                <th className="px-4 py-3">Uses</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-plum-muted">
                    No coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-section/40">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-plum">{c.code}</p>
                      {c.description ? (
                        <p className="text-[11.5px] text-plum-muted">{c.description}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-semibold text-brand-dark">
                      {c.discountType === "PERCENT" ? `${c.amount}% off` : `₹${c.amount} off`}
                      {c.maxDiscountInr ? (
                        <span className="ml-1 text-[11px] text-plum-muted">
                          (max ₹{c.maxDiscountInr})
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-plum-muted">
                      {c.minOrderInr > 0 ? `Min ₹${c.minOrderInr}` : "No minimum"}
                      {c.expiresAt ? ` · Exp ${c.expiresAt.slice(0, 10)}` : ""}
                    </td>
                    <td className="px-4 py-3 font-mono text-plum">
                      {c.usedCount}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          c.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {c.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="text-[12px] font-semibold text-rose-600 hover:underline"
                      >
                        Delete
                      </button>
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
