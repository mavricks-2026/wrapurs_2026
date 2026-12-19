import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderPaymentContext, markOrderPaid } from "@/services/order.service";
import { hasValidWebhookSignature, matchesCapturedPayment } from "@/services/payment/razorpay";

export const runtime = "nodejs";

/** Capture reconciliation also works when the browser was closed after payment. */
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });
  if (Number(request.headers.get("content-length") || 0) > 262144)
    return NextResponse.json({ error: "invalid_body" }, { status: 413 });
  const body = await request.text();
  if (Buffer.byteLength(body) > 262144) return NextResponse.json({ error: "invalid_body" }, { status: 413 });
  if (!hasValidWebhookSignature(body, request.headers.get("x-razorpay-signature") || "", secret))
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });

  let event;
  try { event = JSON.parse(body); } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (event?.event !== "payment.captured") return NextResponse.json({ ok: true, ignored: true });
  const payment = event?.payload?.payment?.entity;
  if (typeof payment?.id !== "string" || typeof payment?.order_id !== "string" ||
      payment.order_id.startsWith("order_mock_"))
    return NextResponse.json({ error: "invalid_payment" }, { status: 400 });
  const row = await prisma.order.findFirst({ where: { razorpayOrderId: payment.order_id } });
  if (!row) return NextResponse.json({ ok: true, ignored: true });
  const context = await getOrderPaymentContext(row.id);
  if (!context.ok) return NextResponse.json({ error: context.error }, { status: context.status });
  if (context.data.providerId !== "razorpay" || !matchesCapturedPayment(payment, {
    paymentId: payment.id, orderId: payment.order_id, amount: context.data.amount, currency: context.data.currency,
  })) return NextResponse.json({ error: "payment_mismatch" }, { status: 409 });
  const marked = await markOrderPaid({ orderId: row.id, paymentId: payment.id, storedRazorpayOrderId: payment.order_id });
  if (!marked.ok) return NextResponse.json({ error: marked.error }, { status: marked.status });
  // markOrderPaid is conditional and accepts repeat deliveries of the same payment.
  return NextResponse.json({ ok: true });
}
