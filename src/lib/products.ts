import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { PhotoTone } from "@/components/site/Photo";
import { requireAdmin } from "@/lib/auth";
import {
  IMAGE_BUCKET,
  imageUrl,
  limits,
  slugify,
  type AdminCategory,
  type AdminProduct,
  type AdminVariant,
  type Product,
  type ProductCategory,
  type ProductInput,
  type ProductOption,
  type ProductStatus,
  type ProductSummary,
  type ShopSettings,
} from "@/lib/product-types";
import { toError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

type VariantRow = {
  id: string;
  option_values: string[];
  price_cents: number | null;
  compare_at_cents: number | null;
  sku: string | null;
  stock: number | null;
  position: number;
};

type Row = {
  id: string;
  slug: string;
  name: string;
  status: ProductStatus;
  category_id: string | null;
  tagline: string;
  description: string;
  details: string[];
  badge: string | null;
  options: ProductOption[];
  updated_at: string;
  product_categories: { slug: string; name: string } | null;
  product_variants: VariantRow[];
  product_images: { path: string; alt: string; position: number }[];
};

const COLUMNS =
  "id, slug, name, status, category_id, tagline, description, details, badge, options, updated_at, " +
  "product_categories(slug, name), " +
  "product_variants(id, option_values, price_cents, compare_at_cents, sku, stock, position), " +
  "product_images(path, alt, position)";

const UNIQUE_VIOLATION = "23505";
const INVALID_UUID = "22P02";
/** The shop migration hasn't been run yet. */
const MISSING_TABLE = ["PGRST205", "42P01"];
const CHANGED_BY_SOMEONE_ELSE = "SHP01";
const PRODUCT_NOT_FOUND = "SHP02";

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

/** Cache tag for everything the shop shows. Admin changes expire it. */
export const SHOP_TAG = "shop";

// Website

const TONES: PhotoTone[] = ["mustard", "oxblood", "navy", "teak", "pink", "tiki"];

function toProduct(row: Row): Product {
  const variants = [...row.product_variants].sort(byPosition).map((v) => ({
    id: v.id,
    values: v.option_values,
    priceCents: v.price_cents,
    compareAtCents: v.compare_at_cents,
    soldOut: v.stock === 0,
  }));
  const images = [...row.product_images]
    .sort(byPosition)
    .map((image) => ({ src: imageUrl(image.path), alt: image.alt || row.name }));
  const priced = variants
    .filter((v) => v.priceCents !== null)
    .sort((a, b) => a.priceCents! - b.priceCents!);

  return {
    slug: row.slug,
    name: row.name,
    category: row.product_categories,
    priceCents: priced[0]?.priceCents ?? null,
    priceVaries: priced.length > 0 && priced[0].priceCents !== priced[priced.length - 1].priceCents,
    compareAtCents: priced[0]?.compareAtCents ?? null,
    badge: row.badge,
    soldOut: variants.every((v) => v.soldOut),
    tone: TONES[[...row.slug].reduce((sum, char) => sum + char.charCodeAt(0), 0) % TONES.length],
    image: images[0] ?? null,
    tagline: row.tagline,
    description: row.description.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    details: row.details,
    options: row.options,
    variants,
    images,
  };
}

export function toSummary(product: Product): ProductSummary {
  const { slug, name, category, priceCents, priceVaries, compareAtCents, badge, soldOut, tone, image } = product;
  return { slug, name, category, priceCents, priceVaries, compareAtCents, badge, soldOut, tone, image };
}

const defaultSettings: ShopSettings = {
  heading: "Take a little cheek",
  headingAccent: "home with you.",
  intro: "Calendars, prints and merch from the house. The shop is still getting dressed.",
  shippingReturns: "",
};

/**
 * Everything the public shop shows: active products in shop order, the
 * categories, and the page wording. Cached until an admin changes something.
 * Stock counts and SKUs never leave this file.
 */
export async function getShop(): Promise<{
  products: Product[];
  categories: ProductCategory[];
  settings: ShopSettings;
}> {
  "use cache";
  cacheTag(SHOP_TAG);
  cacheLife("hours");

  const supabase = createServiceClient();
  const [products, categories, settings] = await Promise.all([
    supabase.from("products").select(COLUMNS).eq("status", "active").order("position").order("created_at"),
    supabase.from("product_categories").select("slug, name").order("position").order("created_at"),
    supabase.from("shop_settings").select("heading, heading_accent, intro, shipping_returns").maybeSingle(),
  ]);

  if (products.error && MISSING_TABLE.includes(products.error.code)) {
    console.error("The shop tables don't exist yet. See README → Shop.");
    cacheLife("minutes");
    return { products: [], categories: [], settings: defaultSettings };
  }
  for (const { error } of [products, categories, settings]) if (error) throw toError(error);

  return {
    products: (products.data as unknown as Row[]).map(toProduct),
    categories: categories.data as ProductCategory[],
    settings: settings.data
      ? {
          heading: settings.data.heading,
          headingAccent: settings.data.heading_accent,
          intro: settings.data.intro,
          shippingReturns: settings.data.shipping_returns,
        }
      : defaultSettings,
  };
}

/**
 * Other products to suggest on a product page: the same category first, then
 * the rest, skipping anything sold out.
 */
export function relatedProducts(products: Product[], product: Product, count = 4) {
  const others = products.filter((p) => p.slug !== product.slug && !p.soldOut);
  const isSame = (p: Product) => p.category !== null && p.category.slug === product.category?.slug;
  return [...others.filter(isSame), ...others.filter((p) => !isSame(p))].slice(0, count);
}

// Admin. Uses the admin's own session, so row-level security applies.

function toAdminProduct(row: Row): AdminProduct {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    status: row.status,
    categoryId: row.category_id,
    categoryName: row.product_categories?.name ?? null,
    tagline: row.tagline,
    description: row.description,
    details: row.details,
    badge: row.badge,
    options: row.options,
    variants: [...row.product_variants].sort(byPosition).map((v) => ({
      id: v.id,
      values: v.option_values,
      priceCents: v.price_cents,
      compareAtCents: v.compare_at_cents,
      sku: v.sku,
      stock: v.stock,
    })),
    images: [...row.product_images].sort(byPosition).map(({ path, alt }) => ({ path, alt })),
    updatedAt: row.updated_at,
  };
}

