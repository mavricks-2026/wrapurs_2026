import type { Metadata } from "next";
import { getAllCategoryRows } from "@/services/category.service";
import { CategoriesManager } from "./CategoriesManager";

export const metadata: Metadata = { title: "Admin · Categories" };

/** Admin categories screen — server-rendered list + client CRUD manager. */
export default async function AdminCategoriesPage() {
  const categories = await getAllCategoryRows();
  const mainCount = categories.filter((c) => !c.parentId).length;
  const subCount = categories.length - mainCount;

  return (
    <div>
      <h1 className="font-display text-[32px] text-plum">Categories</h1>
      <p className="mt-1 text-[15px] text-plum-muted">
        {mainCount} main {mainCount === 1 ? "category" : "categories"} and {subCount}{" "}
        {subCount === 1 ? "sub-category" : "sub-categories"} in the database. Click any category
        to select it, create sub-categories, or add products directly into it.
      </p>

      <div className="mt-8">
        <CategoriesManager initialCategories={categories} />
      </div>
    </div>
  );
}
