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

/** Basic file-signature gate; not a substitute for decoding or malware scanning. */
export function matchesUploadContent(extension: string, bytes: Uint8Array): boolean {
  if (bytes.length < 1) return false;
  const hex = (prefix: number[]) => prefix.every((v, i) => bytes[i] === v);
  const ascii = (start: number, length: number) => String.fromCharCode(...bytes.slice(start, start + length));
  switch (extension.toLowerCase()) {
    case ".png": return hex([137,80,78,71,13,10,26,10]) && ascii(12,4) === "IHDR";
    case ".jpg": case ".jpeg": return hex([255,216,255]);
    case ".gif": return ["GIF87a","GIF89a"].includes(ascii(0,6));
    case ".webp": return ascii(0,4) === "RIFF" && ascii(8,4) === "WEBP";
    case ".wav": return ascii(0,4) === "RIFF" && ascii(8,4) === "WAVE";
    case ".ogg": return ascii(0,4) === "OggS";
    case ".mp3": return ascii(0,3) === "ID3" || (bytes[0] === 255 && (bytes[1] & 224) === 224);
    case ".aac": return bytes[0] === 255 && (bytes[1] & 246) === 240;
    case ".avif": case ".heic": case ".heif": case ".mp4": case ".m4a": case ".m4v": case ".mov":
      return ascii(4,4) === "ftyp" || (extension === ".mov" && ["moov","mdat","wide"].includes(ascii(4,4)));
    case ".webm": return hex([26,69,223,163]);
    case ".pdf": return ascii(0,5) === "%PDF-";
    case ".doc": return hex([208,207,17,224,161,177,26,225]);
    case ".docx": case ".zip": return hex([80,75,3,4]) || hex([80,75,5,6]);
    case ".svg": return /<svg(?:\s|>)/i.test(new TextDecoder().decode(bytes.slice(0,4096)));
    case ".txt":
      try { return !new TextDecoder("utf-8", { fatal: true }).decode(bytes).includes("\0"); } catch { return false; }
    default: return false;
  }
}
