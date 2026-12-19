import { NextResponse } from "next/server";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { resolveUploadType, matchesUploadContent } from "@/lib/upload-types";
import { persistUploadedFile } from "@/lib/upload-storage";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { cookies } from "next/headers";
import { hashUploadToken, newUploadToken, UPLOAD_COOKIE } from "@/lib/customer-upload";

export const runtime = "nodejs";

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
  const rawType = (blob.type || "").toLowerCase();
  const originalName = blob.name || "keepsake-upload";
  const rawExt = path.extname(originalName).toLowerCase();

  const type = resolveUploadType(rawExt, rawType);
  if (!type) {
    return NextResponse.json({ error: "invalid_type", message: "File format or content type is not supported." }, { status: 400 });
  }
  const { kind, mimeType } = type;
  const isVideo = kind === "video";
  const isAudio = kind === "audio";
  const isDoc = kind === "file";
  const limit = isVideo
    ? MAX_VIDEO_SIZE
    : isAudio
      ? MAX_AUDIO_SIZE
      : isDoc
        ? MAX_FILE_SIZE
        : MAX_IMAGE_SIZE;
  if (blob.size === 0 || blob.size > limit) {
    return NextResponse.json(
      {
        error: "file_too_large",
        message: `File exceeds the ${Math.round(limit / (1024 * 1024))} MB limit.`,
      },
      { status: 400 },
    );
  }

  const filename = `cust-${randomUUID()}${rawExt}`;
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
      { error: "save_failed", message: "Could not upload file. Please try again." },
      { status: 500 },
    );
  }

  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase() ?? null;
  const previous = (await cookies()).get(UPLOAD_COOKIE)?.value;
  const token = hashUploadToken(previous) ? previous! : newUploadToken();
  await prisma.customerUpload.create({ data: {
    filename, ownerEmail: email, guestHash: email ? null : hashUploadToken(token),
  } });
  const response = NextResponse.json({
    ok: true,
    url: `/uploads/${filename}`,
    filename,
    originalName,
    kind,
    mimeType,
    size: blob.size,
  });
  if (!email && !hashUploadToken(previous)) response.cookies.set(UPLOAD_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: new URL(request.url).protocol === "https:",
    path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
