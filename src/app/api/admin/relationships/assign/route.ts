import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/services/admin/guard";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/services/activity.service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { productId?: unknown; tag?: unknown; assigned?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const productId = typeof body.productId === "string" ? body.productId.trim() : "";
  const rawTag = typeof body.tag === "string" ? body.tag.trim().toLowerCase() : "";
  const tag = rawTag.replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  const assigned = Boolean(body.assigned);

  if (!productId || !tag) {
    return NextResponse.json({ error: "productId and tag are required." }, { status: 400 });
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, title: true, tags: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const existing = product.tags ?? [];
  const nextTags = assigned
    ? Array.from(new Set([...existing, tag]))
    : existing.filter((t) => t.toLowerCase() !== tag);

  await prisma.product.update({
    where: { id: productId },
    data: { tags: nextTags },
  });

  revalidatePath("/shop");
  revalidatePath("/admin/studio");
  revalidatePath("/admin/products");

  await logActivity({
    action: assigned ? "ASSIGN_TAG" : "REMOVE_TAG",
    entityType: "PRODUCT",
    entityId: product.id,
    summary: `${assigned ? "Added" : "Removed"} relationship tag "${tag}" on "${product.title}"`,
  });

  return NextResponse.json({ ok: true, tags: nextTags });
}
