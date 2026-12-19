import { prisma } from "@/lib/prisma";
import type { Coupon, CouponDiscountType } from "@prisma/client";

export type CouponValidationResult =
  | {
      valid: true;
      code: string;
      discountInr: number;
      coupon: {
        id: string;
        code: string;
        discountType: CouponDiscountType;
        amount: number;
        description: string | null;
      };
    }
  | {
      valid: false;
      code: string | null;
      discountInr: number;
      message: string | null;
    };

export async function ensureDefaultCoupon(): Promise<void> {
  try {
    const count = await prisma.coupon.count();
    if (count === 0) {
      await prisma.coupon.create({
        data: {
          code: "WRAP10",
          description: "Flat ₹100 off on your personalized keepsake order",
          discountType: "FLAT",
          amount: 100,
          minOrderInr: 0,
          isActive: true,
        },
      });
    }
  } catch {
    // Ignore if DB unavailable
  }
}

export async function validateAndCalculateCoupon(
  rawCode: string | null | undefined,
  subtotalInr: number,
): Promise<CouponValidationResult> {
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  if (!code) {
    return { valid: false, code: null, discountInr: 0, message: null };
  }

  await ensureDefaultCoupon();

  const coupon = await prisma.coupon.findUnique({ where: { code } });
  return evaluateCoupon(coupon, subtotalInr);
}

/** Pure evaluation shared by price quotes and transaction-time redemption. */
export function evaluateCoupon(coupon: Coupon | null, subtotalInr: number): CouponValidationResult {
  if (!coupon) {
    return { valid: false, code: null, discountInr: 0, message: "Invalid coupon code." };
  }
  if (!coupon.isActive) {
    return { valid: false, code: null, discountInr: 0, message: "This coupon is currently inactive." };
  }
  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    return { valid: false, code: null, discountInr: 0, message: "This coupon is not active yet." };
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { valid: false, code: null, discountInr: 0, message: "This coupon has expired." };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, code: null, discountInr: 0, message: "This coupon usage limit has been reached." };
  }
  if (subtotalInr < coupon.minOrderInr) {
    return {
      valid: false,
      code: null,
      discountInr: 0,
      message: `Minimum order of ₹${coupon.minOrderInr} required for ${coupon.code}.`,
    };
  }

  let discountInr =
    coupon.discountType === "PERCENT"
      ? Math.round((subtotalInr * coupon.amount) / 100)
      : coupon.amount;

  if (coupon.maxDiscountInr !== null && discountInr > coupon.maxDiscountInr) {
    discountInr = coupon.maxDiscountInr;
  }
  discountInr = Math.max(0, Math.min(discountInr, subtotalInr));

  return {
    valid: true,
    code: coupon.code,
    discountInr,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      discountType: coupon.discountType,
      amount: coupon.amount,
      description: coupon.description,
    },
  };
}

export async function listCoupons(): Promise<Coupon[]> {
  await ensureDefaultCoupon();
  return prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
}
