import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { customerUploadNames, guestUploadHash, ownsUpload } from "@/lib/customer-upload";

export const runtime = "nodejs";

function daysSince(date: Date): number {
  const diff = Date.now() - date.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productSlug = searchParams.get("slug")?.trim();
  const productId = searchParams.get("productId")?.trim();

  if (!productSlug && !productId) {
    return NextResponse.json({ error: "Missing product slug or id" }, { status: 400 });
  }

  const product = await prisma.product.findFirst({
    where: productId ? { id: productId } : { slug: productSlug! },
    select: { id: true },
  });

  if (!product) {
    return NextResponse.json({ reviews: [] });
  }

  const rows = await prisma.productReview.findMany({
    where: { productId: product.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({
    reviews: rows.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      name: r.authorName,
      location: r.authorLocation || "India",
      daysAgo: daysSince(r.createdAt),
      rating: r.rating,
      image: r.imageUrl || undefined,
    })),
  });
}

export async function POST(request: Request) {
  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const productSlug = typeof payload.productSlug === "string" ? payload.productSlug.trim() : "";
  const productId = typeof payload.productId === "string" ? payload.productId.trim() : "";
  const title = typeof payload.title === "string" ? payload.title.trim().slice(0, 120) : "";
  const body = typeof payload.body === "string" ? payload.body.trim().slice(0, 1500) : "";
  const authorName =
    typeof payload.authorName === "string" ? payload.authorName.trim().slice(0, 60) : "";
  const authorLocation =
    typeof payload.authorLocation === "string" ? payload.authorLocation.trim().slice(0, 60) : "";
  const imageUrl =
    typeof payload.imageUrl === "string" && payload.imageUrl.trim()
      ? payload.imageUrl.trim().slice(0, 500)
      : null;
  const rawRating = Number(payload.rating);
  const rating = Number.isInteger(rawRating) && rawRating >= 1 && rawRating <= 5 ? rawRating : 0;

  if (!productSlug && !productId) {
    return NextResponse.json({ error: "Product identifier is required." }, { status: 400 });
  }
  if (!rating || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Please select a star rating from 1 to 5." }, { status: 400 });
  }
  if (authorName.length < 2) {
    return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  }
  if (title.length < 2) {
    return NextResponse.json({ error: "Please enter a review headline." }, { status: 400 });
  }
  if (body.length < 5) {
    return NextResponse.json(
      { error: "Please write at least a short sentence for your review." },
      { status: 400 },
    );
  }

  const product = await prisma.product.findFirst({
    where: {
      OR: [
        ...(productId ? [{ id: productId }] : []),
        ...(productSlug ? [{ slug: productSlug }] : []),
      ],
    },
    select: { id: true },
  });

  if (!product) {
    return NextResponse.json(
      { error: "Product not found in database. Cannot save review." },
      { status: 404 },
    );
  }

  const session = await auth().catch(() => null);
  const userId = session?.user?.id ?? null;
  // Review photos are intentionally made public only by the uploader.
  const file = customerUploadNames(imageUrl)[0];
  if (imageUrl && !file) return NextResponse.json({ error: "Upload a review photo first." }, { status: 400 });
  if (file) {
    const upload = await prisma.customerUpload.findUnique({ where: { filename: file } });
    if (!upload || !ownsUpload(upload, session?.user?.email, await guestUploadHash()))
      return NextResponse.json({ error: "Photo not accessible." }, { status: 400 });
  }

  const created = await prisma.$transaction(async tx => {
    if (file) await tx.customerUpload.update({ where: { filename: file }, data: { publicReview: true } });
    return tx.productReview.create({
    data: {
      productId: product.id,
      userId,
      title,
      body,
      authorName,
      authorLocation: authorLocation || "India",
      rating,
      imageUrl,
    },
    });
  });

  return NextResponse.json({
    ok: true,
    review: {
      id: created.id,
      title: created.title,
      body: created.body,
      name: created.authorName,
      location: created.authorLocation || "India",
      daysAgo: 0,
      rating: created.rating,
      image: created.imageUrl || undefined,
    },
  });
}
