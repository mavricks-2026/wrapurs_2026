import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { requireAdmin } from "@/services/admin/guard";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
]);

const MAX_IMAGE_SIZE = 12 * 1024 * 1024; // 12MB
const MAX_VIDEO_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(request: Request) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form_data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "no_file" }, { status: 400 });
  }

  const blob = file as File;
  const originalName = blob.name || "upload";
  const rawExt = path.extname(originalName).toLowerCase();
  const rawType = (blob.type || "").toLowerCase();

  const isVideo =
    ALLOWED_VIDEO_TYPES.has(rawType) ||
    rawType.startsWith("video/") ||
    [".mp4", ".webm", ".mov", ".m4v"].includes(rawExt);
  const isImage = !isVideo && (ALLOWED_IMAGE_TYPES.has(rawType) || rawType.startsWith("image/"));

  if (!isImage && !isVideo) {
    return NextResponse.json(
      {
        error: "invalid_type",
        message: "Only image files (JPEG, PNG, WEBP, GIF, SVG) or video files (MP4, WEBM, MOV) are allowed.",
      },
      { status: 400 },
    );
  }

  const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
  if (blob.size > maxSize) {
    return NextResponse.json(
      {
        error: "file_too_large",
        message: isVideo ? "Video file exceeds 25MB limit." : "Image file exceeds 12MB limit.",
      },
      { status: 400 },
    );
  }

  const mimeType =
    rawType ||
    (isVideo
      ? rawExt === ".webm"
        ? "video/webm"
        : rawExt === ".mov"
          ? "video/quicktime"
          : "video/mp4"
      : "image/jpeg");

  const fallbackExt = isVideo
    ? ".mp4"
    : mimeType === "image/png"
      ? ".png"
      : mimeType === "image/webp"
        ? ".webp"
        : ".jpg";
  const extension = rawExt || fallbackExt;

  const safeBase = path
    .basename(originalName, rawExt)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 35);

  const filename = `${Date.now()}-${safeBase || "upload"}${extension}`;
  const buffer = Buffer.from(await blob.arrayBuffer());

  let saved = false;

  // 1. Persist to Neon PostgreSQL database (reliable in Vercel & cloud serverless)
  try {
    await prisma.uploadedFile.upsert({
      where: { filename },
      update: { data: buffer, mimeType, size: blob.size },
      create: { filename, mimeType, data: buffer, size: blob.size },
    });
    saved = true;
  } catch (dbErr) {
    console.warn("Database file save warning:", dbErr);
  }

  // 2. Also save to local public/uploads if filesystem is writable (local development)
  try {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, filename), buffer);
    saved = true;
  } catch {
    // Expected on Vercel's read-only serverless environment
  }

  if (!saved) {
    return NextResponse.json(
      {
        error: "save_failed",
        message: "Failed to persist media file. Please verify DATABASE_URL is configured.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    url: `/uploads/${filename}`,
    filename,
    kind: isVideo ? "video" : "image",
    size: blob.size,
  });
}
