"use client";

import { useEffect, useRef, useState } from "react";
import {
  isMultiMediaFieldType,
  parseRepeatableRows,
  parseStringArray,
  type CustomizationField,
} from "@/config/personalization";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

async function uploadToApi(file: File): Promise<{ url: string; originalName: string }> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !payload.url) {
    throw new Error(payload.message || "Could not upload file. Please try again.");
  }
  return { url: payload.url as string, originalName: file.name };
}

function ImageCropperInput({
  field,
  value,
  onChange,
}: {
  field: CustomizationField;
  value: string;
  onChange: (next: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(50);
  const [offsetY, setOffsetY] = useState(50);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const aspect = field.validation?.aspectRatio ?? "1:1";
  const outputSize =
    aspect === "4:5"
      ? { w: 800, h: 1000, ratioClass: "aspect-[4/5]" }
      : aspect === "16:9"
        ? { w: 1120, h: 630, ratioClass: "aspect-video" }
        : { w: 900, h: 900, ratioClass: "aspect-square" };

  async function saveCrop() {
    if (!sourceUrl) return;
    setSaving(true);
    setErr(null);
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not load image for cropping."));
        img.src = sourceUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = outputSize.w;
      canvas.height = outputSize.h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const scaleCover = Math.max(outputSize.w / img.width, outputSize.h / img.height) * zoom;
      const drawW = img.width * scaleCover;
      const drawH = img.height * scaleCover;
      const dx = (outputSize.w - drawW) * (offsetX / 100);
      const dy = (outputSize.h - drawH) * (offsetY / 100);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outputSize.w, outputSize.h);
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92),
      );
      if (!blob) throw new Error("Could not render cropped photo.");
      const croppedFile = new File([blob], `cropped-${Date.now()}.jpg`, { type: "image/jpeg" });
      const uploaded = await uploadToApi(croppedFile);
      onChange(uploaded.url);
      setSourceUrl("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Crop failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {value && !sourceUrl ? (
        <div className="flex items-center justify-between gap-3 rounded-[14px] border border-brand/35 bg-section/50 p-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Cropped photo"
              className="h-14 w-14 rounded-[10px] border border-line object-cover"
            />
            <div>
              <p className="text-[13px] font-bold text-plum">Cropped photo ready</p>
              <p className="text-[11.5px] font-semibold text-emerald-700">✓ Cropped &amp; uploaded</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold hover:border-brand"
            >
              Recrop
            </button>
            <button
              type="button"
              onClick={() => onChange("")}
              className="rounded-full border border-line bg-white px-2.5 py-1 text-[12px] font-semibold text-red-600"
            >
              Remove
            </button>
          </div>
        </div>
      ) : sourceUrl ? (
        <div className="flex flex-col gap-2.5 rounded-[14px] border border-brand/35 bg-surface/60 p-3">
          <div className={`relative mx-auto w-full max-w-[260px] overflow-hidden rounded-[12px] border border-brand/40 bg-white ${outputSize.ratioClass}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sourceUrl}
              alt="Crop preview"
              style={{
                objectPosition: `${offsetX}% ${offsetY}%`,
                transform: `scale(${zoom})`,
                transformOrigin: `${offsetX}% ${offsetY}%`,
              }}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="grid gap-2 text-[11.5px] font-semibold text-plum-muted sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              Zoom ({zoom.toFixed(1)}×)
              <input
                type="range"
                min={1}
                max={2.6}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="accent-brand"
              />
            </label>
            <label className="flex flex-col gap-1">
              Horizontal
              <input
                type="range"
                min={0}
                max={100}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="accent-brand"
              />
            </label>
            <label className="flex flex-col gap-1">
              Vertical
              <input
                type="range"
                min={0}
                max={100}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="accent-brand"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSourceUrl("")}
              className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-plum-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveCrop()}
              className="rounded-full bg-brand px-4 py-1.5 text-[12px] font-bold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {saving ? "Saving Crop…" : "Confirm & Upload Crop"}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed border-line bg-surface/60 px-4 py-5 text-center transition-colors hover:border-brand hover:bg-section/60"
        >
          <span className="rounded-[8px] border border-brand/25 bg-brand/10 px-3.5 py-1.5 text-[13px] font-semibold text-brand-dark">
            Choose Photo to Crop
          </span>
          <span className="text-[12px] text-plum-muted">
            Adjust zoom &amp; frame positioning ({aspect})
          </span>
        </button>
      )}

      {err ? <p className="text-[12px] font-semibold text-red-600">{err}</p> : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              setSourceUrl(reader.result);
              setZoom(1);
              setOffsetX(50);
              setOffsetY(50);
            }
          };
          reader.readAsDataURL(file);
        }}
      />
    </div>
  );
}

function SignaturePadInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [inkColor, setInkColor] = useState("#2B1A29");
  const [hasStroke, setHasStroke] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = inkColor;
  }, [inkColor]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function clearPad() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  }

  async function saveSignature() {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    setSaving(true);
    setErr(null);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) throw new Error("Could not export drawing.");
      const file = new File([blob], `signature-${Date.now()}.png`, { type: "image/png" });
      const uploaded = await uploadToApi(file);
      onChange(uploaded.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setSaving(false);
    }
  }

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-[14px] border border-brand/35 bg-section/50 p-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt="Saved signature"
            className="h-14 w-28 rounded-[8px] border border-line bg-white object-contain p-1"
          />
          <p className="text-[12.5px] font-bold text-emerald-700">✓ Signature / drawing saved</p>
        </div>
        <button
          type="button"
          onClick={() => {
            onChange("");
            setHasStroke(false);
          }}
          className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-plum hover:border-brand"
        >
          Redraw
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface/50 p-2.5">
      <canvas
        ref={canvasRef}
        width={520}
        height={180}
        onPointerDown={(e) => {
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext("2d");
          if (!canvas || !ctx) return;
          canvas.setPointerCapture(e.pointerId);
          drawingRef.current = true;
          const p = getPoint(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          setHasStroke(true);
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current) return;
          const ctx = canvasRef.current?.getContext("2d");
          if (!ctx) return;
          const p = getPoint(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }}
        onPointerUp={() => {
          drawingRef.current = false;
        }}
        className="h-36 w-full cursor-crosshair touch-none rounded-[10px] border border-dashed border-brand/35 bg-white"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {["#2B1A29", "#854880", "#1E3A5F"].map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setInkColor(col)}
              aria-label={`Ink color ${col}`}
              className={cn(
                "h-5 w-5 rounded-full border",
                inkColor === col ? "ring-2 ring-brand ring-offset-1" : "border-line",
              )}
              style={{ backgroundColor: col }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearPad}
            className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-plum-muted"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={!hasStroke || saving}
            onClick={() => void saveSignature()}
            className="rounded-full bg-brand px-3.5 py-1 text-[12px] font-bold text-white hover:bg-brand-dark disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save Drawing"}
          </button>
        </div>
      </div>
      {err ? <p className="text-[12px] font-semibold text-red-600">{err}</p> : null}
    </div>
  );
}

function RepeatableGroupInput({
  field,
  value,
  onChange,
}: {
  field: CustomizationField;
  value: string;
  onChange: (next: string) => void;
}) {
  const subs = field.subFields ?? [];
  const rows = parseRepeatableRows(value);
  const [uploadingRow, setUploadingRow] = useState<string | null>(null);

  function addRow() {
    if (field.maxLimit && rows.length >= field.maxLimit) return;
    const empty: Record<string, string> = {};
    for (const s of subs) empty[s.key] = "";
    onChange(JSON.stringify([...rows, empty]));
  }

  function updateCell(rIdx: number, subKey: string, val: string) {
    const next = rows.map((r, idx) => (idx === rIdx ? { ...r, [subKey]: val } : r));
    onChange(JSON.stringify(next));
  }

  function removeRow(rIdx: number) {
    onChange(JSON.stringify(rows.filter((_, idx) => idx !== rIdx)));
  }

  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((row, rIdx) => (
        <div
          key={rIdx}
          className="flex flex-col gap-2 rounded-[12px] border border-line bg-surface/60 p-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11.5px] font-bold text-brand-dark">
              Entry #{rIdx + 1}
            </span>
            <button
              type="button"
              onClick={() => removeRow(rIdx)}
              className="text-[12px] font-semibold text-red-600 hover:underline"
            >
              Remove
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {subs.map((sub) => (
              <div key={sub.id} className="flex flex-col gap-1">
                <label className="text-[11.5px] font-bold text-plum">
                  {sub.label}
                  {sub.required ? <span className="text-red-500"> *</span> : null}
                </label>
                {sub.type === "image_single" ? (
                  <div className="flex items-center gap-2">
                    {row[sub.key] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={row[sub.key]}
                        alt={sub.label}
                        className="h-9 w-9 rounded border border-line object-cover"
                      />
                    ) : null}
                    <label className="cursor-pointer rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold hover:border-brand">
                      {uploadingRow === `${rIdx}-${sub.key}`
                        ? "Uploading…"
                        : row[sub.key]
                          ? "Change Photo"
                          : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setUploadingRow(`${rIdx}-${sub.key}`);
                          try {
                            const uploaded = await uploadToApi(file);
                            updateCell(rIdx, sub.key, uploaded.url);
                          } finally {
                            setUploadingRow(null);
                          }
                        }}
                      />
                    </label>
                  </div>
                ) : (
                  <input
                    type={sub.type === "number" ? "number" : "text"}
                    value={row[sub.key] ?? ""}
                    placeholder={sub.placeholder || sub.label}
                    onChange={(e) => updateCell(rIdx, sub.key, e.target.value)}
                    className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-plum outline-none focus:border-brand"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {!field.maxLimit || rows.length < field.maxLimit ? (
        <button
          type="button"
          onClick={addRow}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-brand bg-white px-4 py-1.5 text-[12.5px] font-bold text-brand hover:bg-section"
        >
          <Icon name="add" className="text-[16px]" />
          Add {field.label}
        </button>
      ) : null}
    </div>
  );
}

export function MediaOrCompositeInput({
  field,
  value,
  onChange,
}: {
  field: CustomizationField;
  value: string;
  onChange: (next: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (field.type === "image_cropper") {
    return <ImageCropperInput field={field} value={value} onChange={onChange} />;
  }
  if (field.type === "signature") {
    return <SignaturePadInput value={value} onChange={onChange} />;
  }
  if (field.type === "repeatable_group") {
    return <RepeatableGroupInput field={field} value={value} onChange={onChange} />;
  }

  const isMulti = isMultiMediaFieldType(field.type);
  const isAudio = field.type === "audio";
  const isVideo = field.type === "video";
  const isDocFile = field.type === "file_single" || field.type === "file_multi";
  const currentUrls = isMulti ? parseStringArray(value) : value ? [value] : [];
  const maxItems = isMulti ? (field.maxLimit ?? 15) : 1;

  const acceptAttr = isAudio
    ? "audio/mpeg,audio/mp3,audio/mp4,audio/m4a,audio/wav,audio/ogg,audio/aac"
    : isVideo
      ? "video/mp4,video/webm,video/quicktime,video/x-m4v"
      : isDocFile
        ? field.validation?.acceptedExtensions || ".pdf,.svg,.png,.jpg,.jpeg,.doc,.docx,.zip,.txt"
        : "image/jpeg,image/png,image/webp,image/heic,image/heif";

  async function handleFiles(fileList: FileList) {
    const remaining = Math.max(0, maxItems - (isMulti ? currentUrls.length : 0));
    const chosen = Array.from(fileList).slice(0, Math.max(1, remaining));
    if (chosen.length === 0) return;

    setUploading(true);
    setErr(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of chosen) {
        const res = await uploadToApi(file);
        uploadedUrls.push(res.url);
      }
      if (isMulti) {
        onChange(JSON.stringify([...currentUrls, ...uploadedUrls].slice(0, maxItems)));
      } else {
        onChange(uploadedUrls[0] ?? "");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {currentUrls.length > 0 ? (
        <div className="flex flex-col gap-2">
          {currentUrls.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-[12px] border border-brand/30 bg-section/50 p-2.5"
            >
              {isAudio ? (
                <audio controls src={url} className="h-8 flex-1" />
              ) : isVideo ? (
                <video src={url} controls className="h-24 w-40 rounded border border-line bg-black object-contain" />
              ) : isDocFile ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate text-[13px] font-semibold text-brand underline"
                >
                  {url.split("/").pop() || "Uploaded file"}
                </a>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={url}
                  alt={field.label}
                  className="h-12 w-12 rounded-[8px] border border-line object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  if (isMulti) {
                    const next = currentUrls.filter((_, i) => i !== idx);
                    onChange(next.length > 0 ? JSON.stringify(next) : "");
                  } else {
                    onChange("");
                  }
                }}
                className="shrink-0 rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-red-600"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {isMulti ? (
        currentUrls.length < maxItems ? (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="flex flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-dashed border-line bg-surface/60 px-4 py-4 text-center hover:border-brand hover:bg-section/60"
          >
            <span className="rounded-[8px] border border-brand/25 bg-brand/10 px-3 py-1 text-[12.5px] font-semibold text-brand-dark">
              {uploading ? "Uploading…" : `Choose ${isDocFile ? "files" : "photos"}`}
            </span>
            <span className="text-[11.5px] text-plum-muted">
              {currentUrls.length} / {maxItems} uploaded
            </span>
          </button>
        ) : null
      ) : currentUrls.length === 0 ? (
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="flex flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-dashed border-line bg-surface/60 px-4 py-4 text-center hover:border-brand hover:bg-section/60"
        >
          <span className="rounded-[8px] border border-brand/25 bg-brand/10 px-3.5 py-1 text-[13px] font-semibold text-brand-dark">
            {uploading
              ? "Uploading…"
              : isAudio
                ? "Upload Audio Clip"
                : isVideo
                  ? "Upload Video Clip"
                  : isDocFile
                    ? "Choose File (PDF / SVG / DOC)"
                    : "Choose Image"}
          </span>
          {isVideo ? (
            <span className="text-[11.5px] text-plum-muted">
              MP4 / WEBM under 4 MB recommended
            </span>
          ) : null}
        </button>
      ) : null}

      {err ? <p className="text-[12px] font-semibold text-red-600">{err}</p> : null}

      <input
        ref={fileRef}
        type="file"
        accept={acceptAttr}
        multiple={isMulti}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void handleFiles(e.target.files);
          }
          e.target.value = "";
        }}
      />
    </div>
  );
}
