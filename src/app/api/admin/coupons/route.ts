import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import { prisma } from "@/lib/prisma";
import { listCoupons } from "@/services/coupon.service";
import { logActivity } from "@/services/activity.service";

export const runtime = "nodejs";

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const coupons = await listCoupons();
  return NextResponse.json({ ok: true, coupons });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!code || code.length < 2 || code.length > 32) {
    return NextResponse.json({ error: "Coupon code must be 2–32 characters." }, { status: 400 });
  }

  const discountType = body.discountType === "PERCENT" ? "PERCENT" : "FLAT";
  const amount = Math.round(Number(body.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Discount amount must be positive." }, { status: 400 });
  }
  if (discountType === "PERCENT" && amount > 100) {
    return NextResponse.json({ error: "Percentage discount cannot exceed 100%." }, { status: 400 });
  }

  const minOrderInr = Math.max(0, Math.round(Number(body.minOrderInr ?? 0) || 0));
  const maxDiscountInr =
    body.maxDiscountInr !== null && body.maxDiscountInr !== undefined && body.maxDiscountInr !== ""
      ? Math.max(0, Math.round(Number(body.maxDiscountInr)))
      : null;
  const usageLimit =
    body.usageLimit !== null && body.usageLimit !== undefined && body.usageLimit !== ""
      ? Math.max(1, Math.round(Number(body.usageLimit)))
      : null;

  const startsAt = body.startsAt ? new Date(String(body.startsAt)) : null;
  const expiresAt = body.expiresAt ? new Date(String(body.expiresAt)) : null;

  try {
    const coupon = await prisma.coupon.create({
      data: {
        code,
        description: typeof body.description === "string" ? body.description.trim() || null : null,
        discountType,
        amount,
        minOrderInr,
        maxDiscountInr,
        usageLimit,
        startsAt: startsAt && !Number.isNaN(startsAt.getTime()) ? startsAt : null,
        expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
        isActive: body.isActive !== false,
      },
    });
    await logActivity({
      action: "CREATE",
      entityType: "COUPON",
      entityId: coupon.id,
      summary: `Created coupon ${coupon.code}`,
    });
    return NextResponse.json({ ok: true, coupon }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error && err.message.includes("Unique") ? "Coupon code already exists." : "Failed to create coupon.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
