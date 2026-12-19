import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { getUploadsDir } from "@/lib/upload-storage";
import { mediaResponseType } from "@/lib/upload-types";
import { auth } from "@/auth";
import { requireAdmin } from "@/services/admin/guard";
import { guestUploadHash, ownsUpload } from "@/lib/customer-upload";

export const runtime = "nodejs";

function respondWithMedia(bytes: Uint8Array, extension: string, declaredMime: string, rangeHeader: string | null, customer: boolean) {
  const { contentType, inline } = mediaResponseType(extension, declaredMime);
  const total = bytes.byteLength;
  const headers = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    ...(customer ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
    "Content-Security-Policy": "sandbox; default-src 'none'",
    ...(inline ? {} : { "Content-Disposition": "attachment" }),
    "Cache-Control": customer ? "private, no-store" : "public, max-age=31536000, immutable",
  };
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (!match || (!match[1] && !match[2])) {
      return new NextResponse(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${total}` } });
    }
    const start = match[1] ? Number(match[1]) : Math.max(0, total - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= total || start > end) {
      return new NextResponse(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${total}` } });
    }
    const slice = bytes.subarray(start, end + 1);
    return new NextResponse(Buffer.from(slice), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${total}`, "Content-Length": String(slice.length) },
    });
  }
  return new NextResponse(Buffer.from(bytes), {
    headers: { ...headers, "Content-Length": String(total) },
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

  if (filename.startsWith("cust-")) {
    const row = await prisma.customerUpload.findUnique({ where: { filename } });
    // Legacy customer files are private, except photos explicitly published as reviews.
    const review = !row ? await prisma.productReview.findFirst({ where: { imageUrl: `/uploads/${filename}` }, select: { id: true } }) : null;
    if (!row?.publicReview && !review) {
      const session = await auth();
      if (!(row && ownsUpload(row, session?.user?.email, await guestUploadHash())) && !(session?.user?.role === "ADMIN" && await requireAdmin()))
        return new NextResponse("Not Found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
    }
  }
  const rangeHeader = request.headers.get("range");
  const ext = path.extname(filename).toLowerCase();

  // 1. Check local/VPS disk first (fast & zero DB load when STORE_UPLOADS_IN_DB=false)
  const filePath = path.join(getUploadsDir(), filename);
  try {
    const fileBuffer = await fs.readFile(filePath);
    return respondWithMedia(fileBuffer, ext, "", rangeHeader, filename.startsWith("cust-"));
  } catch {
    // Fall back to PostgreSQL UploadedFile (serverless/Vercel or legacy uploads)
  }

  // 2. Fallback to PostgreSQL database
  try {
    const file = await prisma.uploadedFile.findUnique({
      where: { filename },
    });
    if (file && file.data) {
      return respondWithMedia(
        file.data,
        ext,
        file.mimeType,
        rangeHeader,
        filename.startsWith("cust-"),
      );
    }
  } catch (err) {
    console.warn("DB file fetch error:", err);
  }

  return new NextResponse("File Not Found", { status: 404 });
}
