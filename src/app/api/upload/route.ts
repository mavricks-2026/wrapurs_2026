import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/svg+xml",
]);

const AUDIO_MIME_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/webm",
]);

const VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
]);

const DOC_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/x-zip-compressed",
]);

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_AUDIO_SIZE = 12 * 1024 * 1024; // 12 MB
const MAX_VIDEO_SIZE = 20 * 1024 * 1024; // 20 MB (subject to host request cap)
const MAX_FILE_SIZE = 12 * 1024 * 1024; // 12 MB

/**
 * POST /api/upload — public customer upload endpoint for personalization
 * images, signatures/crops, artwork/PDF files, audio clips, and video clips.
 * Persists files to PostgreSQL `UploadedFile` (serving via /uploads/[filename]).
 */
export async function POST(request: Request) {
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
  const rawType = (blob.type || "").toLowerCase();
  const originalName = blob.name || "keepsake-upload";
  const rawExt = path.extname(originalName).toLowerCase();

  const isVideo =
    VIDEO_MIME_TYPES.has(rawType) ||
    [".mp4", ".webm", ".mov", ".m4v"].includes(rawExt);
  const isAudio =
    !isVideo &&
    (AUDIO_MIME_TYPES.has(rawType) || [".mp3", ".m4a", ".wav", ".ogg", ".aac"].includes(rawExt));
  const isImage =
    !isVideo &&
    !isAudio &&
    (IMAGE_MIME_TYPES.has(rawType) ||
      [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".svg"].includes(rawExt));
  const isDoc =
    !isVideo &&
    !isAudio &&
    !isImage &&
    (DOC_MIME_TYPES.has(rawType) || [".pdf", ".txt", ".doc", ".docx", ".zip"].includes(rawExt));

  if (!isImage && !isAudio && !isVideo && !isDoc) {
    return NextResponse.json(
      {
        error: "invalid_type",
        message:
          "Supported formats: JPG/PNG/WEBP/SVG images, PDF/DOCX/ZIP artwork, MP3/M4A/WAV audio, or MP4/WEBM video.",
      },
      { status: 400 },
    );
  }

  const limit = isVideo
    ? MAX_VIDEO_SIZE
    : isAudio
      ? MAX_AUDIO_SIZE
      : isDoc
        ? MAX_FILE_SIZE
        : MAX_IMAGE_SIZE;
  if (blob.size > limit) {
    return NextResponse.json(
      {
        error: "file_too_large",
        message: `File exceeds the ${Math.round(limit / (1024 * 1024))} MB limit.`,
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
      : isAudio
        ? rawExt === ".wav"
          ? "audio/wav"
          : rawExt === ".ogg"
            ? "audio/ogg"
            : rawExt === ".m4a"
              ? "audio/mp4"
              : "audio/mpeg"
        : isDoc
          ? rawExt === ".pdf"
            ? "application/pdf"
            : rawExt === ".zip"
              ? "application/zip"
              : "application/octet-stream"
          : rawExt === ".png"
            ? "image/png"
            : rawExt === ".webp"
              ? "image/webp"
              : "image/jpeg");

  const fallbackExt = isVideo
    ? ".mp4"
    : isAudio
      ? ".mp3"
      : isDoc
        ? ".pdf"
        : mimeType === "image/png"
          ? ".png"
          : mimeType === "image/webp"
            ? ".webp"
            : ".jpg";
  const extension = rawExt && /^[a-z0-9.]+$/i.test(rawExt) ? rawExt : fallbackExt;

  const safeBase = path
    .basename(originalName, rawExt)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 30);

  const rand = Math.random().toString(36).slice(2, 7);
  const filename = `cust-${Date.now()}-${rand}-${safeBase || "file"}${extension}`;
  const buffer = Buffer.from(await blob.arrayBuffer());

  let saved = false;
  try {
    await prisma.uploadedFile.upsert({
      where: { filename },
      update: { data: buffer, mimeType, size: blob.size },
      create: { filename, mimeType, data: buffer, size: blob.size },
    });
    saved = true;
  } catch (dbErr) {
    console.warn("Customer upload DB save warning:", dbErr);
  }

  try {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, filename), buffer);
    saved = true;
  } catch {
    // Expected in serverless read-only filesystem
  }

  if (!saved) {
    return NextResponse.json(
      { error: "save_failed", message: "Could not upload file. Please try again." },
      { status: 500 },
    );
  }

  const kind = isVideo ? "video" : isAudio ? "audio" : isDoc ? "file" : "image";
  return NextResponse.json({
    ok: true,
    url: `/uploads/${filename}`,
    filename,
    originalName,
    kind,
    mimeType,
    size: blob.size,
  });
}
