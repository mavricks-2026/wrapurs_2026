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
 * Categories are selectable: clicking a category (or "+ Add Product") opens an
 * inline workspace showing that category's products and allowing the admin to
 * add or edit products directly inside the selected category.
 */

type FormState = {
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  description: "",
  icon: "",
  sortOrder: "0",
};

function toForm(row: CategoryAdminRow): FormState {
  return {
    name: row.name,
    slug: row.slug,
    description: row.description ?? "",
    icon: row.icon ?? "",
    sortOrder: String(row.sortOrder),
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

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "You are not authorized to manage categories.",
  duplicate_slug: "That slug is already in use by another category.",
  not_found: "That category no longer exists.",
  database_error: "The database could not complete the request. Try again.",
  invalid_body: "The request was not understood.",
};

function CategoryForm({
  initial,
  busy,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: FormState;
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
      className="flex flex-col gap-3 rounded-[16px] border border-line bg-section/60 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(form);
      }}
    >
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
        <label className="flex flex-col gap-1 text-[12.5px] font-bold text-plum-muted">
          Icon (Material Symbols name)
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
  products,
  loadingProducts,
  loadError,
  addingProduct,
  editingProduct,
  productBusy,
  productError,
  successMessage,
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
  products: ProductAdminRow[];
  loadingProducts: boolean;
  loadError: string | null;
  addingProduct: boolean;
  editingProduct: ProductAdminRow | null;
  productBusy: boolean;
  productError: string | null;
  successMessage: string | null;
  onStartAddProduct: () => void;
  onStartEditProduct: (product: ProductAdminRow) => void;
  onCancelProductForm: () => void;
  onSubmitCreateProduct: (form: ProductFormState) => void;
  onSubmitEditProduct: (id: string, form: ProductFormState) => void;
  onDeleteProduct: (product: ProductAdminRow) => void;
  onRetryLoad: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[16px] border border-brand/25 bg-section/50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
              Selected Category
            </span>
            <h3 className="font-display text-[22px] text-plum">{category.name}</h3>
            <span className="font-mono text-[12px] text-plum-muted">
              /collections/{category.slug}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-plum-muted">
            Add new products directly to <strong>{category.name}</strong> or manage existing items
            below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!addingProduct ? (
            <button
              type="button"
              onClick={onStartAddProduct}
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

      {addingProduct ? (
        <ProductForm
          key={`add-${category.id}`}
          initial={createInitialProductForm([category.id])}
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
                onClick={onStartAddProduct}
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
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-plum-muted">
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
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Selected category workspace state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [categoryProducts, setCategoryProducts] = useState<ProductAdminRow[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [addingProduct, setAddingProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductAdminRow | null>(null);
  const [productBusy, setProductBusy] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fetchCounterRef = useRef(0);

  const selectedCategory =
    initialCategories.find((category) => category.id === selectedId) ?? null;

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

  function selectCategory(categoryId: string, openAddForm = false) {
    setEditingId(null);
    setCreating(false);
    setError(null);
    setProductError(null);
    setSuccessMessage(null);
    setEditingProduct(null);

    if (selectedId === categoryId && !openAddForm) {
      setSelectedId(null);
      setAddingProduct(false);
      return;
    }

    setSelectedId(categoryId);
    setAddingProduct(openAddForm);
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
    if (!window.confirm(`Delete the category "${row.name}"? This cannot be undone.`)) return;
    void send(`/api/admin/categories/${row.id}`, "DELETE");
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

          {initialCategories.length > 0 ? (
            <label className="flex items-center gap-2 text-[13px] font-semibold text-plum-muted">
              <span>Select category:</span>
              <select
                value={selectedId ?? ""}
                onChange={(e) => {
                  const id = e.target.value;
                  if (!id) {
                    setSelectedId(null);
                    setAddingProduct(false);
                    setEditingProduct(null);
                  } else {
                    selectCategory(id, false);
                  }
                }}
                className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-semibold text-plum outline-none focus:border-brand"
              >
                <option value="">Choose a category…</option>
                {initialCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.productCount} {cat.productCount === 1 ? "product" : "products"})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        {selectedCategory ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAddingProduct(true);
                setEditingProduct(null);
                setProductError(null);
              }}
              className="rounded-full border border-brand bg-brand/10 px-4 py-1.5 text-[13px] font-bold text-brand transition-colors hover:bg-brand hover:text-white"
            >
              + Add Product to {selectedCategory.name}
            </button>
          </div>
        ) : (
          <span className="text-[12.5px] font-medium text-plum-muted">
            Click any category below to select it and add products
          </span>
        )}
      </div>

      {creating ? (
        <CategoryForm
          initial={EMPTY_FORM}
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

      <div className="overflow-x-auto rounded-[20px] border border-line bg-white shadow-soft">
        <table className="w-full min-w-[780px] border-collapse text-left text-[14px]">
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
            {initialCategories.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-plum-muted">
                  No categories found in the database.
                </td>
              </tr>
            ) : (
              initialCategories.map((row) => {
                const isSelected = selectedId === row.id;
                const isEditing = editingId === row.id;

                return (
                  <Fragment key={row.id}>
                    {isEditing ? (
                      <tr>
                        <td colSpan={8} className="p-4">
                          <CategoryForm
                            initial={toForm(row)}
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
                        onClick={() => selectCategory(row.id, false)}
                        aria-selected={isSelected}
                        className={`cursor-pointer border-b border-line/60 transition-colors last:border-b-0 ${
                          isSelected
                            ? "bg-brand/10 hover:bg-brand/15"
                            : "hover:bg-section/60"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            aria-label={`Select ${row.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              selectCategory(row.id, false);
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
                        <td className="px-4 py-3 font-semibold text-plum">
                          <div className="flex items-center gap-2">
                            <span>{row.name}</span>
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
                        <td className="max-w-[220px] truncate px-4 py-3 text-plum-muted">
                          {row.description ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectCategory(row.id, true);
                              }}
                              className="rounded-full border border-brand/40 bg-brand/10 px-3.5 py-1.5 text-[12.5px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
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
                              className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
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
                              className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-red-600 transition-colors hover:border-red-400 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}

                    {isSelected && !isEditing ? (
                      <tr>
                        <td colSpan={8} className="border-b border-line bg-white p-4">
                          <SelectedCategoryPanel
                            category={row}
                            allCategories={initialCategories}
                            products={categoryProducts}
                            loadingProducts={loadingProducts}
                            loadError={loadError}
                            addingProduct={addingProduct}
                            editingProduct={editingProduct}
                            productBusy={productBusy}
                            productError={productError}
                            successMessage={successMessage}
                            onStartAddProduct={() => {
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
                            onRetryLoad={() => void loadCategoryProducts(row.id)}
                            onClose={() => {
                              setSelectedId(null);
                              setAddingProduct(false);
                              setEditingProduct(null);
                              setProductError(null);
                              setSuccessMessage(null);
                            }}
                          />
                        </td>
                      </tr>
                    ) : null}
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
