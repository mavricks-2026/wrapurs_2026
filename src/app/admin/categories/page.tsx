import type { Metadata } from "next";
import { getAllCategoryRows } from "@/services/category.service";
import { CategoriesManager } from "./CategoriesManager";

export const metadata: Metadata = { title: "Admin · Categories" };

/** Admin categories screen — server-rendered list + client CRUD manager. */
export default async function AdminCategoriesPage() {
  const categories = await getAllCategoryRows();

  return (
    <div>
      <h1 className="font-display text-[32px] text-plum">Categories</h1>
      <p className="mt-1 text-[15px] text-plum-muted">
        {categories.length} catalogue {categories.length === 1 ? "category" : "categories"} stored
        in the database. Click any category row to select it, view its products, or add new
        products directly into it.
      </p>

      <div className="mt-8">
        <CategoriesManager initialCategories={categories} />
      </div>
    </div>
  );
}
