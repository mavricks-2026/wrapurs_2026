import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import { duplicateProduct } from "@/services/product-admin.service";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  const result = await duplicateProduct(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, detail: result.detail }, { status: result.status });
  }
  return NextResponse.json({ ok: true, product: result.data }, { status: 201 });
}
