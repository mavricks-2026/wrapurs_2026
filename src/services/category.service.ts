import { prisma } from "@/lib/prisma";

/**
 * category.service.ts — read-only access to the Category table.
 *
 * Every function fails soft: if the database is unreachable the storefront
 * falls back to empty results instead of crashing, and no error details
 * (or connection information) are ever thrown to the page or the visitor.
 */

export type CollectionTile = {
  slug: string;
  /** Display name, e.g. "Signature Booklet" */
  title: string;
  description: string;
  /** Material Symbols icon name */
  icon: string;
  /** Uploaded category photo URL */
  imageUrl?: string | null;
};

/** Shown when a category has no icon yet. */
const FALLBACK_ICON = "redeem";

/** Shown when a category has no description yet. */
const FALLBACK_DESCRIPTION =
  "Handcrafted, personalized keepsakes — product previews are coming soon.";

function toTile(row: {
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  imageUrl?: string | null;
}): CollectionTile {
  return {
    slug: row.slug,
    title: row.name,
    description: row.description || FALLBACK_DESCRIPTION,
    icon: row.icon || FALLBACK_ICON,
    imageUrl: row.imageUrl ?? null,
  };
}

/** Top-level categories in catalogue order (sortOrder ascending). Empty on DB failure. */
export async function getAllCategories(): Promise<CollectionTile[]> {
  try {
    const rows = await prisma.category.findMany({
      where: { parentId: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { slug: true, name: true, description: true, icon: true, imageUrl: true },
    });
    return rows.map(toTile);
  } catch {
    return [];
  }
}

export type CategoryAdminRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  sortOrder: number;
  parentId: string | null;
  parentName: string | null;
  productCount: number;
  subCategoryCount: number;
};

/** Full rows (with id, parent info, and counts) for the admin screens. Empty on DB failure. */
export async function getAllCategoryRows(): Promise<CategoryAdminRow[]> {
  try {
    const rows = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        icon: true,
        imageUrl: true,
        sortOrder: true,
        parentId: true,
        parent: { select: { name: true } },
        _count: { select: { products: true, children: true } },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      icon: row.icon,
      imageUrl: row.imageUrl,
      sortOrder: row.sortOrder,
      parentId: row.parentId,
      parentName: row.parent?.name ?? null,
      productCount: row._count.products,
      subCategoryCount: row._count.children,
    }));
  } catch {
    return [];
  }
}

export type CategoryDetails = CollectionTile & {
  id: string;
  parent: { slug: string; title: string } | null;
  children: CollectionTile[];
};

/**
 * One category by its unique slug.
 * Returns null ONLY when no such category exists (a genuine 404).
 * A database read failure is logged (slug only, no details) and rethrown so
 * the route reports a retryable server error instead of a misleading 404.
 */
export async function getCategoryBySlug(slug: string): Promise<CollectionTile | null> {
  try {
    const row = await prisma.category.findUnique({
      where: { slug },
      select: { slug: true, name: true, description: true, icon: true },
    });
    return row ? toTile(row) : null;
  } catch (error) {
    console.error(`[category.service] database read failed for slug "${slug}"`);
    throw error;
  }
}

/** Category by slug including parent breadcrumb info and child sub-categories. */
export async function getCategoryDetailsBySlug(slug: string): Promise<CategoryDetails | null> {
  try {
    const row = await prisma.category.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        icon: true,
        parent: { select: { slug: true, name: true } },
        children: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { slug: true, name: true, description: true, icon: true },
        },
      },
    });
    if (!row) return null;
    return {
      ...toTile(row),
      id: row.id,
      parent: row.parent ? { slug: row.parent.slug, title: row.parent.name } : null,
      children: row.children.map(toTile),
    };
  } catch (error) {
    console.error(`[category.service] database read failed for slug "${slug}"`);
    throw error;
  }
}

export type NavCategoryItem = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  children: { id: string; name: string; slug: string; icon: string | null }[];
};

/** Top-level categories with their sub-categories for header navigation. Fails soft. */
export async function getCategoryTreeForNav(): Promise<NavCategoryItem[]> {
  try {
    return await prisma.category.findMany({
      where: { parentId: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        icon: true,
        children: {
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true, slug: true, icon: true },
        },
      },
    });
  } catch {
    return [];
  }
}
