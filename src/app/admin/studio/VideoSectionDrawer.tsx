"use client";

import { useRef, useState } from "react";
import type { HomepageVideoItem, SiteSettings } from "@/services/settings.service";
import type { HeroLinkOption } from "../settings/SettingsManager";

const inputClasses =
  "w-full rounded-[12px] border border-line bg-white px-3.5 py-2 text-[14px] text-plum outline-none focus:border-brand";

export function VideoSectionEditor({
  value,
  onChange,
  linkOptions,
}: {
  value: SiteSettings["videoSection"];
  onChange: (next: SiteSettings["videoSection"]) => void;
  linkOptions: HeroLinkOption[];
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const products = linkOptions.filter((l) => l.group === "Products");
  const categories = linkOptions.filter((l) => l.group === "Categories");
  const pages = linkOptions.filter((l) => l.group === "Pages");

  async function uploadVideoFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      const added: HomepageVideoItem[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        if (res.status === 413) {
          throw new Error(
            "Video exceeds 4.5 MB hosting upload limit. Use a compressed MP4 under 4 MB or paste a YouTube / MP4 link below.",
          );
        }
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.url) {
          throw new Error(payload.message || "Could not upload video.");
        }
        const defaultProduct = products[0];
        added.push({
          id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          videoUrl: payload.url as string,
          href: defaultProduct ? `${defaultProduct.href}#personalize` : "/shop",
          title:
            file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ") ||
            defaultProduct?.label ||
            "Featured Keepsake",
          badge: "Watch & Shop",
        });
      }
      onChange({
        ...value,
        items: [...value.items, ...added].slice(0, 12),
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function addBlankVideo() {
    const defaultProduct = products[0];
    onChange({
      ...value,
      items: [
        ...value.items,
        {
          id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          videoUrl: "",
          href: defaultProduct ? `${defaultProduct.href}#personalize` : "/shop",
          title: defaultProduct?.label ?? "Featured Keepsake",
          badge: "",
        },
      ].slice(0, 12),
    });
  }

  function move(idx: number, dir: -1 | 1) {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= value.items.length) return;
    const copy = [...value.items];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onChange({ ...value, items: copy });
  }

  function updateItem(idx: number, patch: Partial<HomepageVideoItem>) {
    onChange({
      ...value,
      items: value.items.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface/60 p-3.5">
        <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
          <input
            type="checkbox"
            checked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
          />
          Show Product Videos section on the Homepage
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-plum-muted">
          <input
            type="checkbox"
            checked={value.hideHowItWorks}
            onChange={(e) => onChange({ ...value, hideHowItWorks: e.target.checked })}
          />
          Replace &ldquo;How we create your keepsake&rdquo; 4-step section (hide it below videos)
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Section Headline
          <input
            type="text"
            value={value.title}
            onChange={(e) => onChange({ ...value, title: e.target.value })}
            className={inputClasses}
            placeholder="Watch Keepsakes In Action"
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Highlight Word
          <input
            type="text"
            value={value.highlight}
            onChange={(e) => onChange({ ...value, highlight: e.target.value })}
            className={inputClasses}
            placeholder="Action"
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted sm:col-span-2">
          Subtitle
          <input
            type="text"
            value={value.subtitle}
            onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
            className={inputClasses}
            placeholder="Tap any product reel to customize & order yours"
          />
        </label>
      </div>

      {/* Add / Upload Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-dashed border-brand/40 bg-section/60 p-3.5">
        <div>
          <p className="text-[13.5px] font-bold text-plum">
            Add Product Videos ({value.items.length} / 12)
          </p>
          <p className="text-[12px] text-plum-muted">
            Upload MP4/WEBM clips (&lt;4 MB) or paste YouTube / Shorts / MP4 links.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={uploading || value.items.length >= 12}
            onClick={() => fileRef.current?.click()}
            className="rounded-full bg-brand px-4 py-1.5 text-[12.5px] font-bold text-white hover:bg-brand-dark disabled:opacity-50"
          >
            {uploading ? "Uploading Video…" : "🎬 Upload Video"}
          </button>
          <button
            type="button"
            disabled={value.items.length >= 12}
            onClick={addBlankVideo}
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-plum hover:border-brand"
          >
            + Add Video Link
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
          multiple
          className="hidden"
          onChange={uploadVideoFiles}
        />
      </div>

      {uploadError ? <p className="text-[12.5px] font-semibold text-red-600">{uploadError}</p> : null}

      {/* Video Cards List */}
      <div className="flex flex-col gap-3">
        {value.items.length === 0 ? (
          <p className="rounded-[14px] border border-line bg-surface/50 p-4 text-center text-[13px] text-plum-muted">
            No product videos added yet. Click <strong>🎬 Upload Video</strong> or{" "}
            <strong>+ Add Video Link</strong> to add your first shoppable video reel.
          </p>
        ) : (
          value.items.map((item, idx) => {
            const productTargets = products.map((p) => ({
              ...p,
              buyHref: `${p.href}#personalize`,
            }));
            const knownProduct = productTargets.find(
              (p) => p.buyHref === item.href || p.href === item.href,
            );
            const knownNonProduct = [...pages, ...categories].find((o) => o.href === item.href);
            const selectedValue = knownProduct
              ? knownProduct.buyHref
              : knownNonProduct
                ? knownNonProduct.href
                : "__custom__";

            return (
              <div
                key={item.id}
                className="flex flex-col gap-2.5 rounded-[14px] border border-line bg-surface/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-plum">Video Reel #{idx + 1}</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-bold disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === value.items.length - 1}
                      onClick={() => move(idx, 1)}
                      className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-bold disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          items: value.items.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded border border-line bg-white px-2.5 py-0.5 text-[11px] font-semibold text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <label className="flex flex-col gap-1 text-[12px] font-bold text-plum-muted">
                  Video File URL or YouTube / Shorts Link *
                  <input
                    type="text"
                    value={item.videoUrl}
                    onChange={(e) => updateItem(idx, { videoUrl: e.target.value })}
                    placeholder="/uploads/clip.mp4 or https://youtube.com/shorts/..."
                    className={inputClasses}
                  />
                </label>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-[12px] font-bold text-plum-muted">
                    Card Title
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateItem(idx, { title: e.target.value })}
                      placeholder="e.g. Heart Photo Lamp Unboxing"
                      className={inputClasses}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[12px] font-bold text-plum-muted">
                    Badge (optional)
                    <input
                      type="text"
                      value={item.badge ?? ""}
                      onChange={(e) => updateItem(idx, { badge: e.target.value })}
                      placeholder="e.g. Bestseller"
                      className={inputClasses}
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-bold text-plum-muted">
                    Clicking this video opens Product Buy section:
                  </label>
                  <select
                    value={selectedValue}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__custom__") {
                        updateItem(idx, { href: "" });
                        return;
                      }
                      const prod = productTargets.find((p) => p.buyHref === val);
                      updateItem(idx, {
                        href: val,
                        ...(prod && (!item.title || item.title.startsWith("Featured Keepsake"))
                          ? { title: prod.label }
                          : {}),
                      });
                    }}
                    className={inputClasses}
                  >
                    {productTargets.length > 0 ? (
                      <optgroup label="Products (Direct Buy & Personalize Section)">
                        {productTargets.map((opt) => (
                          <option key={opt.buyHref} value={opt.buyHref}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    {categories.length > 0 ? (
                      <optgroup label="Categories">
                        {categories.map((opt) => (
                          <option key={opt.href} value={opt.href}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    {pages.length > 0 ? (
                      <optgroup label="Store Pages">
                        {pages.map((opt) => (
                          <option key={opt.href} value={opt.href}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    <option value="__custom__">Custom URL…</option>
                  </select>
                  {selectedValue === "__custom__" ? (
                    <input
                      type="text"
                      value={item.href}
                      onChange={(e) => updateItem(idx, { href: e.target.value })}
                      placeholder="/product/your-slug#personalize"
                      className={inputClasses}
                    />
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function VideoSectionDrawerContent({
  videoSection,
  linkOptions,
  onSave,
}: {
  videoSection: SiteSettings["videoSection"];
  linkOptions: HeroLinkOption[];
  onSave: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [draft, setDraft] = useState<SiteSettings["videoSection"]>(videoSection);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave({ videoSection: draft });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <VideoSectionEditor value={draft} onChange={setDraft} linkOptions={linkOptions} />
      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Product Videos…" : "Save Product Videos"}
      </button>
    </form>
  );
}
