import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/services/activity.service";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (typeof body.description === "string") data.description = body.description.trim() || null;
  if (body.discountType === "FLAT" || body.discountType === "PERCENT") data.discountType = body.discountType;
  if (body.amount !== undefined) {
    const amt = Math.round(Number(body.amount));
    if (Number.isFinite(amt) && amt > 0) data.amount = amt;
  }
  if (body.minOrderInr !== undefined) {
    data.minOrderInr = Math.max(0, Math.round(Number(body.minOrderInr) || 0));
  }
  if (body.maxDiscountInr !== undefined) {
    data.maxDiscountInr =
      body.maxDiscountInr === null || body.maxDiscountInr === ""
        ? null
        : Math.max(0, Math.round(Number(body.maxDiscountInr)));
  }
  if (body.usageLimit !== undefined) {
    data.usageLimit =
      body.usageLimit === null || body.usageLimit === ""
        ? null
        : Math.max(1, Math.round(Number(body.usageLimit)));
  }

  try {
    const coupon = await prisma.coupon.update({ where: { id }, data });
    await logActivity({
      action: "UPDATE",
      entityType: "COUPON",
      entityId: coupon.id,
      summary: `Updated coupon ${coupon.code}`,
    });
    return NextResponse.json({ ok: true, coupon });
  } catch {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  try {
    const deleted = await prisma.coupon.delete({ where: { id } });
    await logActivity({
      action: "DELETE",
      entityType: "COUPON",
      entityId: deleted.id,
      summary: `Deleted coupon ${deleted.code}`,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
}
