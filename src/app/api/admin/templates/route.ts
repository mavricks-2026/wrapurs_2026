import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/services/activity.service";
import type { Prisma } from "@prisma/client";

export const runtime = "nodejs";

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const templates = await prisma.customizationTemplate.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ ok: true, templates });
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  let body: { name?: unknown; description?: unknown; config?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 80) {
    return NextResponse.json({ error: "Template name must be 1–80 characters." }, { status: 400 });
  }
  if (!body.config || typeof body.config !== "object") {
    return NextResponse.json({ error: "Template config is required." }, { status: 400 });
  }

  const template = await prisma.customizationTemplate.upsert({
    where: { name },
    create: {
      name,
      description: typeof body.description === "string" ? body.description.trim() || null : null,
      config: body.config as Prisma.InputJsonValue,
    },
    update: {
      description: typeof body.description === "string" ? body.description.trim() || null : null,
      config: body.config as Prisma.InputJsonValue,
    },
  });

  await logActivity({
    action: "SAVE_TEMPLATE",
    entityType: "TEMPLATE",
    entityId: template.id,
    summary: `Saved customization template "${template.name}"`,
  });

  return NextResponse.json({ ok: true, template }, { status: 201 });
}
