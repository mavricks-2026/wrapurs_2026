import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await context.params;
  await prisma.customizationTemplate.delete({ where: { id } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
