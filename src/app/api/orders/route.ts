import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createOrder, parseCreateOrderInput } from "@/services/order.service";
import { guestUploadHash } from "@/lib/customer-upload";

/**
 * POST /api/orders
 *
 * Creates an UNPAID order from the signed-in customer's cart. The client may only
 * send product slugs, quantities, an address and a payment method — every price
 * and total is recomputed on the server (services/pricing.service.ts), the email
 * comes from the authenticated session, and the paid flag is always false here.
 */

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json(
      { error: "unauthorized", detail: "Please sign in to place an order." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const parsed = parseCreateOrderInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, detail: parsed.detail },
      { status: parsed.status },
    );
  }

  const result = await createOrder({
    ...parsed.data,
    email: session.user.email.trim().toLowerCase(),
    guestUploadHash: await guestUploadHash(),
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, detail: result.detail },
      { status: result.status },
    );
  }

  return NextResponse.json({ order: result.data }, { status: 201 });
}
