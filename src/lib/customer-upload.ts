import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

export const UPLOAD_COOKIE = "wrapurs-upload-access";

export function newUploadToken() { return randomBytes(32).toString("hex"); }
export function hashUploadToken(token?: string) {
  return token && /^[a-f0-9]{64}$/.test(token) ? createHash("sha256").update(token).digest("hex") : null;
}
export async function guestUploadHash() {
  return hashUploadToken((await cookies()).get(UPLOAD_COOKIE)?.value);
}
export function ownsUpload(row: { ownerEmail: string | null; guestHash: string | null }, email?: string | null, hash?: string | null) {
  return row.ownerEmail
    ? !!email && row.ownerEmail === email.trim().toLowerCase()
    : !!hash && row.guestHash === hash;
}

/** Extract only application-generated customer-media references, not remote URLs. */
export function customerUploadNames(value: unknown): string[] {
  if (!value) return [];
  const text = JSON.stringify(value);
  return [...new Set(Array.from(text.matchAll(/\/uploads\/(cust-[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+)/g), match => match[1]))];
}
