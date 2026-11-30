"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
} from "./ProductForm";

/**
 * ProductsManager — client-side CRUD for /admin/products.
 * Talks only to the /api/admin/products routes, which verify the ADMIN
 * role server-side on every operation.
 */

export function ProductsManager({
  initialProducts,
  categories,
  initialCategoryId,
  autoOpenNew = false,
}: {
  initialProducts: ProductAdminRow[];
  categories: CategoryAdminRow[];
  initialCategoryId?: string;
  autoOpenNew?: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(autoOpenNew);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedFilterCategory = initialCategoryId
    ? categories.find((cat) => cat.id === initialCategoryId)
    : undefined;

  async function send(url: string, method: string, body?: ProductFormState) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(toProductPayload(body)) : undefined,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          payload.detail ??
            PRODUCT_ERROR_MESSAGES[payload.error as string] ??
            "Something went wrong. Try again.",
        );
        return;
      }
      setCreating(false);
      setEditingId(null);
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleDelete(row: ProductAdminRow) {
    if (!window.confirm(`Delete the product "${row.title}"? This cannot be undone.`)) return;
    void send(`/api/admin/products/${row.id}`, "DELETE");
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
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
            {selectedFilterCategory
              ? `+ New product in "${selectedFilterCategory.name}"`
              : "+ New product"}
          </button>
        ) : (
          <ProductForm
            initial={createInitialProductForm(
              selectedFilterCategory
                ? selectedFilterCategory.parentId
                  ? [selectedFilterCategory.parentId, selectedFilterCategory.id]
                  : [selectedFilterCategory.id]
                : [],
            )}
            categories={categories}
            busy={busy}
            error={error}
            contextCategoryName={selectedFilterCategory?.name}
            submitLabel="Create product"
            onSubmit={(form) => void send("/api/admin/products", "POST", form)}
            onCancel={() => {
              setCreating(false);
              setError(null);
            }}
          />
        )}
      </div>

      <div className="overflow-x-auto rounded-[20px] border border-line bg-white shadow-soft">
        <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-line bg-section/60 text-[12px] uppercase tracking-wide text-plum-muted">
              <th className="px-4 py-3 font-bold">Title</th>
              <th className="px-4 py-3 font-bold">Slug</th>
              <th className="px-4 py-3 font-bold">Price</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Categories</th>
              <th className="px-4 py-3 text-right font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {initialProducts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-plum-muted">
                  No products found.
                </td>
              </tr>
            ) : (
              initialProducts.map((row) =>
                editingId === row.id ? (
                  <tr key={row.id}>
                    <td colSpan={6} className="p-4">
                      <ProductForm
                        initial={toProductForm(row)}
                        categories={categories}
                        busy={busy}
                        error={error}
                        submitLabel="Save changes"
                        onSubmit={(form) => void send(`/api/admin/products/${row.id}`, "PATCH", form)}
                        onCancel={() => {
                          setEditingId(null);
                          setError(null);
                        }}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={row.id} className="border-b border-line/60 last:border-b-0">
                    <td className="px-4 py-3 font-semibold text-plum">{row.title}</td>
                    <td className="px-4 py-3 font-mono text-[12.5px] text-plum-muted">{row.slug}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-plum">
                      ₹{row.priceInr.toLocaleString("en-IN")}
                      {row.compareAtInr !== null ? (
                        <span className="ml-1.5 text-[12px] text-plum-muted line-through">
                          ₹{row.compareAtInr.toLocaleString("en-IN")}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                          PRODUCT_STATUS_STYLES[row.status] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="max-w-[240px] px-4 py-3">
                      {row.categories.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {row.categories.map((category) => (
                            <span
                              key={category.id}
                              className={`inline-block rounded-full bg-section px-2.5 py-0.5 text-[11.5px] font-semibold ${
                                category.parentId ? "text-brand" : "text-plum"
                              }`}
                            >
                              {category.parentId ? `↳ ${category.name}` : category.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="inline-block rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                          ⚠️ No category
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(row.id);
                            setCreating(false);
                            setError(null);
                          }}
                          className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          disabled={busy}
                          className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-semibold text-red-600 transition-colors hover:border-red-400 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ),
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
