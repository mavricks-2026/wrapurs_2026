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

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_AUDIO_SIZE = 12 * 1024 * 1024; // 12 MB

/**
 * POST /api/upload — public customer upload endpoint for product personalization
 * photos (JPG/PNG/WEBP/HEIC) and optional audio clips (MP3/M4A/WAV/OGG).
 * Persists files to PostgreSQL `UploadedFile` (serving via /uploads/[filename])
 * so orders preserve customer uploads across serverless deployments.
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

  const isAudioByExt = [".mp3", ".m4a", ".wav", ".ogg", ".aac"].includes(rawExt);
  const isImageByExt = [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"].includes(rawExt);

  const isAudio = AUDIO_MIME_TYPES.has(rawType) || (!rawType && isAudioByExt);
  const isImage = IMAGE_MIME_TYPES.has(rawType) || (!rawType && isImageByExt);

  if (!isImage && !isAudio) {
    return NextResponse.json(
      {
        error: "invalid_type",
        message: "Only JPG, PNG, WEBP, HEIC photos or MP3, M4A, WAV audio files are allowed.",
      },
      { status: 400 },
    );
  }

  const limit = isAudio ? MAX_AUDIO_SIZE : MAX_IMAGE_SIZE;
  if (blob.size > limit) {
    return NextResponse.json(
      {
        error: "file_too_large",
        message: isAudio ? "Audio file exceeds 12 MB limit." : "Photo exceeds 10 MB limit.",
      },
      { status: 400 },
    );
  }

  const mimeType =
    rawType ||
    (isAudio
      ? rawExt === ".wav"
        ? "audio/wav"
        : rawExt === ".ogg"
          ? "audio/ogg"
          : rawExt === ".m4a"
            ? "audio/mp4"
            : "audio/mpeg"
      : rawExt === ".png"
        ? "image/png"
        : rawExt === ".webp"
          ? "image/webp"
          : "image/jpeg");

  const fallbackExt = isAudio ? ".mp3" : mimeType === "image/png" ? ".png" : mimeType === "image/webp" ? ".webp" : ".jpg";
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

  return NextResponse.json({
    ok: true,
    url: `/uploads/${filename}`,
    filename,
    originalName,
    kind: isAudio ? "audio" : "image",
    size: blob.size,
  });
}
