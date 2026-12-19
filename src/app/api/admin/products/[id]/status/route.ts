import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import { PRODUCT_STATUSES, toggleProductStatus } from "@/services/product-admin.service";
import type { ProductStatus } from "@prisma/client";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  let body: { status?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const status = typeof body.status === "string" ? body.status : "";
  if (!PRODUCT_STATUSES.includes(status as ProductStatus)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const result = await toggleProductStatus(id, status as ProductStatus);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, detail: result.detail }, { status: result.status });
  }
  return NextResponse.json({ ok: true, product: result.data });
}
