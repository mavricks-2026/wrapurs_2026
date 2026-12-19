import { NextResponse } from "next/server";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { resolveUploadType, matchesUploadContent } from "@/lib/upload-types";
import { requireAdmin } from "@/services/admin/guard";
import { persistUploadedFile } from "@/lib/upload-storage";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 12 * 1024 * 1024; // 12MB
const MAX_VIDEO_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(request: Request) {
  const isAdmin = await requireAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (Number(request.headers.get("content-length") || 0) > 27 * 1024 * 1024)
    return NextResponse.json({ error: "file_too_large" }, { status: 413 });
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

  const type = resolveUploadType(rawExt, rawType);
  if (!type || (type.kind !== "image" && type.kind !== "video")) {
    return NextResponse.json({ error: "invalid_type", message: "A supported image or video is required." }, { status: 400 });
  }
  const { kind, mimeType } = type;
  const isVideo = kind === "video";
  const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
  if (blob.size === 0 || blob.size > maxSize) {
    return NextResponse.json(
      {
        error: "file_too_large",
        message: isVideo ? "Video file exceeds 25MB limit." : "Image file exceeds 12MB limit.",
      },
      { status: 400 },
    );
  }

  const safeBase = path
    .basename(originalName, rawExt)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 35);

  const filename = `${Date.now()}-${randomUUID()}-${safeBase || "upload"}${rawExt}`;
  const buffer = Buffer.from(await blob.arrayBuffer());
  if (!matchesUploadContent(rawExt, buffer)) return NextResponse.json({ error: "invalid_content", message: "File content does not match its extension." }, { status: 400 });

  const saved = await persistUploadedFile({
    filename,
    mimeType,
    buffer,
    size: blob.size,
  });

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
