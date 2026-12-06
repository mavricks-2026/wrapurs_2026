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

  async function handleDuplicate(row: ProductAdminRow) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/products/${row.id}/duplicate`, {
        method: "POST",
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        setError(payload.detail ?? payload.error ?? "Could not duplicate product.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(row: ProductAdminRow) {
    const nextStatus = row.status === "ACTIVE" ? "DRAFT" : "ACTIVE";
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/products/${row.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        setError(payload.detail ?? payload.error ?? "Could not update status.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function renderEditForm(row: ProductAdminRow) {
    return (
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
    );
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

      {/* Mobile card list */}
      <div className="flex flex-col gap-3 md:hidden">
        {initialProducts.length === 0 ? (
          <div className="rounded-[20px] border border-line bg-white p-6 text-center text-[14px] text-plum-muted shadow-soft">
            No products found.
          </div>
        ) : (
          initialProducts.map((row) =>
            editingId === row.id ? (
              <div key={row.id}>{renderEditForm(row)}</div>
            ) : (
              <div
                key={row.id}
                className="flex flex-col gap-2.5 rounded-[18px] border border-line bg-white p-4 shadow-soft"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {row.images[0]?.url ? (
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px] border border-line bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            (row.images.find((i) => i.isPrimary) ?? row.images[0])?.url
                          }
                          alt={row.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-plum">{row.title}</p>
                      <p className="truncate font-mono text-[12px] text-plum-muted">{row.slug}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${
                      PRODUCT_STATUS_STYLES[row.status] ?? "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {row.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[15px] font-bold text-plum">
                    ₹{row.priceInr.toLocaleString("en-IN")}
                  </span>
                  {row.compareAtInr !== null ? (
                    <span className="text-[12px] text-plum-muted line-through">
                      ₹{row.compareAtInr.toLocaleString("en-IN")}
                    </span>
                  ) : null}
                </div>

                {row.categories.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {row.categories.map((category) => (
                      <span
                        key={category.id}
                        className={`inline-block rounded-full bg-section px-2.5 py-0.5 text-[11px] font-semibold ${
                          category.parentId ? "text-brand" : "text-plum"
                        }`}
                      >
                        {category.parentId ? `↳ ${category.name}` : category.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="inline-block w-fit rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                    ⚠️ No category
                  </span>
                )}

                <div className="flex flex-wrap justify-end gap-2 border-t border-line/60 pt-2">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(row)}
                    disabled={busy}
                    className="rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-plum-muted transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
                  >
                    {row.status === "ACTIVE" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(row)}
                    disabled={busy}
                    className="rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
                  >
                    Duplicate
                  </button>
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
              </div>
            ),
          )
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-[20px] border border-line bg-white shadow-soft md:block">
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
                      {renderEditForm(row)}
                    </td>
                  </tr>
                ) : (
                  <tr key={row.id} className="border-b border-line/60 last:border-b-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {row.images[0]?.url ? (
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[8px] border border-line bg-surface">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                (row.images.find((i) => i.isPrimary) ?? row.images[0])?.url
                              }
                              alt={row.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : null}
                        <span className="font-semibold text-plum">{row.title}</span>
                      </div>
                    </td>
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
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(row)}
                        disabled={busy}
                        title="Click to toggle ACTIVE / DRAFT"
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide transition-opacity hover:opacity-80 ${
                          PRODUCT_STATUS_STYLES[row.status] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {row.status}
                      </button>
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
                          onClick={() => handleDuplicate(row)}
                          disabled={busy}
                          className="rounded-full border border-line px-3 py-1.5 text-[12px] font-semibold text-plum transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
                        >
                          Duplicate
                        </button>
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
