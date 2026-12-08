"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import type { CategoryAdminRow } from "@/services/category.service";
import type { ProductAdminRow } from "@/services/product-admin.service";
import {
  createInitialProductForm,
  PRODUCT_ERROR_MESSAGES,
  PRODUCT_STATUS_STYLES,
  ProductForm,
  toProductForm,
  toProductPayload,
  type ProductFormState,
} from "../products/ProductForm";

/**
 * CategoriesManager — client-side CRUD for /admin/categories.
 * Supports main categories and nested sub-categories. Selecting any category
 * opens its inline workspace to manage/create sub-categories and add or edit
 * products directly inside that category (or sub-category).
 */

type FormState = {
  name: string;
  slug: string;
  description: string;
  icon: string;
  imageUrl: string;
  sortOrder: string;
  parentId: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  description: "",
  icon: "",
  imageUrl: "",
  sortOrder: "0",
  parentId: "",
};

function createEmptyForm(parentId = ""): FormState {
  return {
    ...EMPTY_FORM,
    parentId,
  };
}

function toForm(row: CategoryAdminRow): FormState {
  return {
    name: row.name,
    slug: row.slug,
    description: row.description ?? "",
    icon: row.icon ?? "",
    imageUrl: row.imageUrl ?? "",
    sortOrder: String(row.sortOrder),
    parentId: row.parentId ?? "",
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

function buildCategoryTreeOrder(categories: CategoryAdminRow[]): CategoryAdminRow[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const childrenByParent = new Map<string, CategoryAdminRow[]>();
  const roots: CategoryAdminRow[] = [];

  for (const cat of categories) {
    if (cat.parentId && byId.has(cat.parentId)) {
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parentId, list);
    } else {
      roots.push(cat);
    }
  }

  const ordered: CategoryAdminRow[] = [];
  const visited = new Set<string>();

  function visit(node: CategoryAdminRow) {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    ordered.push(node);
    const children = childrenByParent.get(node.id) ?? [];
    for (const child of children) {
      visit(child);
    }
  }

  for (const root of roots) {
    visit(root);
  }
  for (const cat of categories) {
    visit(cat);
  }
  return ordered;
}

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "You are not authorized to manage categories.",
  duplicate_slug: "That slug is already in use by another category.",
  not_found: "That category no longer exists.",
  database_error: "The database could not complete the request. Try again.",
  invalid_body: "The request was not understood.",
};

