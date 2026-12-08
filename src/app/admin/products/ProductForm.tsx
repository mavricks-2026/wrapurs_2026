"use client";

import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import type { CategoryAdminRow } from "@/services/category.service";
import type { ProductAdminRow, ProductImageInput } from "@/services/product-admin.service";
import {
  DEFAULT_CUSTOMIZATION_CONFIG,
  type ProductCustomizationConfig,
} from "@/config/personalization";
import { CustomizationBuilder } from "./CustomizationBuilder";

/**
 * ProductForm — shared create/edit product form used by both
 * /admin/products and the selected-category panel in /admin/categories.
 *
 * Only type-only imports from admin services so Prisma and next/cache
 * are never pulled into the client bundle.
 */

export const PRODUCT_STATUSES = ["ACTIVE", "DRAFT", "ARCHIVED"] as const;

export const PRODUCT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "ACTIVE (Visible on store)",
  DRAFT: "DRAFT (Hidden)",
  ARCHIVED: "ARCHIVED",
};

export const PRODUCT_STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  DRAFT: "bg-amber-100 text-amber-800",
  ARCHIVED: "bg-gray-100 text-gray-600",
};

export type ProductFormState = {
  title: string;
  slug: string;
  description: string;
  priceInr: string;
  compareAtInr: string;
  status: string;
  categoryIds: string[];
  images: (ProductImageInput & { key: number })[];
  /** Comma-separated tag tokens; split on submit. */
  tags: string;
  isFeatured: boolean;
  /** String so the input can be blank; converted to number | null on submit. */
  homeOrder: string;
  badge: string;
  videoUrl: string;
  longDescriptionText: string;
  featuresText: string;
  careText: string;
  offersText: string;
  customizationConfig: ProductCustomizationConfig;
};

export const EMPTY_PRODUCT_FORM: ProductFormState = {
  title: "",
  slug: "",
  description: "",
  priceInr: "",
  compareAtInr: "",
  status: "ACTIVE",
  categoryIds: [],
  images: [],
  tags: "",
  isFeatured: false,
  homeOrder: "",
  badge: "",
  videoUrl: "",
  longDescriptionText: "",
  featuresText: "",
  careText: "",
  offersText: "",
  customizationConfig: DEFAULT_CUSTOMIZATION_CONFIG,
};

let imageKey = 0;

export function createInitialProductForm(categoryIds: string[] = []): ProductFormState {
  return {
    ...EMPTY_PRODUCT_FORM,
    categoryIds,
    images: [],
  };
}

