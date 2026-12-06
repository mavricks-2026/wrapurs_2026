import { listCoupons } from "@/services/coupon.service";
import { CouponsManager } from "./CouponsManager";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const coupons = await listCoupons();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold text-plum">Coupons & Discounts</h1>
        <p className="mt-1 text-[14px] text-plum-muted">
          Create promo codes, minimum order rules, expiry dates, and usage limits.
        </p>
      </div>

      <CouponsManager
        initialCoupons={coupons.map((c) => ({
          ...c,
          startsAt: c.startsAt ? c.startsAt.toISOString() : null,
          expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
          createdAt: c.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
