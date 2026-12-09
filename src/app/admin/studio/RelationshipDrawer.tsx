"use client";

import { useState } from "react";
import type { ProductAdminRow } from "@/services/product-admin.service";
import type { RelationshipItem, SiteSettings } from "@/services/settings.service";

const inputClasses =
  "w-full rounded-[12px] border border-line bg-white px-3.5 py-2 text-[14px] text-plum outline-none focus:border-brand";

function toTagSlug(label: string, href: string): string {
  const match = href.match(/[?&]tag=([^&]+)/i);
  if (match?.[1]) return decodeURIComponent(match[1]).trim().toLowerCase();
  return label
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export function RelationshipDrawerContent({
  item,
  relationshipSection,
  allProducts,
  onSaveSettings,
  onProductsChanged,
  onAddNewProduct,
}: {
  item: RelationshipItem | null;
  relationshipSection: SiteSettings["relationshipSection"];
  allProducts: ProductAdminRow[];
  onSaveSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  onProductsChanged: () => Promise<void>;
  onAddNewProduct: (tag: string, label: string) => void;
}) {
  const [label, setLabel] = useState(item?.label ?? "");
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  const [href, setHref] = useState(item?.href ?? "");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const activeTag = toTagSlug(label || item?.label || "", href || item?.href || "");
  const [localTagsByProduct, setLocalTagsByProduct] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(allProducts.map((p) => [p.id, p.tags ?? []])),
  );

  async function handleSaveCard(e: React.FormEvent) {
    e.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      setError("Relationship name is required.");
      return;
    }
    const cleanHref =
      href.trim() || `/shop?tag=${toTagSlug(cleanLabel, "") || "gift"}`;

    setBusy(true);
    setError(null);
    try {
      const nextItems = item
        ? relationshipSection.items.map((r) =>
            r.id === item.id
              ? { ...r, label: cleanLabel, imageUrl: imageUrl.trim(), href: cleanHref }
              : r,
          )
        : [
            ...relationshipSection.items,
            {
              id: `rel-${Date.now()}`,
              label: cleanLabel,
              imageUrl: imageUrl.trim(),
              href: cleanHref,
            },
          ];

      await onSaveSettings({
        relationshipSection: {
          ...relationshipSection,
          items: nextItems,
        },
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCard() {
    if (!item) return;
    if (!window.confirm(`Remove "${item.label}" from For Relationship?`)) return;
    setBusy(true);
    try {
      await onSaveSettings({
        relationshipSection: {
          ...relationshipSection,
          items: relationshipSection.items.filter((r) => r.id !== item.id),
        },
      });
    } finally {
      setBusy(false);
    }
  }

  async function toggleProductAssignment(product: ProductAdminRow, assigned: boolean) {
    if (!activeTag) return;
    setTogglingId(product.id);
    setError(null);
    try {
      const res = await fetch("/api/admin/relationships/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, tag: activeTag, assigned }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not update product.");
        return;
      }
      setLocalTagsByProduct((prev) => ({ ...prev, [product.id]: json.tags ?? [] }));
      await onProductsChanged();
    } finally {
      setTogglingId(null);
    }
  }

  const filteredProducts = allProducts.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
  });

  const assignedCount = allProducts.filter((p) =>
    (localTagsByProduct[p.id] ?? []).some((t) => t.toLowerCase() === activeTag),
  ).length;

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={handleSaveCard} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1 text-[13px] font-bold text-plum">
          Relationship Name *
          <input
            type="text"
            value={label}
            onChange={(e) => {
              const v = e.target.value;
              setLabel(v);
              if (!item && !href) {
                const slug = toTagSlug(v, "");
                if (slug) setHref(`/shop?tag=${slug}`);
              }
            }}
            placeholder="e.g. Mother, Father, Husband"
            className={inputClasses}
            required
          />
        </label>

        <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-bold text-plum">Relationship Photo</p>
              <p className="text-[11.5px] text-plum-muted">
                Square photo displayed in the &ldquo;For Relationship&rdquo; grid.
              </p>
            </div>
            <label className="cursor-pointer rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-brand-dark">
              {uploading ? "Uploading…" : imageUrl ? "Change Photo" : "+ Upload Photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setUploading(true);
                  setError(null);
                  try {
                    const fd = new FormData();
                    fd.append("file", file);
                    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
                    const json = await res.json().catch(() => ({}));
                    if (!res.ok || !json.url) throw new Error(json.message || "Upload failed.");
                    setImageUrl(json.url as string);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Upload failed.");
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>
          </div>
          {imageUrl ? (
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={label || "Relationship"}
                className="h-14 w-14 rounded-xl border border-line bg-white object-cover"
              />
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className={`flex-1 ${inputClasses}`}
              />
            </div>
          ) : null}
        </div>

        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Click Link (Destination URL)
          <input
            type="text"
            value={href}
            onChange={(e) => setHref(e.target.value)}
            placeholder={`/shop?tag=${activeTag || "mother"}`}
            className={inputClasses}
          />
        </label>

        {error ? <p className="text-[12.5px] font-semibold text-red-600">{error}</p> : null}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-brand px-5 py-2 text-[13px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
          >
            {busy ? "Saving…" : item ? "Save Relationship Card" : "Create Relationship Card"}
          </button>
          {item ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteCard}
              className="rounded-full border border-line bg-white px-4 py-2 text-[12.5px] font-semibold text-red-600 hover:border-red-400"
            >
              Remove Card
            </button>
          ) : null}
        </div>
      </form>

      {/* Assign / Add Products into this Relationship */}
      {activeTag ? (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-[14px] font-bold text-plum">
                Products for &ldquo;{label || item?.label}&rdquo; ({assignedCount})
              </h4>
              <p className="text-[11.5px] text-plum-muted">
                Check any product below to show it when customers click{" "}
                <strong>{label || item?.label}</strong> (tag: <code>{activeTag}</code>).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAddNewProduct(activeTag, label || item?.label || activeTag)}
              className="rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-brand-dark"
            >
              + New Product Here
            </button>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products to add…"
            className={inputClasses}
          />

          <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-plum-muted">No products found.</p>
            ) : (
              filteredProducts.map((p) => {
                const tags = localTagsByProduct[p.id] ?? [];
                const isChecked = tags.some((t) => t.toLowerCase() === activeTag);
                const img = p.images.find((i) => i.isPrimary)?.url ?? p.images[0]?.url;
                return (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2 transition-colors ${
                      isChecked
                        ? "border-brand bg-section/60"
                        : "border-line bg-white hover:border-brand/50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={togglingId === p.id}
                      onChange={(e) => void toggleProductAssignment(p, e.target.checked)}
                      className="h-4 w-4 accent-brand"
                    />
                    {img ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={img}
                        alt={p.title}
                        className="h-10 w-10 shrink-0 rounded-lg border border-line object-cover"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-plum">{p.title}</p>
                      <p className="text-[11px] text-plum-muted">
                        ₹{p.priceInr.toLocaleString("en-IN")} · {p.status}
                      </p>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