export function toProductForm(row: ProductAdminRow): ProductFormState {
  return {
    title: row.title,
    slug: row.slug,
    description: row.description,
    priceInr: String(row.priceInr),
    compareAtInr: row.compareAtInr === null ? "" : String(row.compareAtInr),
    status: row.status,
    categoryIds: row.categories.map((category) => category.id),
    images: row.images.map((image) => ({
      key: imageKey++,
      url: image.url,
      alt: image.alt,
      isPrimary: image.isPrimary,
    })),
    tags: row.tags.join(", "),
    isFeatured: row.isFeatured,
    homeOrder: row.homeOrder === null ? "" : String(row.homeOrder),
    badge: row.badge ?? "",
    videoUrl: row.videoUrl ?? "",
    longDescriptionText: (row.longDescription ?? []).join("\n"),
    featuresText: (row.features ?? []).join("\n"),
    careText: (row.care ?? []).join("\n"),
    offersText: (row.offers ?? []).join("\n"),
    customizationConfig: row.customizationConfig ?? DEFAULT_CUSTOMIZATION_CONFIG,
  };
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function toProductPayload(form: ProductFormState) {
  const tags = form.tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const homeOrder = form.homeOrder.trim() === "" ? null : Number(form.homeOrder);

  return {
    title: form.title,
    slug: form.slug,
    description: form.description,
    priceInr: form.priceInr,
    compareAtInr: form.compareAtInr,
    status: form.status,
    categoryIds: form.categoryIds,
    images: form.images.map(({ url, alt, isPrimary }) => ({ url, alt, isPrimary })),
    tags,
    isFeatured: form.isFeatured,
    homeOrder,
    badge: form.badge.trim(),
    videoUrl: form.videoUrl.trim(),
    longDescription: form.longDescriptionText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    features: form.featuresText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    care: form.careText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    offers: form.offersText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    customizationConfig: form.customizationConfig,
  };
}

export const PRODUCT_ERROR_MESSAGES: Record<string, string> = {
  forbidden: "You are not authorized to manage products.",
  duplicate_slug: "That slug is already in use by another product.",
  not_found: "That product no longer exists.",
  database_error: "The database could not complete the request. Try again.",
  invalid_body: "The request was not understood.",
};

const inputClasses =
  "rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] text-plum outline-none focus:border-brand";

export function ProductForm({
  initial,
  categories,
  busy,
  error,
  submitLabel,
  contextCategoryName,
  onSubmit,
  onCancel,
}: {
  initial: ProductFormState;
  categories: CategoryAdminRow[];
  busy: boolean;
  error: string | null;
  submitLabel: string;
  contextCategoryName?: string;
  onSubmit: (form: ProductFormState) => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProductFormState>(initial);
  const [slugTouched, setSlugTouched] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [createdCategories, setCreatedCategories] = useState<CategoryAdminRow[]>([]);
  const [addingSubForParentId, setAddingSubForParentId] = useState<string | null>(null);
  const [newSubName, setNewSubName] = useState("");
  const [subBusy, setSubBusy] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const allCategories: CategoryAdminRow[] = [
    ...categories,
    ...createdCategories.filter((c) => !categories.some((existing) => existing.id === c.id)),
  ];

  const categoryIdsSet = new Set(allCategories.map((c) => c.id));
  const mainCategories = allCategories.filter(
    (c) => !c.parentId || !categoryIdsSet.has(c.parentId),
  );
  const childrenByParent = new Map<string, CategoryAdminRow[]>();
  for (const cat of allCategories) {
    if (cat.parentId && categoryIdsSet.has(cat.parentId)) {
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parentId, list);
    }
  }

  async function handleCreateSubCategory(parentId: string) {
    const trimmed = newSubName.trim();
    if (!trimmed) {
      setSubError("Please enter a sub-category name.");
      return;
    }
    const generatedSlug = slugify(trimmed);
    if (!generatedSlug) {
      setSubError("Sub-category name must contain letters or numbers.");
      return;
    }

    setSubBusy(true);
    setSubError(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          slug: generatedSlug,
          parentId,
          sortOrder: 0,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.category) {
        setSubError(payload.detail ?? "Could not create sub-category. Try again.");
        return;
      }

      const created: CategoryAdminRow = {
        id: payload.category.id,
        slug: payload.category.slug,
        name: payload.category.name,
        description: payload.category.description ?? null,
        icon: payload.category.icon ?? null,
        imageUrl: payload.category.imageUrl ?? null,
        sortOrder: payload.category.sortOrder ?? 0,
        parentId: payload.category.parentId ?? parentId,
        parentName:
          allCategories.find((cat) => cat.id === parentId)?.name ?? null,
        productCount: 0,
        subCategoryCount: 0,
      };

      setCreatedCategories((prev) => [...prev, created]);
      setForm((prev) => ({
        ...prev,
        categoryIds: prev.categoryIds.includes(created.id)
          ? prev.categoryIds
          : [...prev.categoryIds, created.id],
      }));
      setCategoryError(false);
      setNewSubName("");
      setAddingSubForParentId(null);
      router.refresh();
    } catch {
      setSubError("Could not reach the server. Try again.");
    } finally {
      setSubBusy(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadError(null);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.message || data.error || "Upload failed");
        }

        setForm((prev) => {
          const isFirst = prev.images.length === 0;
          return {
            ...prev,
            images: [
              ...prev.images,
              {
                key: imageKey++,
                url: data.url,
                alt: file.name.replace(/\.[^/.]+$/, ""),
                isPrimary: isFirst,
              },
            ],
          };
        });
      }
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingVideo(true);
    setVideoError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      if (res.status === 413) {
        throw new Error(
          "Video file exceeds the 4.5 MB hosting upload limit. Use a compressed MP4 under 4 MB or paste a YouTube / MP4 link below.",
        );
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.message || data.error || "Failed to upload video");
      }

      setForm((prev) => ({ ...prev, videoUrl: data.url as string }));
    } catch (err: unknown) {
      setVideoError(err instanceof Error ? err.message : "Failed to upload video");
    } finally {
      setUploadingVideo(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  }

  function set(key: keyof ProductFormState, value: string) {
    setForm((prev) => {
      if (key === "title" && !slugTouched) {
        return { ...prev, title: value, slug: slugify(value) };
      }
      return { ...prev, [key]: value };
    });
  }

  function setFeatured(value: boolean) {
    setForm((prev) => ({ ...prev, isFeatured: value }));
  }

  function toggleCategory(id: string) {
    setForm((prev) => {
      const nextCategoryIds = prev.categoryIds.includes(id)
        ? prev.categoryIds.filter((existing) => existing !== id)
        : [...prev.categoryIds, id];
      if (nextCategoryIds.length > 0) {
        setCategoryError(false);
      }
      return {
        ...prev,
        categoryIds: nextCategoryIds,
      };
    });
  }

  function updateImage(key: number, patch: Partial<ProductFormState["images"][number]>) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((image) => (image.key === key ? { ...image, ...patch } : image)),
    }));
  }

  function removeImage(key: number) {
    setForm((prev) => {
      const images = prev.images.filter((image) => image.key !== key);
      if (images.length > 0 && !images.some((image) => image.isPrimary)) {
        images[0].isPrimary = true;
      }
      return { ...prev, images };
    });
  }

  function addImage() {
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images.map((image, index) => ({ ...image, isPrimary: index === 0 })),
        { key: imageKey++, url: "", alt: "", isPrimary: prev.images.length === 0 },
      ],
    }));
  }

  const labelClasses = "flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted";

  return (
    <form
      className="flex flex-col gap-4 rounded-[16px] border border-line bg-section/60 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (form.categoryIds.length === 0) {
          setCategoryError(true);
          return;
        }
        setCategoryError(false);
        onSubmit(form);
      }}
    >
      {contextCategoryName ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-brand bg-section px-3.5 py-2 text-[13px] font-semibold text-plum">
          <span>
            Adding product to category:{" "}
            <strong className="text-brand">{contextCategoryName}</strong>
          </span>
          <span className="text-[11.5px] text-plum-muted">
            You can also assign additional categories below
          </span>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={`${labelClasses} sm:col-span-2`}>
          Product Name *
          <input
            className={inputClasses}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            maxLength={200}
            placeholder="e.g. Personalized Heart Photo Lamp"
            required
          />
        </label>
        <label className={`${labelClasses} sm:col-span-2`}>
          Short Description *
          <textarea
            className={`${inputClasses} min-h-[80px] resize-y`}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            maxLength={2000}
            placeholder="What makes this gift special?"
            required
          />
        </label>
        <label className={labelClasses}>
          Selling Price (₹) *
          <input
            className={inputClasses}
            value={form.priceInr}
            onChange={(e) => set("priceInr", e.target.value)}
            inputMode="numeric"
            placeholder="e.g. 499"
            required
          />
        </label>
        <label className={labelClasses}>
          <span className="flex items-center justify-between gap-2">
            <span>Original / MRP Price (₹, optional)</span>
            {Number(form.compareAtInr) > Number(form.priceInr) && Number(form.priceInr) > 0 ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-800">
                {Math.round(
                  ((Number(form.compareAtInr) - Number(form.priceInr)) /
                    Number(form.compareAtInr)) *
                    100,
                )}
                % OFF shown
              </span>
            ) : null}
          </span>
          <input
            className={inputClasses}
            value={form.compareAtInr}
            onChange={(e) => set("compareAtInr", e.target.value)}
            inputMode="numeric"
            placeholder="Strikethrough MRP e.g. 899"
          />
        </label>
        <label className={labelClasses}>
          Store Visibility *
          <select
            className={inputClasses}
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            {PRODUCT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {PRODUCT_STATUS_LABELS[value] ?? value}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClasses}>
          Highlight Ribbon Badge (optional)
          <input
            className={inputClasses}
            value={form.badge}
            onChange={(e) => set("badge", e.target.value)}
            maxLength={40}
            placeholder='e.g. "Bestseller" or "New"'
          />
        </label>
      </div>

      <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-white/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] font-bold text-plum">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            Show in &ldquo;Trending Now&rdquo; on Homepage
          </label>
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="text-[12px] font-semibold text-plum-muted underline hover:text-brand"
          >
            {showAdvanced ? "Hide advanced options" : "Advanced (Page URL, Keywords & Position)"}
          </button>
        </div>

        {showAdvanced ? (
          <div className="grid gap-3 border-t border-line/60 pt-3 sm:grid-cols-3">
            <label className={labelClasses}>
              Product URL (Slug) *
              <input
                className={inputClasses}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value);
                }}
                maxLength={200}
                placeholder="auto-from-name"
                required
              />
            </label>
            <label className={labelClasses}>
              Search Keywords (comma-separated)
              <input
                className={inputClasses}
                value={form.tags}
                onChange={(e) => set("tags", e.target.value)}
                placeholder="trending, birthday, couple"
              />
            </label>
            <label className={labelClasses}>
              Homepage Order (smaller = first)
              <input
                className={inputClasses}
                value={form.homeOrder}
                onChange={(e) => set("homeOrder", e.target.value)}
                inputMode="numeric"
                placeholder="e.g. 1"
              />
            </label>
          </div>
        ) : null}
      </div>

      <fieldset
        className={`flex flex-col gap-3 rounded-[14px] border p-3.5 transition-colors ${
          categoryError
            ? "border-red-400 bg-red-50/40 ring-2 ring-red-300"
            : "border-line bg-white/70"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="px-1 text-[13px] font-bold text-plum">
            Product Categories <span className="text-red-500">*</span>
          </legend>
          <div className="flex items-center gap-2">
            {form.categoryIds.length === 0 ? (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                0 selected (required)
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                ✓ {form.categoryIds.length} selected
              </span>
            )}
            {!contextCategoryName ? (
              <a
                href="/admin/categories"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12px] font-semibold text-brand underline hover:text-brand-dark"
              >
                + Manage categories
              </a>
            ) : null}
          </div>
        </div>

        <p className="text-[12px] text-plum-muted">
          Select a main category to choose or create its sub-categories, so shoppers can browse
          and filter cleanly on the storefront.
        </p>

        {categoryError ? (
          <div className="flex items-center gap-2 rounded-[10px] bg-red-100/90 px-3 py-2 text-[12.5px] font-semibold text-red-700">
            <span>⚠️</span>
            <span>Please select at least one category for this product before saving.</span>
          </div>
        ) : null}

        {allCategories.length === 0 ? (
          <div className="rounded-[10px] border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-800">
            No categories exist in the store yet. Please{" "}
            <a href="/admin/categories" target="_blank" className="font-bold underline">
              create a category first
            </a>{" "}
            before adding products.
          </div>
        ) : (
          <>
            {allCategories.length > 6 ? (
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Search categories or sub-categories…"
                className="max-w-xs rounded-[10px] border border-line bg-white px-3 py-1.5 text-[12.5px] text-plum outline-none focus:border-brand"
              />
            ) : null}

            {categorySearch.trim() ? (
              <div className="flex flex-wrap gap-2">
                {allCategories
                  .filter((category) => {
                    const q = categorySearch.trim().toLowerCase();
                    return (
                      category.name.toLowerCase().includes(q) ||
                      (category.parentName?.toLowerCase().includes(q) ?? false)
                    );
                  })
                  .map((category) => {
                    const checked = form.categoryIds.includes(category.id);
                    return (
                      <label
                        key={category.id}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-all ${
                          checked
                            ? "border-brand bg-brand text-white shadow-sm ring-1 ring-brand"
                            : "border-line bg-white text-plum hover:border-brand hover:text-brand"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => toggleCategory(category.id)}
                        />
                        <span>{checked ? "✓" : "+"}</span>
                        <span>
                          {category.parentName
                            ? `${category.parentName} › ${category.name}`
                            : category.name}
                        </span>
                      </label>
                    );
                  })}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  {mainCategories.map((category) => {
                    const checked = form.categoryIds.includes(category.id);
                    const subs = childrenByParent.get(category.id) ?? [];
                    const selectedSubCount = subs.filter((s) =>
                      form.categoryIds.includes(s.id),
                    ).length;

                    return (
                      <label
                        key={category.id}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-all ${
                          checked
                            ? "border-brand bg-brand text-white shadow-sm ring-1 ring-brand"
                            : "border-line bg-white text-plum hover:border-brand hover:text-brand"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => toggleCategory(category.id)}
                        />
                        <span>{checked ? "✓" : "+"}</span>
                        <span>{category.name}</span>
                        {subs.length > 0 ? (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold ${
                              checked
                                ? "bg-white/20 text-white"
                                : "bg-section text-plum-muted"
                            }`}
                          >
                            {selectedSubCount > 0
                              ? `${selectedSubCount}/${subs.length} sub`
                              : `${subs.length} sub`}
                          </span>
                        ) : null}
                      </label>
                    );
                  })}
                </div>

                {/* Sub-categories selector & quick-creator for selected main categories */}
                {mainCategories
                  .filter((mainCat) => {
                    const subs = childrenByParent.get(mainCat.id) ?? [];
                    return (
                      form.categoryIds.includes(mainCat.id) ||
                      subs.some((s) => form.categoryIds.includes(s.id))
                    );
                  })
                  .map((mainCat) => {
                    const subs = childrenByParent.get(mainCat.id) ?? [];
                    const isAddingHere = addingSubForParentId === mainCat.id;

                    return (
                      <div
                        key={`subs-${mainCat.id}`}
                        className="flex flex-col gap-2.5 rounded-[12px] border border-line bg-surface p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] font-bold text-plum">
                            Sub-categories in{" "}
                            <span className="text-brand">{mainCat.name}</span>
                          </span>
                          {!isAddingHere ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAddingSubForParentId(mainCat.id);
                                setNewSubName("");
                                setSubError(null);
                              }}
                              className="rounded-full border border-brand bg-white px-3 py-1 text-[11.5px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                            >
                              + Create Sub-Category
                            </button>
                          ) : null}
                        </div>

                        {subs.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {subs.map((sub) => {
                              const subChecked = form.categoryIds.includes(sub.id);
                              return (
                                <label
                                  key={sub.id}
                                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition-all ${
                                    subChecked
                                      ? "border-brand bg-brand text-white shadow-sm"
                                      : "border-line bg-white text-plum hover:border-brand hover:text-brand"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={subChecked}
                                    onChange={() => toggleCategory(sub.id)}
                                  />
                                  <span>{subChecked ? "✓" : "+"}</span>
                                  <span>{sub.name}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-[12px] text-plum-muted">
                            No sub-categories under {mainCat.name} yet. Click &ldquo;+ Create
                            Sub-Category&rdquo; to add one.
                          </p>
                        )}

                        {isAddingHere ? (
                          <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-white p-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={newSubName}
                                onChange={(e) => setNewSubName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    void handleCreateSubCategory(mainCat.id);
                                  }
                                }}
                                placeholder={`New sub-category under ${mainCat.name} (e.g. Birthday Edition)`}
                                maxLength={120}
                                className="w-full min-w-0 rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13px] text-plum outline-none focus:border-brand sm:w-auto sm:min-w-[220px] sm:flex-1"
                              />
                              <button
                                type="button"
                                disabled={subBusy}
                                onClick={() => void handleCreateSubCategory(mainCat.id)}
                                className="rounded-full bg-brand px-3.5 py-1.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                              >
                                {subBusy ? "Creating…" : "Create & Select"}
                              </button>
                              <button
                                type="button"
                                disabled={subBusy}
                                onClick={() => {
                                  setAddingSubForParentId(null);
                                  setSubError(null);
                                }}
                                className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-plum-muted hover:text-plum"
                              >
                                Cancel
                              </button>
                            </div>
                            {subError ? (
                              <p className="text-[12px] font-semibold text-red-600">{subError}</p>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
              </div>
            )}
          </>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-[14px] border border-line bg-white/70 p-3">
        <legend className="px-1 text-[12.5px] font-bold text-plum-muted">
          Product Images (Upload photo files directly or provide URL)
        </legend>
        {form.images.map((image) => (
          <div
            key={image.key}
            className="flex flex-wrap items-center gap-2.5 rounded-[12px] border border-line bg-white p-2"
          >
            {image.url ? (
              <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-[8px] border border-line bg-section">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.alt || "Product image"}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
              </div>
            ) : null}
            <input
              className={`${inputClasses} w-full min-w-0 sm:w-auto sm:flex-1`}
              value={image.url}
              placeholder="/uploads/… or /images/products/…"
              onChange={(e) => updateImage(image.key, { url: e.target.value })}
              maxLength={500}
            />
            <input
              className={`${inputClasses} w-full sm:w-36`}
              value={image.alt ?? ""}
              placeholder="Alt text"
              onChange={(e) => updateImage(image.key, { alt: e.target.value })}
              maxLength={200}
            />
            <label className="flex cursor-pointer items-center gap-1.5 text-[12.5px] font-bold text-plum-muted">
              <input
                type="radio"
                name="primary-image"
                checked={image.isPrimary}
                onChange={() =>
                  setForm((prev) => ({
                    ...prev,
                    images: prev.images.map((candidate) => ({
                      ...candidate,
                      isPrimary: candidate.key === image.key,
                    })),
                  }))
                }
              />
              Primary
            </label>
            <button
              type="button"
              onClick={() => removeImage(image.key)}
              className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-red-600 hover:border-red-400"
            >
              Remove
            </button>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-[12.5px] font-bold text-white shadow-soft transition-colors hover:bg-brand-dark disabled:opacity-50"
          >
            <span>📁 {uploading ? "Uploading Image…" : "Upload Photo from Files"}</span>
          </button>
          <button
            type="button"
            onClick={addImage}
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
          >
            + Add URL Manually
          </button>
        </div>
        {uploadError ? (
          <p className="text-[12.5px] font-semibold text-red-600">{uploadError}</p>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-[14px] border border-line bg-white/70 p-3">
        <legend className="px-1 text-[12.5px] font-bold text-plum-muted">
          Product Video (Optional — Upload MP4/WEBM clip or paste YouTube / Video URL)
        </legend>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
            className="hidden"
            onChange={handleVideoUpload}
          />
          <button
            type="button"
            disabled={uploadingVideo}
            onClick={() => videoInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-[12.5px] font-bold text-white shadow-soft transition-colors hover:bg-brand-dark disabled:opacity-50"
          >
            <span>🎬 {uploadingVideo ? "Uploading Video…" : "Upload Video File"}</span>
          </button>

          <input
            type="text"
            className={`${inputClasses} min-w-[200px] flex-1`}
            value={form.videoUrl}
            placeholder="/uploads/demo.mp4 or https://youtube.com/watch?v=... or https://.../video.mp4"
            maxLength={500}
            onChange={(e) => setForm((prev) => ({ ...prev, videoUrl: e.target.value }))}
          />

          {form.videoUrl ? (
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, videoUrl: "" }))}
              className="rounded-full border border-line bg-white px-3 py-1 text-[12px] font-semibold text-red-600 hover:border-red-400"
            >
              Remove Video
            </button>
          ) : null}
        </div>

        <p className="text-[11.5px] text-plum-muted">
          Upload short MP4/WEBM clips directly (keep under 4 MB on Vercel) or paste any YouTube /
          hosted MP4 link for larger product showcase videos.
        </p>

        {videoError ? (
          <p className="text-[12.5px] font-semibold text-red-600">{videoError}</p>
        ) : null}

        {form.videoUrl ? (
          form.videoUrl.includes("youtube.com") || form.videoUrl.includes("youtu.be") ? (
            <p className="rounded-[10px] bg-section px-3 py-2 text-[12px] font-semibold text-plum">
              ✓ YouTube video linked — it will embed cleanly in the product gallery.
            </p>
          ) : (
            <video
              controls
              playsInline
              muted
              src={form.videoUrl}
              className="max-h-52 w-full max-w-sm rounded-[12px] border border-line bg-black object-contain"
            />
          )
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-[14px] border border-line bg-white/70 p-3">
        <legend className="px-1 text-[12.5px] font-bold text-plum-muted">
          Product Details, Highlights &amp; Care (One item per line)
        </legend>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Detailed Story / Paragraphs
            <textarea
              rows={3}
              value={form.longDescriptionText}
              onChange={(e) => setForm((prev) => ({ ...prev, longDescriptionText: e.target.value }))}
              placeholder="Each line becomes a paragraph on the product page…"
              className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Key Features / Highlights
            <textarea
              rows={3}
              value={form.featuresText}
              onChange={(e) => setForm((prev) => ({ ...prev, featuresText: e.target.value }))}
              placeholder="Handcrafted archival acrylic&#10;Includes warm LED base"
              className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Care Instructions
            <textarea
              rows={2}
              value={form.careText}
              onChange={(e) => setForm((prev) => ({ ...prev, careText: e.target.value }))}
              placeholder="Wipe gently with microfiber cloth"
              className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13px] text-plum outline-none focus:border-brand"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] font-semibold text-plum-muted">
            Product Offers / Perks
            <textarea
              rows={2}
              value={form.offersText}
              onChange={(e) => setForm((prev) => ({ ...prev, offersText: e.target.value }))}
              placeholder="Free gift message included"
              className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13px] text-plum outline-none focus:border-brand"
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-[14px] border border-line bg-white/70 p-3">
        <legend className="px-1 text-[12.5px] font-bold text-plum-muted">
          Requirements &amp; Customer Personalization Inputs (What buyers must provide)
        </legend>
        <CustomizationBuilder
          value={form.customizationConfig}
          onChange={(next) =>
            setForm((prev) => ({ ...prev, customizationConfig: next }))
          }
        />
      </fieldset>

      {error ? <p className="text-[13px] font-semibold text-red-600">{error}</p> : null}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-brand px-5 py-2 text-[13.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="rounded-full border border-line bg-white px-5 py-2 text-[13.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
