import { NextResponse } from "next/server";
import { requireAdmin } from "@/services/admin/guard";
import {
  getAllBuiltinCustomizations,
  setBuiltinCustomization,
} from "@/services/personalization.service";

/** GET /api/admin/personalization — returns effective input configs for built-in products. */
export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const rules = await getAllBuiltinCustomizations();
  return NextResponse.json({ rules });
}

/** PATCH /api/admin/personalization — updates input config for one built-in product slug. */
export async function PATCH(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { slug, customizationConfig } = body as Record<string, unknown>;
  if (typeof slug !== "string" || !slug.trim()) {
    return NextResponse.json(
      { error: "validation", detail: "Product slug is required." },
      { status: 400 },
    );
  }

  const result = await setBuiltinCustomization(slug.trim(), customizationConfig);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, detail: result.detail },
      { status: result.status },
    );
  }

  return NextResponse.json({ rules: result.data });
}
