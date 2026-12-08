"use client";

import { useState } from "react";
import type { CategoryAdminRow } from "@/services/category.service";
import type { ProductAdminRow } from "@/services/product-admin.service";
import { Icon } from "@/components/ui/Icon";
import {
  createInitialProductForm,
  PRODUCT_ERROR_MESSAGES,
  ProductForm,
  toProductForm,
  toProductPayload,
  type ProductFormState,
} from "../products/ProductForm";

const inputClasses =
  "w-full rounded-[12px] border border-line bg-white px-3.5 py-2 text-[14px] text-plum outline-none focus:border-brand";

const ICON_SUGGESTIONS = [
  { icon: "redeem", label: "Gift Box" },
  { icon: "favorite", label: "Love" },
  { icon: "photo_camera", label: "Photo" },
  { icon: "menu_book", label: "Album" },
  { icon: "auto_awesome", label: "Lamp / Glow" },
  { icon: "music_note", label: "Music" },
  { icon: "celebration", label: "Party" },
  { icon: "watch", label: "Watch" },
  { icon: "key", label: "Keychain" },
  { icon: "local_florist", label: "Bouquet" },
];

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function CategoryDrawerContent({
  category,
  allCategories,
  initialParentId = "",
  onSaved,
  onAddProductInCategory,
  onSelectCategory,
}: {
  category: CategoryAdminRow | null;
  allCategories: CategoryAdminRow[];
  initialParentId?: string;
  onSaved: (message: string) => void;
  onAddProductInCategory: (categoryIds: string[], categoryName: string) => void;
  onSelectCategory: (cat: CategoryAdminRow) => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [icon, setIcon] = useState(category?.icon ?? "redeem");
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? "");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [description, setDescription] = useState(category?.description ?? "");
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));
  const [parentId, setParentId] = useState(category?.parentId ?? initialParentId);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [newSubName, setNewSubName] = useState("");
  const [subBusy, setSubBusy] = useState(false);

  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topLevelOptions = allCategories.filter(
    (c) => !c.parentId && c.id !== category?.id,
  );
  const subCategories = category
    ? allCategories.filter((c) => c.parentId === category.id)
    : [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        slug: (slug.trim() || slugify(name)),
        description: description.trim(),
        icon: icon.trim(),
        imageUrl: imageUrl.trim(),
        sortOrder: sortOrder.trim() || "0",
        parentId: parentId || "",
      };
      const url = category ? `/api/admin/categories/${category.id}` : "/api/admin/categories";
      const method = category ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.detail ?? "Could not save category.");
        return;
      }
      onSaved(
        category
          ? `Updated category "${name.trim()}".`
          : `Created category "${name.trim()}".`,
      );
    } catch {
      setError("Network error while saving category.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!category) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.detail ?? "Could not delete category.");
        return;
      }
      onSaved(`Deleted category "${category.name}".`);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSubCategory() {
    if (!category || !newSubName.trim()) return;
    setSubBusy(true);
    setError(null);
    try {
      const cleanName = newSubName.trim();
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          slug: slugify(cleanName),
          description: "",
          icon: "subdirectory_arrow_right",
          sortOrder: "0",
          parentId: category.id,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.detail ?? "Could not create sub-category.");
        return;
      }
      setNewSubName("");
      onSaved(`Added sub-category "${cleanName}" inside ${category.name}.`);
    } catch {
      setError("Network error while creating sub-category.");
    } finally {
      setSubBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {category ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-brand/25 bg-section/70 p-3.5">
          <div>
            <p className="text-[13px] font-bold text-plum">
              {category.productCount}{" "}
              {category.productCount === 1 ? "product" : "products"} in {category.name}
            </p>
            <p className="font-mono text-[11.5px] text-plum-muted">
              /collections/{category.slug}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAddProductInCategory(
                category.parentId ? [category.parentId, category.id] : [category.id],
                category.name,
              )
            }
            className="rounded-full bg-brand px-4 py-1.5 text-[12.5px] font-bold text-white shadow-soft hover:bg-brand-dark"
          >
            + Add Product Here
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
          Category Name *
          <input
            type="text"
            value={name}
            onChange={(e) => {
              const v = e.target.value;
              setName(v);
              if (!slugTouched) setSlug(slugify(v));
            }}
            className={inputClasses}
            placeholder="e.g. Personalized Lamps"
            required
          />
        </label>

        {/* Category Photo Upload */}
        <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-bold text-plum">Category Photo (Shown on Homepage)</p>
              <p className="text-[11.5px] text-plum-muted">
                Square product photo replaces the default icon in &ldquo;Shop by Category&rdquo;.
              </p>
            </div>
            <label className="cursor-pointer rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-bold text-white hover:bg-brand-dark">
              {uploadingImage ? "Uploading…" : imageUrl ? "Change Photo" : "+ Upload Photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setUploadingImage(true);
                  setError(null);
                  try {
                    const fd = new FormData();
                    fd.append("file", file);
                    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
                    const json = await res.json().catch(() => ({}));
                    if (!res.ok || !json.url) {
                      throw new Error(json.message || "Could not upload category photo.");
                    }
                    setImageUrl(json.url as string);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Upload failed.");
                  } finally {
                    setUploadingImage(false);
                  }
                }}
              />
            </label>
          </div>
          {imageUrl ? (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={name || "Category photo"}
                className="h-16 w-16 rounded-[12px] border border-line bg-white object-cover"
              />
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className={`flex-1 ${inputClasses}`}
              />
              <button
                type="button"
                onClick={() => setImageUrl("")}
                className="rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-red-600 hover:border-red-400"
              >
                Remove
              </button>
            </div>
          ) : null}
        </div>

        <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
          Place Under Main Category (optional)
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className={inputClasses}
          >
            <option value="">None — Show as a Main Category</option>
            {topLevelOptions.map((c) => (
              <option key={c.id} value={c.id}>
                Sub-category inside: {c.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-bold text-plum">Pick an Icon</span>
          <div className="flex flex-wrap gap-1.5">
            {ICON_SUGGESTIONS.map((item) => {
              const selected = icon === item.icon;
              return (
                <button
                  key={item.icon}
                  type="button"
                  onClick={() => setIcon(item.icon)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                    selected
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-white text-plum hover:border-brand"
                  }`}
                >
                  <Icon name={item.icon} className="text-[15px]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-[13px] font-bold text-plum">
          Short Description (shown on collection banner)
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClasses}
            placeholder="Warm glowing lamps etched with your favourite photo and names"
          />
        </label>

        <div>
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="text-[12.5px] font-semibold text-plum-muted underline hover:text-brand"
          >
            {showAdvanced ? "Hide advanced URL & position" : "More options (URL link & sort position)"}
          </button>

          {showAdvanced ? (
            <div className="mt-2.5 grid gap-3 rounded-[14px] border border-line bg-surface/60 p-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-[12px] font-bold text-plum-muted">
                URL Link Name (Slug)
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  className={inputClasses}
                />
              </label>
              <label className="flex flex-col gap-1 text-[12px] font-bold text-plum-muted">
                Display Order (smaller = earlier)
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className={inputClasses}
                />
              </label>
            </div>
          ) : null}
        </div>

        {error ? <p className="text-[13px] font-semibold text-red-600">{error}</p> : null}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 rounded-full bg-brand px-5 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
          >
            {busy ? "Saving…" : category ? "Save Category Changes" : "Create Category"}
          </button>
          {category ? (
            confirmDelete ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDelete()}
                className="rounded-full bg-red-600 px-4 py-2.5 text-[13px] font-bold text-white hover:bg-red-700"
              >
                Confirm Delete
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-full border border-red-200 px-4 py-2.5 text-[13px] font-semibold text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            )
          ) : null}
        </div>
      </form>

      {/* Sub-categories inside this main category */}
      {category && !category.parentId ? (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <h3 className="text-[13px] font-bold uppercase tracking-wide text-plum-muted">
            Sub-categories inside {category.name} ({subCategories.length})
          </h3>
          {subCategories.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {subCategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectCategory(sub)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] font-semibold text-plum hover:border-brand hover:text-brand"
                >
                  <span>↳ {sub.name}</span>
                  <span className="text-[11px] text-plum-muted">({sub.productCount})</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[12.5px] text-plum-muted">No sub-categories yet.</p>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder={`Add sub-category to ${category.name}…`}
              className={inputClasses}
            />
            <button
              type="button"
              disabled={subBusy || !newSubName.trim()}
              onClick={() => void handleCreateSubCategory()}
              className="shrink-0 rounded-full border border-brand px-4 py-2 text-[12.5px] font-bold text-brand hover:bg-section disabled:opacity-50"
            >
              {subBusy ? "Adding…" : "+ Add"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ProductDrawerContent({
  product,
  categories,
  initialCategoryIds,
  contextCategoryName,
  onSaved,
  onCancel,
}: {
  product: ProductAdminRow | null;
  categories: CategoryAdminRow[];
  initialCategoryIds?: string[];
  contextCategoryName?: string;
  onSaved: (message: string) => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(form: ProductFormState) {
    setBusy(true);
    setError(null);
    try {
      const url = product ? `/api/admin/products/${product.id}` : "/api/admin/products";
      const method = product ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toProductPayload(form)),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          payload.detail ??
            PRODUCT_ERROR_MESSAGES[payload.error as string] ??
            "Could not save product.",
        );
        return;
      }
      onSaved(
        product
          ? `Updated "${form.title.trim()}".`
          : `Added "${form.title.trim()}" to your store!`,
      );
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!product) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload.detail ?? "Could not delete product.");
        return;
      }
      onSaved(`Deleted "${product.title}".`);
    } catch {
      setError("Network error while deleting product.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ProductForm
        initial={
          product ? toProductForm(product) : createInitialProductForm(initialCategoryIds ?? [])
        }
        categories={categories}
        busy={busy}
        error={error}
        contextCategoryName={contextCategoryName}
        submitLabel={product ? "Save Product Changes" : "Publish Product to Store"}
        onSubmit={(form) => void handleSubmit(form)}
        onCancel={onCancel}
      />

      {product ? (
        <div className="flex items-center justify-between border-t border-line pt-4">
          <span className="text-[12.5px] text-plum-muted">Need to remove this product?</span>
          {confirmDelete ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDelete()}
              className="rounded-full bg-red-600 px-4 py-1.5 text-[12.5px] font-bold text-white hover:bg-red-700"
            >
              Confirm Delete Forever
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-full border border-red-200 px-4 py-1.5 text-[12.5px] font-semibold text-red-600 hover:bg-red-50"
            >
              Delete Product
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
