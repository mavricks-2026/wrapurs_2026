import { NextResponse } from "next/server";
import { createUser, findUserByEmail } from "@/services/auth/user-store";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/auth/register — persists a CUSTOMER with a hashed password.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { name, email, password, phone } = (body ?? {}) as Record<string, unknown>;
  const nameStr = typeof name === "string" ? name.trim() : "";
  const emailStr = typeof email === "string" ? email.trim() : "";
  const passwordStr = typeof password === "string" ? password : "";
  const phoneStr = typeof phone === "string" ? phone.trim() : undefined;

  if (!nameStr || !emailStr || !passwordStr) {
    return NextResponse.json({ error: "required" }, { status: 400 });
  }
  if (emailStr.length > 254 || !EMAIL_RE.test(emailStr)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  if (passwordStr.length < 8) {
    return NextResponse.json({ error: "weak_password" }, { status: 400 });
  }
  if (nameStr.length > 120 || passwordStr.length > 1024 || (phoneStr?.length ?? 0) > 30) {
    return NextResponse.json({ error: "invalid_length" }, { status: 400 });
  }

  try {
    if (await findUserByEmail(emailStr)) return NextResponse.json({ error: "exists" }, { status: 409 });
    const user = await createUser({ name: nameStr, email: emailStr, password: passwordStr, phone: phoneStr });
    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "user_exists") {
      return NextResponse.json({ error: "exists" }, { status: 409 });
    }
    return NextResponse.json({ error: "network" }, { status: 500 });
  }
}
