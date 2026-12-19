// A filename extension and its declared MIME type must agree. Treat an absent
// or generic browser MIME as the known extension, never as an arbitrary type.
const TYPES: Record<string, { kind: "image" | "audio" | "video" | "file"; mimes: string[] }> = {
  ".jpg": { kind: "image", mimes: ["image/jpeg"] },
  ".jpeg": { kind: "image", mimes: ["image/jpeg"] },
  ".png": { kind: "image", mimes: ["image/png"] },
  ".webp": { kind: "image", mimes: ["image/webp"] },
  ".gif": { kind: "image", mimes: ["image/gif"] },
  ".avif": { kind: "image", mimes: ["image/avif"] },
  ".heic": { kind: "image", mimes: ["image/heic"] },
  ".heif": { kind: "image", mimes: ["image/heif"] },
  ".svg": { kind: "image", mimes: ["image/svg+xml"] },
  ".mp3": { kind: "audio", mimes: ["audio/mpeg", "audio/mp3"] },
  ".m4a": { kind: "audio", mimes: ["audio/mp4", "audio/m4a", "audio/x-m4a"] },
  ".aac": { kind: "audio", mimes: ["audio/aac"] },
  ".wav": { kind: "audio", mimes: ["audio/wav", "audio/x-wav"] },
  ".ogg": { kind: "audio", mimes: ["audio/ogg"] },
  ".webm": { kind: "video", mimes: ["video/webm", "audio/webm"] },
  ".mp4": { kind: "video", mimes: ["video/mp4"] },
  ".mov": { kind: "video", mimes: ["video/quicktime"] },
  ".m4v": { kind: "video", mimes: ["video/x-m4v"] },
  ".pdf": { kind: "file", mimes: ["application/pdf"] },
  ".txt": { kind: "file", mimes: ["text/plain"] },
  ".doc": { kind: "file", mimes: ["application/msword"] },
  ".docx": { kind: "file", mimes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"] },
  ".zip": { kind: "file", mimes: ["application/zip", "application/x-zip-compressed"] },
};

export function resolveUploadType(extension: string, declaredMime: string) {
  const type = TYPES[extension.toLowerCase()];
  if (!type) return null;
  const mime = declaredMime.toLowerCase().split(";")[0].trim();
  if (mime && mime !== "application/octet-stream" && !type.mimes.includes(mime)) return null;
  const kind = extension === ".webm" && mime === "audio/webm" ? "audio" : type.kind;
  return { kind, mimeType: mime === "audio/webm" ? mime : type.mimes[0] };
}

/** Never trust a DB-stored content type from legacy uploads. */
export function mediaResponseType(extension: string, declaredMime = "") {
  const type = resolveUploadType(extension, declaredMime);
  const media = type?.kind === "image" || type?.kind === "audio" || type?.kind === "video";
  const inline = media && type.mimeType !== "image/svg+xml";
  return { contentType: type?.mimeType ?? "application/octet-stream", inline };
}