function CategoryForm({
  initial,
  parentOptions,
  lockedParentName,
  busy,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: FormState;
  parentOptions: CategoryAdminRow[];
  lockedParentName?: string;
  busy: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (form: FormState) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const [slugTouched, setSlugTouched] = useState(false);

  function set(key: keyof FormState, value: string) {
    setForm((prev) => {
      if (key === "name" && !slugTouched) {
        return { ...prev, name: value, slug: slugify(value) };
      }
      return { ...prev, [key]: value };
    });
  }

  const inputClasses =
    "rounded-[12px] border border-line bg-white px-3 py-2 text-[14px] text-plum outline-none focus:border-brand";

  return (
    <form
      className="flex flex-col gap-3 rounded-[16px] border border-line bg-surface p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(form);
      }}
    >
      {lockedParentName ? (
        <div className="flex items-center justify-between gap-2 rounded-[10px] border border-brand bg-section px-3.5 py-2 text-[13px] font-semibold text-plum">
          <span>
            Creating sub-category inside:{" "}
            <strong className="text-brand">{lockedParentName}</strong>
          </span>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Name *
          <input
            className={inputClasses}
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Slug *
          <input
            className={inputClasses}
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set("slug", e.target.value);
            }}
            maxLength={120}
            placeholder="auto-from-name"
            required
          />
        </label>
        {!lockedParentName ? (
          <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted sm:col-span-2">
            Parent Category (leave empty for top-level main category)
            <select
              className={inputClasses}
              value={form.parentId}
              onChange={(e) => set("parentId", e.target.value)}
            >
              <option value="">None (Top-level main category)</option>
              {parentOptions.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="flex flex-col gap-1.5 text-[12.5px] font-bold text-plum-muted sm:col-span-2">
          <span>Category Photo (Shown on Homepage)</span>
          <div className="flex flex-wrap items-center gap-2.5">
            {form.imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={form.imageUrl}
                alt={form.name || "Category photo"}
                className="h-12 w-12 rounded-[10px] border border-line bg-white object-cover"
              />
            ) : null}
            <input
              className={`min-w-[200px] flex-1 ${inputClasses}`}
              value={form.imageUrl}
              onChange={(e) => set("imageUrl", e.target.value)}
              placeholder="/uploads/... or upload a square photo"
            />
            <label className="cursor-pointer rounded-full bg-brand px-3.5 py-2 text-[12px] font-bold text-white hover:bg-brand-dark">
              {form.imageUrl ? "Change Photo" : "+ Upload Photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const fd = new FormData();
                  fd.append("file", file);
                  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
                  const json = await res.json().catch(() => ({}));
                  if (res.ok && json.url) set("imageUrl", json.url as string);
                }}
              />
            </label>
            {form.imageUrl ? (
              <button
                type="button"
                onClick={() => set("imageUrl", "")}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-red-600 hover:border-red-400"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Icon (Fallback if no photo)
          <input
            className={inputClasses}
            value={form.icon}
            onChange={(e) => set("icon", e.target.value)}
            maxLength={64}
            placeholder="e.g. redeem"
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Sort order
          <input
            className={inputClasses}
            value={form.sortOrder}
            onChange={(e) => set("sortOrder", e.target.value)}
            inputMode="numeric"
          />
        </label>
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted sm:col-span-2">
          Description
          <textarea
            className={`${inputClasses} min-h-[72px] resize-y`}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            maxLength={1000}
          />
        </label>
      </div>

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

function SelectedCategoryPanel({
  category,
  allCategories,
  subCategories,
  products,
  loadingProducts,
  loadError,
  addingSubCategory,
  editingSubCategory,
  subCategoryBusy,
  subCategoryError,
  addingProduct,
  initialProductCategoryIds,
  editingProduct,
  productBusy,
  productError,
  successMessage,
  onStartAddSubCategory,
  onStartEditSubCategory,
  onCancelSubCategoryForm,
  onSubmitCreateSubCategory,
  onSubmitEditSubCategory,
  onDeleteSubCategory,
  onSelectCategory,
  onStartAddProduct,
  onStartEditProduct,
  onCancelProductForm,
  onSubmitCreateProduct,
  onSubmitEditProduct,
  onDeleteProduct,
  onRetryLoad,
  onClose,
}: {
  category: CategoryAdminRow;
  allCategories: CategoryAdminRow[];
  subCategories: CategoryAdminRow[];
  products: ProductAdminRow[];
  loadingProducts: boolean;
  loadError: string | null;
  addingSubCategory: boolean;
  editingSubCategory: CategoryAdminRow | null;
  subCategoryBusy: boolean;
  subCategoryError: string | null;
  addingProduct: boolean;
  initialProductCategoryIds: string[];
  editingProduct: ProductAdminRow | null;
  productBusy: boolean;
  productError: string | null;
  successMessage: string | null;
  onStartAddSubCategory: () => void;
  onStartEditSubCategory: (sub: CategoryAdminRow) => void;
  onCancelSubCategoryForm: () => void;
  onSubmitCreateSubCategory: (form: FormState) => void;
  onSubmitEditSubCategory: (id: string, form: FormState) => void;
  onDeleteSubCategory: (sub: CategoryAdminRow) => void;
  onSelectCategory: (id: string, openAddProduct?: boolean) => void;
  onStartAddProduct: (categoryIds?: string[]) => void;
  onStartEditProduct: (product: ProductAdminRow) => void;
  onCancelProductForm: () => void;
  onSubmitCreateProduct: (form: ProductFormState) => void;
  onSubmitEditProduct: (id: string, form: ProductFormState) => void;
  onDeleteProduct: (product: ProductAdminRow) => void;
  onRetryLoad: () => void;
  onClose: () => void;
}) {
  const isTopLevel = !category.parentId;
  const topLevelOptions = allCategories.filter((c) => !c.parentId && c.id !== editingSubCategory?.id);

  return (
    <div className="flex flex-col gap-5 rounded-[16px] border border-brand bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
              {isTopLevel ? "Selected Category" : "Selected Sub-Category"}
            </span>
            {category.parentName ? (
              <span className="text-[13px] font-semibold text-plum-muted">
                {category.parentName} ›
              </span>
            ) : null}
            <h3 className="font-display text-[22px] text-plum">{category.name}</h3>
            <span className="font-mono text-[12px] text-plum-muted">
              /collections/{category.slug}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-plum-muted">
            {isTopLevel ? (
              <>
                Create or manage sub-categories under <strong>{category.name}</strong>, or add
                products directly.
              </>
            ) : (
              <>
                Add new products directly to sub-category <strong>{category.name}</strong> or edit
                existing items below.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isTopLevel && !addingSubCategory ? (
            <button
              type="button"
              onClick={onStartAddSubCategory}
              className="rounded-full border border-brand bg-white px-4 py-2 text-[13px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
            >
              + Create Sub-Category
            </button>
          ) : null}
          {!addingProduct ? (
            <button
              type="button"
              onClick={() =>
                onStartAddProduct(
                  category.parentId ? [category.parentId, category.id] : [category.id],
                )
              }
              className="rounded-full bg-brand px-4 py-2 text-[13px] font-semibold text-white shadow-soft transition-opacity hover:opacity-90"
            >
              + Add Product to {category.name}
            </button>
          ) : null}
          <Link
            href={`/admin/products?categoryId=${category.id}`}
            className="rounded-full border border-line bg-white px-3.5 py-2 text-[12.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
          >
            View in Products tab ↗
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-line bg-white px-3.5 py-2 text-[12.5px] font-semibold text-plum-muted transition-colors hover:border-brand hover:text-brand"
          >
            Close
          </button>
        </div>
      </div>

      {successMessage ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] font-semibold text-emerald-800">
          <span>✓ {successMessage}</span>
          <Link
            href={`/collections/${category.slug}`}
            target="_blank"
            className="text-[12.5px] font-bold text-emerald-900 underline"
          >
            View collection on store ↗
          </Link>
        </div>
      ) : null}

      {/* Sub-categories management section */}
      {isTopLevel || subCategories.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-[14px] border border-line bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-[13px] font-bold uppercase tracking-wide text-plum-muted">
                Sub-Categories under {category.name} ({subCategories.length})
              </h4>
              <p className="text-[12px] text-plum-muted">
                Shoppers visiting <span className="font-mono">/collections/{category.slug}</span>{" "}
                can filter by these sub-categories.
              </p>
            </div>
            {!addingSubCategory ? (
              <button
                type="button"
                onClick={onStartAddSubCategory}
                className="rounded-full border border-brand bg-section px-3.5 py-1.5 text-[12.5px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
              >
                + Create Sub-Category
              </button>
            ) : null}
          </div>

          {addingSubCategory ? (
            <CategoryForm
              key={`add-sub-${category.id}`}
              initial={createEmptyForm(category.id)}
              parentOptions={topLevelOptions}
              lockedParentName={category.name}
              busy={subCategoryBusy}
              error={subCategoryError}
              submitLabel={`Create Sub-Category in ${category.name}`}
              onSubmit={onSubmitCreateSubCategory}
              onCancel={onCancelSubCategoryForm}
            />
          ) : null}

          {editingSubCategory ? (
            <CategoryForm
              key={`edit-sub-${editingSubCategory.id}`}
              initial={toForm(editingSubCategory)}
              parentOptions={topLevelOptions}
              busy={subCategoryBusy}
              error={subCategoryError}
              submitLabel="Save sub-category changes"
              onSubmit={(form) => onSubmitEditSubCategory(editingSubCategory.id, form)}
              onCancel={onCancelSubCategoryForm}
            />
          ) : null}

          {subCategories.length === 0 && !addingSubCategory ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-dashed border-line bg-surface px-4 py-3 text-[13px] text-plum-muted">
              <span>
                No sub-categories under <strong>{category.name}</strong> yet.
              </span>
              <button
                type="button"
                onClick={onStartAddSubCategory}
                className="font-semibold text-brand underline hover:text-brand-dark"
              >
                + Create first sub-category
              </button>
            </div>
          ) : subCategories.length > 0 ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {subCategories.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-line bg-surface px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectCategory(sub.id, false)}
                        className="truncate text-left font-semibold text-plum hover:text-brand hover:underline"
                      >
                        ↳ {sub.name}
                      </button>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          sub.productCount > 0
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-white text-plum-muted"
                        }`}
                      >
                        {sub.productCount} {sub.productCount === 1 ? "product" : "products"}
                      </span>
                    </div>
                    <p className="font-mono text-[11.5px] text-plum-muted">{sub.slug}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartAddProduct([category.id, sub.id])}
                      className="rounded-full border border-brand bg-white px-2.5 py-1 text-[11.5px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                    >
                      + Product
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartEditSubCategory(sub)}
                      className="rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-plum hover:border-brand hover:text-brand"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={subCategoryBusy}
                      onClick={() => onDeleteSubCategory(sub)}
                      className="rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-semibold text-red-600 hover:border-red-400 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {addingProduct ? (
        <ProductForm
          key={`add-${category.id}-${initialProductCategoryIds.join("-")}`}
          initial={createInitialProductForm(initialProductCategoryIds)}
          categories={allCategories}
          busy={productBusy}
          error={productError}
          contextCategoryName={category.name}
          submitLabel={`Add Product to ${category.name}`}
          onSubmit={onSubmitCreateProduct}
          onCancel={onCancelProductForm}
        />
      ) : null}

      {editingProduct ? (
        <ProductForm
          key={`edit-${editingProduct.id}`}
          initial={toProductForm(editingProduct)}
          categories={allCategories}
          busy={productBusy}
          error={productError}
          contextCategoryName={category.name}
          submitLabel="Save product changes"
          onSubmit={(form) => onSubmitEditProduct(editingProduct.id, form)}
          onCancel={onCancelProductForm}
        />
      ) : null}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-[13px] font-bold uppercase tracking-wide text-plum-muted">
            Products in {category.name} ({loadingProducts ? "…" : products.length})
          </h4>
        </div>

        {loadingProducts ? (
          <div className="rounded-[12px] border border-line bg-white p-4 text-center text-[13.5px] text-plum-muted">
            Loading products in {category.name}…
          </div>
        ) : loadError ? (
          <div className="flex items-center justify-between rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={onRetryLoad}
              className="rounded-full border border-red-300 bg-white px-3 py-1 text-[12px] font-semibold text-red-700 hover:bg-red-100"
            >
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2.5 rounded-[14px] border border-dashed border-line bg-white/80 p-6 text-center">
            <p className="text-[13.5px] text-plum-muted">
              No database products assigned to <strong>{category.name}</strong> yet.
            </p>
            {!addingProduct ? (
              <button
                type="button"
                onClick={() =>
                  onStartAddProduct(
                    category.parentId ? [category.parentId, category.id] : [category.id],
                  )
                }
                className="rounded-full bg-brand px-4 py-1.5 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90"
              >
                + Add First Product to {category.name}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {products.map((product) => {
              const thumb =
                product.images.find((img) => img.isPrimary)?.url ?? product.images[0]?.url;
              return (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-line bg-white p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {thumb ? (
                      <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-[10px] border border-line bg-section">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb}
                          alt={product.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[10px] border border-line bg-section text-[11px] font-bold text-plum-muted">
                        No img
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-plum">{product.title}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-plum-muted">
                        <span className="font-semibold text-plum">
                          ₹{product.priceInr.toLocaleString("en-IN")}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                            PRODUCT_STATUS_STYLES[product.status] ?? "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {product.status}
                        </span>
                        {product.categories
                          .filter((c) => c.parentId !== null)
                          .map((sub) => (
                            <span
                              key={sub.id}
                              className="rounded-full bg-section px-2 py-0.5 text-[10.5px] font-semibold text-brand"
                            >
                              {sub.name}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onStartEditProduct(product)}
                      className="rounded-full border border-line px-3 py-1 text-[12px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={productBusy}
                      onClick={() => onDeleteProduct(product)}
                      className="rounded-full border border-line px-3 py-1 text-[12px] font-semibold text-red-600 transition-colors hover:border-red-400 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function CategoriesManager({
  initialCategories,
}: {
  initialCategories: CategoryAdminRow[];
}) {
  const router = useRouter();
  const orderedCategories = buildCategoryTreeOrder(initialCategories);
  const topLevelCategories = orderedCategories.filter((c) => !c.parentId);

  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragCatId, setDragCatId] = useState<string | null>(null);
  const [dragOverCatId, setDragOverCatId] = useState<string | null>(null);
  const [reorderedTopIds, setReorderedTopIds] = useState<string[] | null>(null);

  const displayTopCategories = reorderedTopIds
    ? (reorderedTopIds
        .map((id) => topLevelCategories.find((c) => c.id === id))
        .filter(Boolean) as CategoryAdminRow[])
    : topLevelCategories;

  async function handleReorderTop(fromId: string, toId: string) {
    if (!fromId || !toId || fromId === toId) return;
    const current = displayTopCategories.map((c) => c.id);
    const fromIdx = current.indexOf(fromId);
    const toIdx = current.indexOf(toId);
    if (fromIdx < 0 || toIdx < 0) return;

    const nextIds = [...current];
    const [moved] = nextIds.splice(fromIdx, 1);
    nextIds.splice(toIdx, 0, moved);
    setReorderedTopIds(nextIds);

    const res = await fetch("/api/admin/categories/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: nextIds }),
    });
    if (res.ok) {
      setReorderedTopIds(null);
      router.refresh();
    } else {
      setReorderedTopIds(null);
      setError("Could not save category order.");
    }
  }

  // Selected category workspace state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [categoryProducts, setCategoryProducts] = useState<ProductAdminRow[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Sub-category creation/edit inside SelectedCategoryPanel
  const [addingSubCategory, setAddingSubCategory] = useState(false);
  const [editingSubCategory, setEditingSubCategory] = useState<CategoryAdminRow | null>(null);
  const [subCategoryBusy, setSubCategoryBusy] = useState(false);
  const [subCategoryError, setSubCategoryError] = useState<string | null>(null);

  // Product creation/edit inside SelectedCategoryPanel
  const [addingProduct, setAddingProduct] = useState(false);
  const [initialProductCategoryIds, setInitialProductCategoryIds] = useState<string[]>([]);
  const [editingProduct, setEditingProduct] = useState<ProductAdminRow | null>(null);
  const [productBusy, setProductBusy] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fetchCounterRef = useRef(0);
  const selectedPanelRef = useRef<HTMLDivElement>(null);

  const selectedCategory =
    orderedCategories.find((category) => category.id === selectedId) ?? null;
  const selectedSubCategories = selectedCategory
    ? orderedCategories.filter((category) => category.parentId === selectedCategory.id)
    : [];

  async function loadCategoryProducts(categoryId: string) {
    const requestId = ++fetchCounterRef.current;
    setLoadingProducts(true);
    setLoadError(null);
    try {
      const res = await fetch(
        `/api/admin/products?categoryId=${encodeURIComponent(categoryId)}&limit=100`,
      );
      const data = await res.json().catch(() => ({}));
      if (requestId !== fetchCounterRef.current) return;
      if (!res.ok) {
        setLoadError(data.detail ?? "Could not load products for this category.");
        return;
      }
      setCategoryProducts(Array.isArray(data.items) ? data.items : []);
    } catch {
      if (requestId !== fetchCounterRef.current) return;
      setLoadError("Could not reach the server. Try again.");
    } finally {
      if (requestId === fetchCounterRef.current) {
        setLoadingProducts(false);
      }
    }
  }

  useEffect(() => {
    if (!selectedId) {
      setCategoryProducts([]);
      return;
    }
    void loadCategoryProducts(selectedId);
  }, [selectedId]);

  function selectCategory(
    categoryId: string,
    mode: "view" | "addProduct" | "addSubCategory" = "view",
  ) {
    const target = orderedCategories.find((c) => c.id === categoryId);
    setEditingId(null);
    setCreating(false);
    setError(null);
    setProductError(null);
    setSubCategoryError(null);
    setSuccessMessage(null);
    setEditingProduct(null);
    setEditingSubCategory(null);

    if (selectedId === categoryId && mode === "view") {
      setSelectedId(null);
      setAddingProduct(false);
      setAddingSubCategory(false);
      return;
    }

    setSelectedId(categoryId);
    setAddingProduct(mode === "addProduct");
    setAddingSubCategory(mode === "addSubCategory");
    if (mode === "addProduct" && target) {
      setInitialProductCategoryIds(
        target.parentId ? [target.parentId, target.id] : [target.id],
      );
    }
    window.setTimeout(() => {
      selectedPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  }

  async function send(url: string, method: string, body?: FormState) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          payload.detail ??
            ERROR_MESSAGES[payload.error as string] ??
            "Something went wrong. Try again.",
        );
        return;
      }
      setCreating(false);
      setEditingId(null);
      if (method === "DELETE" && selectedId && url.endsWith(`/${selectedId}`)) {
        setSelectedId(null);
      }
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitSubCategory(url: string, method: string, body?: FormState) {
    setSubCategoryBusy(true);
    setSubCategoryError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setSubCategoryError(
          payload.detail ??
            ERROR_MESSAGES[payload.error as string] ??
            "Something went wrong. Try again.",
        );
        return;
      }
      setAddingSubCategory(false);
      setEditingSubCategory(null);
      if (method === "POST" && payload.category?.name && selectedCategory) {
        setSuccessMessage(
          `Sub-category "${payload.category.name}" created under "${selectedCategory.name}".`,
        );
      } else if (method === "PATCH" && payload.category?.name) {
        setSuccessMessage(`Sub-category "${payload.category.name}" updated.`);
      } else if (method === "DELETE") {
        setSuccessMessage("Sub-category deleted.");
      }
      router.refresh();
    } catch {
      setSubCategoryError("Could not reach the server. Try again.");
    } finally {
      setSubCategoryBusy(false);
    }
  }

  async function submitProduct(url: string, method: string, form?: ProductFormState) {
    setProductBusy(true);
    setProductError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch(url, {
        method,
        headers: form ? { "Content-Type": "application/json" } : undefined,
        body: form ? JSON.stringify(toProductPayload(form)) : undefined,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setProductError(
          payload.detail ??
            PRODUCT_ERROR_MESSAGES[payload.error as string] ??
            "Something went wrong. Try again.",
        );
        return;
      }

      setAddingProduct(false);
      setEditingProduct(null);
      if (method === "POST" && payload.product?.title && selectedCategory) {
        setSuccessMessage(
          `Product "${payload.product.title}" added to "${selectedCategory.name}".`,
        );
      } else if (method === "PATCH" && payload.product?.title) {
        setSuccessMessage(`Product "${payload.product.title}" updated.`);
      } else if (method === "DELETE") {
        setSuccessMessage("Product deleted.");
      }

      if (selectedId) {
        await loadCategoryProducts(selectedId);
      }
      router.refresh();
    } catch {
      setProductError("Could not reach the server. Try again.");
    } finally {
      setProductBusy(false);
    }
  }

  function handleDelete(row: CategoryAdminRow) {
    const extra =
      row.subCategoryCount > 0
        ? ` Its ${row.subCategoryCount} sub-categor${row.subCategoryCount === 1 ? "y" : "ies"} will become top-level categories.`
        : "";
    if (!window.confirm(`Delete the category "${row.name}"?${extra} This cannot be undone.`)) {
      return;
    }
    void send(`/api/admin/categories/${row.id}`, "DELETE");
  }

  function handleDeleteSubCategory(sub: CategoryAdminRow) {
    if (!window.confirm(`Delete the sub-category "${sub.name}"? This cannot be undone.`)) return;
    void submitSubCategory(`/api/admin/categories/${sub.id}`, "DELETE");
  }

  function handleDeleteProduct(product: ProductAdminRow) {
    if (!window.confirm(`Delete the product "${product.title}"? This cannot be undone.`)) return;
    void submitProduct(`/api/admin/products/${product.id}`, "DELETE");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {!creating ? (
            <button
              type="button"
              onClick={() => {
                setCreating(true);
                setEditingId(null);
                setError(null);
              }}
              className="rounded-full bg-brand px-5 py-2 text-[13.5px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              + New category
            </button>
          ) : null}

          {orderedCategories.length > 0 ? (
            <label className="flex w-full flex-col gap-1 text-[13px] font-semibold text-plum-muted sm:w-auto sm:flex-row sm:items-center sm:gap-2">
              <span>Select category:</span>
              <select
                value={selectedId ?? ""}
                onChange={(e) => {
                  const id = e.target.value;
                  if (!id) {
                    setSelectedId(null);
                    setAddingProduct(false);
                    setAddingSubCategory(false);
                    setEditingProduct(null);
                    setEditingSubCategory(null);
                  } else {
                    selectCategory(id, "view");
                  }
                }}
                className="w-full rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-plum outline-none focus:border-brand sm:w-auto sm:py-1.5"
              >
                <option value="">Choose a category…</option>
                {orderedCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.parentId ? `↳ ${cat.name}` : cat.name} ({cat.productCount}{" "}
                    {cat.productCount === 1 ? "product" : "products"})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        {displayTopCategories.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-[16px] border border-line bg-white px-4 py-3 shadow-soft">
            <span className="text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
              Top Menu Order (Hold &amp; Drag):
            </span>
            {displayTopCategories.map((cat) => (
              <div
                key={cat.id}
                draggable
                onDragStart={(e) => {
                  setDragCatId(cat.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", cat.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverCatId !== cat.id) setDragOverCatId(cat.id);
                }}
                onDragLeave={() => {
                  if (dragOverCatId === cat.id) setDragOverCatId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceId = dragCatId || e.dataTransfer.getData("text/plain");
                  setDragCatId(null);
                  setDragOverCatId(null);
                  void handleReorderTop(sourceId, cat.id);
                }}
                onDragEnd={() => {
                  setDragCatId(null);
                  setDragOverCatId(null);
                }}
                className={`inline-flex cursor-grab items-center gap-1.5 rounded-full border bg-surface px-3 py-1 text-[12px] font-semibold text-plum transition-all active:cursor-grabbing ${
                  dragOverCatId === cat.id
                    ? "scale-105 border-brand bg-section ring-2 ring-brand/30"
                    : dragCatId === cat.id
                      ? "border-brand/50 opacity-50"
                      : "border-line hover:border-brand hover:text-brand"
                }`}
              >
                <span className="select-none text-[11px] text-plum-muted/70" aria-hidden="true">
                  ⋮⋮
                </span>
                <span>{cat.name}</span>
              </div>
            ))}
          </div>
        ) : null}

        {selectedCategory ? (
          <div className="flex flex-wrap items-center gap-2">
            {!selectedCategory.parentId ? (
              <button
                type="button"
                onClick={() => {
                  setAddingSubCategory(true);
                  setEditingSubCategory(null);
                  setSubCategoryError(null);
                }}
                className="rounded-full border border-brand bg-white px-4 py-1.5 text-[13px] font-bold text-brand transition-colors hover:bg-brand hover:text-white"
              >
                + Create Sub-Category
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setInitialProductCategoryIds(
                  selectedCategory.parentId
                    ? [selectedCategory.parentId, selectedCategory.id]
                    : [selectedCategory.id],
                );
                setAddingProduct(true);
                setEditingProduct(null);
                setProductError(null);
              }}
              className="rounded-full border border-brand bg-section px-4 py-1.5 text-[13px] font-bold text-brand transition-colors hover:bg-brand hover:text-white"
            >
              + Add Product to {selectedCategory.name}
            </button>
          </div>
        ) : (
          <span className="text-[12.5px] font-medium text-plum-muted">
            Click any category below to select it, create sub-categories, or add products
          </span>
        )}
      </div>

      {creating ? (
        <CategoryForm
          initial={EMPTY_FORM}
          parentOptions={topLevelCategories}
          busy={busy}
          error={error}
          submitLabel="Create category"
          onSubmit={(form) => void send("/api/admin/categories", "POST", form)}
          onCancel={() => {
            setCreating(false);
            setError(null);
          }}
        />
      ) : null}

      {selectedCategory && editingId !== selectedCategory.id ? (
        <div ref={selectedPanelRef}>
          <SelectedCategoryPanel
            category={selectedCategory}
            allCategories={orderedCategories}
            subCategories={selectedSubCategories}
            products={categoryProducts}
            loadingProducts={loadingProducts}
            loadError={loadError}
            addingSubCategory={addingSubCategory}
            editingSubCategory={editingSubCategory}
            subCategoryBusy={subCategoryBusy}
            subCategoryError={subCategoryError}
            addingProduct={addingProduct}
            initialProductCategoryIds={initialProductCategoryIds}
            editingProduct={editingProduct}
            productBusy={productBusy}
            productError={productError}
            successMessage={successMessage}
            onStartAddSubCategory={() => {
              setAddingSubCategory(true);
              setEditingSubCategory(null);
              setSubCategoryError(null);
              setSuccessMessage(null);
            }}
            onStartEditSubCategory={(sub) => {
              setEditingSubCategory(sub);
              setAddingSubCategory(false);
              setSubCategoryError(null);
              setSuccessMessage(null);
            }}
            onCancelSubCategoryForm={() => {
              setAddingSubCategory(false);
              setEditingSubCategory(null);
              setSubCategoryError(null);
            }}
            onSubmitCreateSubCategory={(form) =>
              void submitSubCategory("/api/admin/categories", "POST", form)
            }
            onSubmitEditSubCategory={(id, form) =>
              void submitSubCategory(`/api/admin/categories/${id}`, "PATCH", form)
            }
            onDeleteSubCategory={handleDeleteSubCategory}
            onSelectCategory={(id, openAddProduct) =>
              selectCategory(id, openAddProduct ? "addProduct" : "view")
            }
            onStartAddProduct={(catIds) => {
              setInitialProductCategoryIds(
                catIds && catIds.length > 0 ? catIds : [selectedCategory.id],
              );
              setAddingProduct(true);
              setEditingProduct(null);
              setProductError(null);
              setSuccessMessage(null);
            }}
            onStartEditProduct={(product) => {
              setEditingProduct(product);
              setAddingProduct(false);
              setProductError(null);
              setSuccessMessage(null);
            }}
            onCancelProductForm={() => {
              setAddingProduct(false);
              setEditingProduct(null);
              setProductError(null);
            }}
            onSubmitCreateProduct={(form) =>
              void submitProduct("/api/admin/products", "POST", form)
            }
            onSubmitEditProduct={(id, form) =>
              void submitProduct(`/api/admin/products/${id}`, "PATCH", form)
            }
            onDeleteProduct={handleDeleteProduct}
            onRetryLoad={() => void loadCategoryProducts(selectedCategory.id)}
            onClose={() => {
              setSelectedId(null);
              setAddingProduct(false);
              setAddingSubCategory(false);
              setEditingProduct(null);
              setEditingSubCategory(null);
              setProductError(null);
              setSubCategoryError(null);
              setSuccessMessage(null);
            }}
          />
        </div>
      ) : null}

      {/* Mobile card list */}
      <div className="flex flex-col gap-3 md:hidden">
        {orderedCategories.length === 0 ? (
          <div className="rounded-[20px] border border-line bg-white p-6 text-center text-[14px] text-plum-muted shadow-soft">
            No categories found in the database.
          </div>
        ) : (
          orderedCategories.map((row) => {
            const isSelected = selectedId === row.id;
            const isEditing = editingId === row.id;
            const isSub = Boolean(row.parentId);

            if (isEditing) {
              return (
                <div key={row.id}>
                  <CategoryForm
                    initial={toForm(row)}
                    parentOptions={topLevelCategories.filter((c) => c.id !== row.id)}
                    busy={busy}
                    error={error}
                    submitLabel="Save changes"
                    onSubmit={(form) =>
                      void send(`/api/admin/categories/${row.id}`, "PATCH", form)
                    }
                    onCancel={() => {
                      setEditingId(null);
                      setError(null);
                    }}
                  />
                </div>
              );
            }

            return (
              <div
                key={row.id}
                onClick={() => selectCategory(row.id, "view")}
                className={`cursor-pointer rounded-[18px] border p-4 shadow-soft transition-colors ${
                  isSelected
                    ? "border-brand bg-surface"
                    : isSub
                      ? "ml-4 border-line bg-white"
                      : "border-line bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold ${
                        isSelected
                          ? "border-brand bg-brand text-white"
                          : "border-plum-muted/40 bg-white text-transparent"
                      }`}
                    >
                      ✓
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isSub ? <span className="text-brand">↳</span> : null}
                        <span className="font-semibold text-plum">{row.name}</span>
                        {isSelected ? (
                          <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Selected
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate font-mono text-[12px] text-plum-muted">{row.slug}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      row.productCount > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-section text-plum-muted"
                    }`}
                  >
                    {row.productCount} {row.productCount === 1 ? "product" : "products"}
                  </span>
                </div>

                {isSub && row.parentName ? (
                  <p className="mt-1.5 text-[12px] font-semibold text-plum-muted">
                    Sub-category of <span className="text-plum">{row.parentName}</span>
                  </p>
                ) : !isSub && row.subCategoryCount > 0 ? (
                  <p className="mt-1.5 text-[12px] font-bold text-brand">
                    {row.subCategoryCount} sub-categor
                    {row.subCategoryCount === 1 ? "y" : "ies"}
                  </p>
                ) : null}

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/60 pt-2.5">
                  {!isSub ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectCategory(row.id, "addSubCategory");
                      }}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-plum hover:border-brand hover:text-brand"
                    >
                      + Sub-Category
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectCategory(row.id, "addProduct");
                    }}
                    className="rounded-full border border-brand bg-section px-3 py-1.5 text-[12px] font-semibold text-brand hover:bg-brand hover:text-white"
                  >
                    + Add Product
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingId(row.id);
                      setSelectedId(null);
                      setCreating(false);
                      setError(null);
                    }}
                    className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-plum hover:border-brand hover:text-brand"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(row);
                    }}
                    disabled={busy}
                    className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-red-600 hover:border-red-400 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-[20px] border border-line bg-white shadow-soft md:block">
        <table className="w-full min-w-[820px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-line bg-section/60 text-[12px] uppercase tracking-wide text-plum-muted">
              <th className="w-12 px-4 py-3 font-bold">Select</th>
              <th className="px-4 py-3 font-bold">Name</th>
              <th className="px-4 py-3 font-bold">Slug</th>
              <th className="px-4 py-3 font-bold">Products</th>
              <th className="px-4 py-3 font-bold">Sort</th>
              <th className="px-4 py-3 font-bold">Icon</th>
              <th className="px-4 py-3 font-bold">Description</th>
              <th className="px-4 py-3 text-right font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orderedCategories.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-plum-muted">
                  No categories found in the database.
                </td>
              </tr>
            ) : (
              orderedCategories.map((row) => {
                const isSelected = selectedId === row.id;
                const isEditing = editingId === row.id;
                const isSub = Boolean(row.parentId);

                return (
                  <Fragment key={row.id}>
                    {isEditing ? (
                      <tr>
                        <td colSpan={8} className="p-4">
                          <CategoryForm
                            initial={toForm(row)}
                            parentOptions={topLevelCategories.filter((c) => c.id !== row.id)}
                            busy={busy}
                            error={error}
                            submitLabel="Save changes"
                            onSubmit={(form) =>
                              void send(`/api/admin/categories/${row.id}`, "PATCH", form)
                            }
                            onCancel={() => {
                              setEditingId(null);
                              setError(null);
                            }}
                          />
                        </td>
                      </tr>
                    ) : (
                      <tr
                        onClick={() => selectCategory(row.id, "view")}
                        aria-selected={isSelected}
                        className={`cursor-pointer border-b border-line/60 transition-colors last:border-b-0 ${
                          isSelected
                            ? "bg-surface hover:bg-section"
                            : isSub
                              ? "bg-surface/60 hover:bg-section"
                              : "hover:bg-section"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            aria-label={`Select ${row.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              selectCategory(row.id, "view");
                            }}
                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-colors ${
                              isSelected
                                ? "border-brand bg-brand text-white"
                                : "border-plum-muted/40 bg-white text-transparent hover:border-brand"
                            }`}
                          >
                            ✓
                          </button>
                        </td>
                        <td className={`px-4 py-3 font-semibold text-plum ${isSub ? "pl-8" : ""}`}>
                          <div className="flex flex-wrap items-center gap-2">
                            {isSub ? <span className="text-brand">↳</span> : null}
                            <span>{row.name}</span>
                            {isSub && row.parentName ? (
                              <span className="rounded-full bg-section px-2 py-0.5 text-[10.5px] font-bold text-plum-muted">
                                in {row.parentName}
                              </span>
                            ) : null}
                            {!isSub && row.subCategoryCount > 0 ? (
                              <span className="rounded-full bg-section px-2 py-0.5 text-[10.5px] font-bold text-brand">
                                {row.subCategoryCount} sub
                              </span>
                            ) : null}
                            {isSelected ? (
                              <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                Selected
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[12.5px] text-plum-muted">
                          {row.slug}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${
                              row.productCount > 0
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-section text-plum-muted"
                            }`}
                          >
                            {row.productCount} {row.productCount === 1 ? "product" : "products"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-plum-muted">{row.sortOrder}</td>
                        <td className="px-4 py-3 text-plum-muted">{row.icon ?? "—"}</td>
                        <td className="max-w-[200px] truncate px-4 py-3 text-plum-muted">
                          {row.description ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {!isSub ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  selectCategory(row.id, "addSubCategory");
                                }}
                                className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                              >
                                + Sub-Category
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectCategory(row.id, "addProduct");
                              }}
                              className="rounded-full border border-brand bg-section px-3.5 py-1.5 text-[12px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                            >
                              + Add Product
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(row.id);
                                setSelectedId(null);
                                setCreating(false);
                                setError(null);
                              }}
                              className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(row);
                              }}
                              disabled={busy}
                              className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-red-600 transition-colors hover:border-red-400 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
