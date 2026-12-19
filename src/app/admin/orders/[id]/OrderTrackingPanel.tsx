"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AdminSelect } from "@/components/admin/AdminSelect";

export function OrderTrackingPanel({
  orderId,
  initialCourierName,
  initialTrackingNumber,
  initialTrackingUrl,
  initialRefundStatus,
  initialRefundNotes,
}: {
  orderId: string;
  initialCourierName: string | null;
  initialTrackingNumber: string | null;
  initialTrackingUrl: string | null;
  initialRefundStatus: string | null;
  initialRefundNotes: string | null;
}) {
  const router = useRouter();
  const [courierName, setCourierName] = useState(initialCourierName ?? "");
  const [trackingNumber, setTrackingNumber] = useState(initialTrackingNumber ?? "");
  const [trackingUrl, setTrackingUrl] = useState(initialTrackingUrl ?? "");
  const [refundStatus, setRefundStatus] = useState(initialRefundStatus ?? "NONE");
  const [refundNotes, setRefundNotes] = useState(initialRefundNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courierName,
          trackingNumber,
          trackingUrl,
          refundStatus: refundStatus === "NONE" ? "" : refundStatus,
          refundNotes,
        }),
      });
      if (res.ok) {
        setSavedMsg("Saved tracking & refund details.");
        router.refresh();
      } else {
        setSavedMsg("Failed to update details.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-[20px] border border-line bg-white p-5 shadow-soft"
    >
      <h2 className="font-display text-[19px] text-plum">Shipping &amp; Tracking</h2>
      <div className="mt-3 flex flex-col gap-2.5 text-[13px]">
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-plum-muted">Courier Partner</span>
          <input
            type="text"
            value={courierName}
            onChange={(e) => setCourierName(e.target.value)}
            placeholder="Delhivery / BlueDart / DTDC"
            className="rounded-xl border border-line bg-surface px-3 py-2 text-plum outline-none focus:border-brand"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-plum-muted">Tracking ID / AWB</span>
          <input
            type="text"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder="AWB123456789"
            className="rounded-xl border border-line bg-surface px-3 py-2 font-mono text-plum outline-none focus:border-brand"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-plum-muted">Tracking URL</span>
          <input
            type="url"
            value={trackingUrl}
            onChange={(e) => setTrackingUrl(e.target.value)}
            placeholder="https://www.delhivery.com/track/..."
            className="rounded-xl border border-line bg-surface px-3 py-2 text-plum outline-none focus:border-brand"
          />
        </label>
      </div>

      <h3 className="mt-5 font-display text-[17px] text-plum">Refund Record (manual)</h3>
      <div className="mt-2.5 flex flex-col gap-2.5 text-[13px]">
        <div className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-plum-muted">Refund Status</span>
          <AdminSelect
            value={refundStatus}
            onChange={(val) => setRefundStatus(val)}
            options={[
              { value: "NONE", label: "None" },
              { value: "PENDING", label: "Refund Pending" },
              { value: "REVIEW_REQUIRED", label: "Payment reconciliation required" },
              { value: "REFUNDED", label: "Refunded" },
            ]}
          />
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-plum-muted">Refund Notes / Ref</span>
          <textarea
            rows={2}
            value={refundNotes}
            onChange={(e) => setRefundNotes(e.target.value)}
            placeholder="Razorpay refund id or reason…"
            className="rounded-xl border border-line bg-surface px-3 py-2 text-plum outline-none focus:border-brand"
          />
        </label>
      </div>

      {savedMsg ? (
        <p className="mt-2.5 text-[12px] font-semibold text-brand-dark">{savedMsg}</p>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="mt-4 w-full rounded-full bg-brand px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
      >
        {saving ? "Saving…" : "Save Tracking & Refund"}
      </button>
    </form>
  );
}
