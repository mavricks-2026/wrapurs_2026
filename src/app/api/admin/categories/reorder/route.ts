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

  let body: { orderedIds?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const orderedIds = Array.isArray(body.orderedIds)
    ? body.orderedIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];

  if (orderedIds.length === 0) {
    return NextResponse.json({ error: "orderedIds must be a non-empty array." }, { status: 400 });
  }

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.category.update({
        where: { id },
        data: { sortOrder: index },
      }),
    ),
  );

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/studio");

  await logActivity({
    action: "REORDER",
    entityType: "CATEGORY",
    summary: `Reordered ${orderedIds.length} categories in top menu`,
  });

  return NextResponse.json({ ok: true });
}
