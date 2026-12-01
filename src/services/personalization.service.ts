import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { catalog } from "@/config/catalog";
import {
  getDefaultCustomizationForSlug,
  normalizeCustomizationConfig,
  type ProductCustomizationConfig,
} from "@/config/personalization";

const SETTING_KEY = "product_customizations";
const BUILTIN_SLUGS = new Set(catalog.map((p) => p.slug));

let memoryOverrides: Record<string, ProductCustomizationConfig> = {};

function parseOverridesMap(raw: unknown): Record<string, ProductCustomizationConfig> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, ProductCustomizationConfig> = {};
  for (const [slug, cfg] of Object.entries(raw as Record<string, unknown>)) {
    if (!BUILTIN_SLUGS.has(slug)) continue;
    out[slug] = normalizeCustomizationConfig(cfg, getDefaultCustomizationForSlug(slug));
  }
  return out;
}

/** Reads admin-configured overrides for built-in catalogue products. Fails soft. */
export async function getBuiltinCustomizationOverrides(): Promise<
  Record<string, ProductCustomizationConfig>
> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });
    if (!row) return memoryOverrides;
    memoryOverrides = parseOverridesMap(row.value);
    return memoryOverrides;
  } catch {
    return memoryOverrides;
  }
}

/** Returns the effective config for every built-in catalogue slug. */
export async function getAllBuiltinCustomizations(): Promise<
  Record<string, ProductCustomizationConfig>
> {
  const overrides = await getBuiltinCustomizationOverrides();
  const resolved: Record<string, ProductCustomizationConfig> = {};
  for (const p of catalog) {
    resolved[p.slug] = overrides[p.slug] ?? getDefaultCustomizationForSlug(p.slug);
  }
  return resolved;
}

export async function getCustomizationForBuiltinSlug(
  slug: string,
): Promise<ProductCustomizationConfig> {
  const overrides = await getBuiltinCustomizationOverrides();
  return overrides[slug] ?? getDefaultCustomizationForSlug(slug);
}

/** Saves an admin customization rule for a built-in catalogue product slug. */
export async function setBuiltinCustomization(
  slug: string,
  rawConfig: unknown,
): Promise<
  | { ok: true; data: Record<string, ProductCustomizationConfig> }
  | { ok: false; status: number; error: string; detail: string }
> {
  if (!BUILTIN_SLUGS.has(slug)) {
    return {
      ok: false,
      status: 404,
      error: "not_found",
      detail: "Built-in product slug not found.",
    };
  }

  const normalized = normalizeCustomizationConfig(
    rawConfig,
    getDefaultCustomizationForSlug(slug),
  );
  const current = await getBuiltinCustomizationOverrides();
  const next = { ...current, [slug]: normalized };
  memoryOverrides = next;

  try {
    const val = next as unknown as Prisma.InputJsonValue;
    await prisma.setting.upsert({
      where: { key: SETTING_KEY },
      update: { value: val },
      create: { key: SETTING_KEY, value: val },
    });
  } catch {
    return {
      ok: false,
      status: 500,
      error: "database_error",
      detail: "Could not save customization rule right now.",
    };
  }

  revalidatePath(`/product/${slug}`);
  revalidatePath("/admin/products");
  return { ok: true, data: await getAllBuiltinCustomizations() };
}
