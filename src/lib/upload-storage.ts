import { promises as fs } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";

/**
 * Returns the directory used for local/VPS uploaded files.
 * Set UPLOAD_DIR=/var/www/wrapurs-uploads on Oracle VPS to keep uploads
 * outside the git working tree across deployments.
 */
export function getUploadsDir(): string {
  const configured = process.env.UPLOAD_DIR?.trim();
  return configured || path.join(process.cwd(), "public", "uploads");
}

/**
 * Persists an uploaded file either to disk (always attempted, primary on VPS
 * when STORE_UPLOADS_IN_DB=false) and/or to PostgreSQL `UploadedFile`
 * (primary on read-only serverless hosts like Vercel).
 */
export async function persistUploadedFile(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  size: number;
}): Promise<boolean> {
  const { filename, mimeType, buffer, size } = params;
  const storeInDb = process.env.STORE_UPLOADS_IN_DB !== "false";
  let saved = false;

  if (storeInDb) {
    try {
      const dbBytes = new Uint8Array(buffer);
      await prisma.uploadedFile.upsert({
        where: { filename },
        update: { data: dbBytes, mimeType, size },
        create: { filename, mimeType, data: dbBytes, size },
      });
      saved = true;
    } catch (dbErr) {
      console.warn("Database file save warning:", dbErr);
    }
  }

  try {
    const uploadsDir = getUploadsDir();
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, filename), buffer);
    saved = true;
  } catch (fsErr) {
    if (!storeInDb) {
      console.error("Local disk file save failed:", fsErr);
    }
  }

  return saved;
}
