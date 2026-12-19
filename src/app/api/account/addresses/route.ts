import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function owner() {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  if (!email) return null;
  const existing = await prisma.user.findUnique({ where: { email } });
  return existing ?? await prisma.user.upsert({
    where: { email }, update: {},
    create: { email, name: session?.user?.name?.slice(0, 120) || "Customer" },
  });
}

async function list(userId: string) {
  return prisma.address.findMany({
    where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: { id: true, type: true, name: true, mobile: true, line1: true, line2: true, city: true, state: true, pincode: true },
  });
}

function parseAddress(raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const b = raw as Record<string, unknown>;
  const clean = (key: string, max: number) => typeof b[key] === "string" ? (b[key] as string).trim().slice(0, max) : "";
  const data = {
    name: clean("name", 120), mobile: clean("mobile", 20), line1: clean("line1", 200),
    line2: clean("line2", 200) || null, city: clean("city", 80), state: clean("state", 80),
    pincode: clean("pincode", 12), type: b.type === "WORK" ? "WORK" as const : "HOME" as const,
  };
  return data.name && data.line1 && data.city && data.state &&
    /^[1-9]\d{5}$/.test(data.pincode) && /^(?:\+91)?[6-9]\d{9}$/.test(data.mobile.replace(/\s/g, "")) ? data : null;
}

export async function GET() {
  const user = await owner();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ addresses: await list(user.id) }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const user = await owner();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let b;
  try { b = await request.json(); } catch { return NextResponse.json({ error: "invalid_body" }, { status: 400 }); }
  if (!b || typeof b !== "object" || Array.isArray(b)) return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  const id = typeof b.id === "string" ? b.id : "";
  const action = b.action;
  if (!["add", "update", "remove", "default"].includes(action)) return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  const data = action === "add" || action === "update" ? parseAddress(b.address) : null;
  if ((action === "add" || action === "update") && !data) return NextResponse.json({ error: "Please enter a complete, valid address." }, { status: 400 });
  const result = await prisma.$transaction(async tx => {
    // Serialize a customer's changes; different customers remain independent.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`;
    if (action === "add" && data) {
      const count = await tx.address.count({ where: { userId: user.id } });
      if (count >= 30) return { status: 409, error: "Address limit reached." };
      const address = await tx.address.create({ data: { ...data, userId: user.id, isDefault: count === 0 } });
      return { status: 201, addressId: address.id };
    }
    const own = await tx.address.findFirst({ where: { id, userId: user.id } });
    if (!own) return { status: 404, error: "Address not found." };
    if (action === "update" && data) await tx.address.update({ where: { id }, data });
    if (action === "default") {
      await tx.address.updateMany({ where: { userId: user.id, isDefault: true }, data: { isDefault: false } });
      await tx.address.update({ where: { id }, data: { isDefault: true } });
    }
    if (action === "remove") {
      await tx.address.delete({ where: { id } });
      if (own.isDefault) {
        const next = await tx.address.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
        if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
      }
    }
    return { status: 200, addressId: id };
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ addresses: await list(user.id), addressId: result.addressId }, { status: result.status, headers: { "Cache-Control": "private, no-store" } });
}
