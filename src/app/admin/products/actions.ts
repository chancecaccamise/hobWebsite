"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isUuid, parseProductInput } from "@/lib/product-input";
import { PRODUCT_STATUSES, type ProductInput, type ProductStatus, type ShopSettings } from "@/lib/product-types";
import {
  addCategory,
  createImageUpload,
  deleteCategory,
  deleteProduct,
  duplicateProduct,
  renameCategory,
  reorderCategories,
  reorderProducts,
  saveProduct,
  saveShopSettings,
  setProductStatus,
  SHOP_TAG,
  ShopError,
} from "@/lib/products";

// Each lib function checks admin access itself before writing.

const TRY_AGAIN = "Something went wrong. Nothing was saved. Please try again.";

/** Shows the change on the website straight away, and in the dashboard. */
function shopChanged() {
  updateTag(SHOP_TAG);
  refresh();
}

export type SaveResult = { ok: true; id: string } | { ok: false; errors: string[] };

export async function save(
  id: string | null,
  product: ProductInput,
  expectedUpdatedAt: string | null,
): Promise<SaveResult> {
  if (id !== null && !isUuid(id)) return { ok: false, errors: [TRY_AGAIN] };
  const parsed = parseProductInput(product);
  if ("errors" in parsed) return { ok: false, errors: parsed.errors };

  let savedId: string;
  try {
    savedId = await saveProduct(id, parsed.input, expectedUpdatedAt ? String(expectedUpdatedAt) : null);
  } catch (err) {
    if (err instanceof ShopError) return { ok: false, errors: [err.message] };
    if (isRedirect(err)) throw err;
    console.error("Failed to save product", id, err);
    return { ok: false, errors: [TRY_AGAIN] };
  }
  shopChanged();
  return { ok: true, id: savedId };
}

// requireAdmin() redirects by throwing; let Next.js handle those.
function isRedirect(err: unknown) {
  return typeof err === "object" && err !== null && "digest" in err && String(err.digest).startsWith("NEXT_REDIRECT");
}

export async function setStatus(id: string, status: ProductStatus) {
  if (!isUuid(id) || !PRODUCT_STATUSES.includes(status)) return;
  await setProductStatus(id, status);
  shopChanged();
}

export async function remove(id: string) {
  await deleteProduct(id);
  updateTag(SHOP_TAG);
  redirect("/admin/products");
}

export async function duplicate(id: string) {
  const copyId = await duplicateProduct(id);
  redirect(copyId ? `/admin/products/${copyId}` : "/admin/products");
}

export async function reorder(ids: string[]) {
  if (!Array.isArray(ids) || !ids.every(isUuid)) return;
  await reorderProducts(ids);
  shopChanged();
}

export async function startImageUpload(
  contentType: string,
): Promise<{ path: string; uploadUrl: string } | { error: string }> {
  try {
    return await createImageUpload(String(contentType));
  } catch (err) {
    if (err instanceof ShopError) return { error: err.message };
    if (isRedirect(err)) throw err;
    console.error("Failed to start photo upload", err);
    return { error: "The upload couldn't start. Please try again." };
  }
}

export type FormState = { status: "idle" | "error" | "success"; message: string };

const field = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "")
    .replace(/\r\n/g, "\n")
    .trim();

export async function createCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = field(formData, "name");
  if (!name || name.length > 60) return { status: "error", message: "Enter a name of up to 60 characters." };
  try {
    await addCategory(name);
  } catch (err) {
    if (err instanceof ShopError) return { status: "error", message: err.message };
    throw err;
  }
  shopChanged();
  return { status: "success", message: `Added ${name}.` };
}

export async function saveCategoryName(id: string, formData: FormData) {
  const name = field(formData, "name");
  if (!isUuid(id) || !name || name.length > 60) return;
  await renameCategory(id, name);
  shopChanged();
}

export async function removeCategory(id: string) {
  await deleteCategory(id);
  shopChanged();
}

export async function orderCategories(ids: string[]) {
  if (!Array.isArray(ids) || !ids.every(isUuid)) return;
  await reorderCategories(ids);
  shopChanged();
}

export async function saveShopPage(_prev: FormState, formData: FormData): Promise<FormState> {
  const settings: ShopSettings = {
    heading: field(formData, "heading"),
    headingAccent: field(formData, "headingAccent"),
    intro: field(formData, "intro"),
    shippingReturns: field(formData, "shippingReturns"),
  };
  if (!settings.heading) return { status: "error", message: "The page needs a heading." };
  if (
    settings.heading.length > 80 ||
    settings.headingAccent.length > 80 ||
    settings.intro.length > 600 ||
    settings.shippingReturns.length > 5000
  ) {
    return { status: "error", message: "One of these is too long. Shorten it and try again." };
  }
  await saveShopSettings(settings);
  shopChanged();
  return { status: "success", message: "Saved. The shop page is updated." };
}
