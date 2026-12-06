import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".zip": "application/zip",
};

function respondWithMedia(bytes: Uint8Array, contentType: string, rangeHeader: string | null) {
  const isSvg = contentType.includes("svg");
  const total = bytes.byteLength;
  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startRaw, endRaw] = rangeHeader.replace("bytes=", "").split("-");
    const start = startRaw ? Number.parseInt(startRaw, 10) : 0;
    const end = endRaw ? Math.min(total - 1, Number.parseInt(endRaw, 10)) : total - 1;
    if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < total) {
      const slice = bytes.subarray(start, end + 1);
      return new NextResponse(Buffer.from(slice), {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(slice.byteLength),
          "X-Content-Type-Options": "nosniff",
          ...(isSvg ? { "Content-Disposition": "attachment" } : {}),
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  }

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(total),
      "X-Content-Type-Options": "nosniff",
      ...(isSvg ? { "Content-Disposition": "attachment" } : {}),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  if (!filename || filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const rangeHeader = request.headers.get("range");
  const ext = path.extname(filename).toLowerCase();

  // 1. Try reading from Neon PostgreSQL database (works seamlessly on Vercel)
  try {
    const file = await prisma.uploadedFile.findUnique({
      where: { filename },
    });
    if (file && file.data) {
      return respondWithMedia(
        file.data,
        file.mimeType || MIME_MAP[ext] || "application/octet-stream",
        rangeHeader,
      );
    }
  } catch (err) {
    console.warn("DB file fetch error:", err);
  }

  // 2. Fallback to local disk (for static/local development files)
  const filePath = path.join(process.cwd(), "public", "uploads", filename);
  try {
    const fileBuffer = await fs.readFile(filePath);
    const contentType = MIME_MAP[ext] || "application/octet-stream";
    return respondWithMedia(fileBuffer, contentType, rangeHeader);
  } catch {
    return new NextResponse("File Not Found", { status: 404 });
  }
}