/** Every product in shop order, or null if the shop migration hasn't been run. */
export async function listProducts(): Promise<AdminProduct[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select(COLUMNS).order("position").order("created_at");
  if (error && MISSING_TABLE.includes(error.code)) return null;
  if (error) throw toError(error);
  return (data as unknown as Row[]).map(toAdminProduct);
}

async function loadRow(id: string): Promise<Row | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select(COLUMNS).eq("id", id).maybeSingle();
  // A malformed id is just "not found".
  if (error && (error.code === INVALID_UUID || MISSING_TABLE.includes(error.code))) return null;
  if (error) throw toError(error);
  return data as unknown as Row | null;
}

export async function getProduct(id: string) {
  const row = await loadRow(id);
  return row && toAdminProduct(row);
}

/** A product as the website would show it, even while it's a draft. */
export async function getProductPreview(id: string) {
  const row = await loadRow(id);
  return row && toProduct(row);
}

/** A problem to show the admin, as opposed to something breaking. */
export class ShopError extends Error {}

function toRow(input: ProductInput) {
  return {
    slug: input.slug,
    name: input.name,
    status: input.status,
    category_id: input.categoryId,
    tagline: input.tagline,
    description: input.description,
    details: input.details,
    badge: input.badge,
    options: input.options,
    variants: input.variants.map((v) => ({
      id: v.id ?? null,
      option_values: v.values,
      price_cents: v.priceCents,
      compare_at_cents: v.compareAtCents,
      sku: v.sku,
      stock: v.stock,
    })),
    images: input.images,
  };
}

/** Creates a product (id null) or saves changes to one. Returns its id. */
export async function saveProduct(id: string | null, input: ProductInput, expectedUpdatedAt: string | null) {
  await requireAdmin();
  const before = id ? await getProduct(id) : null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_product", {
    p_id: id,
    p_product: toRow(input),
    p_expected_updated_at: expectedUpdatedAt,
  });
  if (error?.code === UNIQUE_VIOLATION) {
    throw new ShopError(`Another product already uses the web address “${input.slug}”. Pick a different one.`);
  }
  if (error?.code === CHANGED_BY_SOMEONE_ELSE) {
    throw new ShopError(
      "Someone else saved this product while you were editing. Copy anything you need, then reload the page to get the latest version.",
    );
  }
  if (error?.code === PRODUCT_NOT_FOUND) throw new ShopError("This product has been deleted.");
  if (error) throw toError(error);

  if (before) await deleteUnusedImages(before.images.map((image) => image.path));
  return data as string;
}

