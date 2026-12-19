import { NextResponse } from "next/server";
import { validateAndCalculateCoupon } from "@/services/coupon.service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { code?: unknown; subtotal?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ valid: false, message: "Invalid request." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ valid: false, message: "Invalid request." }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code : "";
  const subtotal = typeof body.subtotal === "number" && Number.isFinite(body.subtotal) ? body.subtotal : 0;

  const result = await validateAndCalculateCoupon(code, subtotal);
  if (!result.valid) {
    return NextResponse.json({
      valid: false,
      code: null,
      discountInr: 0,
      message: result.message ?? "Invalid coupon code.",
    });
  }

  return NextResponse.json(result);
}