export async function setProductStatus(id: string, status: ProductStatus) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw toError(error);
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const before = await getProduct(id);
  if (!before) return;
  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw toError(error);
  await deleteUnusedImages(before.images.map((image) => image.path));
}

/** Copies a product as a draft, sharing its photos. Returns the copy's id. */
export async function duplicateProduct(id: string) {
  await requireAdmin();
  const products = await listProducts();
  const original = products?.find((p) => p.id === id);
  if (!products || !original) return null;

  const taken = new Set(products.map((p) => p.slug));
  // Room for the longest "-copy-123".
  const base = slugify(original.slug, limits.slug - 9);
  let slug = `${base}-copy`;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-copy-${n}`;

  return saveProduct(
    null,
    {
      ...original,
      name: `${original.name.slice(0, limits.name - 7)} (copy)`,
      slug,
      status: "draft",
      // Stock and SKUs belong to the original.
      variants: original.variants.map((v): AdminVariant => ({ ...v, id: undefined, sku: null, stock: null })),
    },
    null,
  );
}

export async function reorderProducts(ids: string[]) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_products", { p_ids: ids });
  if (error) throw toError(error);
}

// Photos

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * A one-time link the admin's browser uploads a photo to. Uploading straight
 * to storage avoids the size limit on requests to our own server.
 */
export async function createImageUpload(contentType: string) {
  await requireAdmin();
  const extension = EXTENSIONS[contentType];
  if (!extension) throw new ShopError("Photos have to be JPG, PNG or WebP.");
  const path = `${crypto.randomUUID()}.${extension}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUploadUrl(path);
  if (error) throw error;
  return { path, uploadUrl: data.signedUrl };
}

// Deletes the given photos from storage unless a product still uses them
// (duplicated products share photos). Failing only leaves a stray file.
async function deleteUnusedImages(paths: string[]) {
  if (paths.length === 0) return;
  const supabase = await createClient();
  const { data, error } = await supabase.from("product_images").select("path").in("path", paths);
  if (error) return console.error("Failed to check for unused product photos", error);
  const used = new Set(data.map((row) => row.path));
  const unused = paths.filter((path) => !used.has(path));
  if (unused.length === 0) return;
  const { error: removeError } = await supabase.storage.from(IMAGE_BUCKET).remove(unused);
  if (removeError) console.error("Failed to delete unused product photos", unused, removeError);
}

// Categories

export async function listCategories(): Promise<AdminCategory[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_categories")
    .select("id, slug, name, products(count)")
    .order("position")
    .order("created_at");
  if (error && MISSING_TABLE.includes(error.code)) return null;
  if (error) throw toError(error);
  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    productCount: (row.products as unknown as { count: number }[])[0]?.count ?? 0,
  }));
}

export async function addCategory(name: string) {
  await requireAdmin();
  const slug = slugify(name, 80);
  if (!slug) throw new ShopError("Use at least one letter or number in the name.");
  const supabase = await createClient();
  const { data: last, error: loadError } = await supabase
    .from("product_categories")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (loadError) throw toError(loadError);
  const { error } = await supabase
    .from("product_categories")
    .insert({ name, slug, position: (last?.position ?? 0) + 1 });
  if (error?.code === UNIQUE_VIOLATION) throw new ShopError(`There's already a category like “${name}”.`);
  if (error) throw toError(error);
}

/** Renames a category. Its link stays the same, so shared links keep working. */
export async function renameCategory(id: string, name: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("product_categories").update({ name }).eq("id", id);
  if (error) throw toError(error);
}

/** Deletes a category. Its products stay, without a category. */
export async function deleteCategory(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("product_categories").delete().eq("id", id);
  if (error) throw toError(error);
}

export async function reorderCategories(ids: string[]) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_product_categories", { p_ids: ids });
  if (error) throw toError(error);
}

// Shop page wording

export async function getShopSettings(): Promise<ShopSettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shop_settings")
    .select("heading, heading_accent, intro, shipping_returns")
    .maybeSingle();
  if (error && MISSING_TABLE.includes(error.code)) return null;
  if (error) throw toError(error);
  return (
    data && {
      heading: data.heading,
      headingAccent: data.heading_accent,
      intro: data.intro,
      shippingReturns: data.shipping_returns,
    }
  );
}

export async function saveShopSettings(settings: ShopSettings) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("shop_settings")
    .update({
      heading: settings.heading,
      heading_accent: settings.headingAccent,
      intro: settings.intro,
      shipping_returns: settings.shippingReturns,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) throw toError(error);
}
