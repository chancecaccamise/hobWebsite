import {
  limits,
  PRODUCT_STATUSES,
  type AdminVariant,
  type ProductInput,
  type ProductOption,
  type ProductStatus,
} from "@/lib/product-types";

// Checks what the product form sends. The form is typed, but a Server Action
// can be called with anything, so nothing here trusts the shape it gets.

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const IMAGE_PATH = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

const record = (value: unknown) => (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
const list = (value: unknown) => (Array.isArray(value) ? value : []) as unknown[];
const text = (value: unknown) => (typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "");

/** Returns the cleaned-up product, or the problems to show the admin. */
export function parseProductInput(raw: unknown): { input: ProductInput } | { errors: string[] } {
  const data = record(raw);
  const errors: string[] = [];
  const tooLong = (value: string, max: number, label: string) => {
    if (value.length > max) errors.push(`${label} is too long (${max.toLocaleString("en-US")} characters at most).`);
  };

  const name = text(data.name);
  if (!name) errors.push("Give the product a name.");
  tooLong(name, limits.name, "The name");

  const slug = text(data.slug);
  if (!SLUG.test(slug)) {
    errors.push("The web address can only use lowercase letters, numbers and single dashes, like “heart-tote”.");
  }
  tooLong(slug, limits.slug, "The web address");

  const status = data.status as ProductStatus;
  if (!PRODUCT_STATUSES.includes(status)) errors.push("Pick a status.");

  const categoryId = data.categoryId ? String(data.categoryId) : null;
  if (categoryId && !isUuid(categoryId)) errors.push("Pick a category from the list.");

  const tagline = text(data.tagline);
  tooLong(tagline, limits.tagline, "The tagline");
  const description = text(data.description);
  tooLong(description, limits.description, "The description");
  const badge = text(data.badge) || null;
  if (badge) tooLong(badge, limits.badge, "The badge");

  const details = list(data.details).map(text).filter(Boolean);
  if (details.length > limits.details) errors.push(`Use ${limits.details} details at most.`);
  if (details.some((d) => d.length > limits.detail)) errors.push("One of the details is too long.");

  const options: ProductOption[] = list(data.options).map((o) => ({
    name: text(record(o).name),
    values: list(record(o).values).map(text).filter(Boolean),
  }));
  if (options.length > limits.options) errors.push(`Use ${limits.options} options at most.`);
  for (const option of options) {
    if (!option.name) errors.push("Give each option a name, like Size.");
    tooLong(option.name, limits.optionName, "An option name");
    if (option.values.length === 0) errors.push(`Add at least one choice for ${option.name || "each option"}.`);
    if (option.values.some((v) => v.length > limits.optionValue)) errors.push(`A choice for ${option.name} is too long.`);
    if (new Set(option.values).size !== option.values.length) errors.push(`${option.name} has the same choice twice.`);
  }
  if (new Set(options.map((o) => o.name.toLowerCase())).size !== options.length) {
    errors.push("Two options have the same name.");
  }

  const variants = list(data.variants).map((v) => parseVariant(record(v), errors));
  const expected = options.reduce((count, option) => count * option.values.length, 1);
  if (expected > limits.variants) {
    errors.push(`That's ${expected} combinations of options. Use ${limits.variants} at most.`);
  } else if (errors.length === 0) {
    // Every combination of options exactly once.
    const valid = variants.every(
      (v) => v.values.length === options.length && v.values.every((value, i) => options[i].values.includes(value)),
    );
    const unique = new Set(variants.map((v) => JSON.stringify(v.values))).size;
    if (!valid || unique !== variants.length || variants.length !== expected) {
      errors.push("The options and prices don't match up. Reload the page and try again.");
    }
  }

  const images = list(data.images).map((image) => ({
    path: text(record(image).path),
    alt: text(record(image).alt),
  }));
  if (images.length > limits.images) errors.push(`Use ${limits.images} photos at most.`);
  if (images.some((image) => !IMAGE_PATH.test(image.path))) errors.push("A photo didn't upload properly. Remove it and try again.");
  if (images.some((image) => image.alt.length > limits.alt)) errors.push("A photo description is too long.");

  if (errors.length > 0) return { errors: [...new Set(errors)] };
  return {
    input: { name, slug, status, categoryId, tagline, description, details, badge, options, variants, images },
  };
}

function parseVariant(data: Record<string, unknown>, errors: string[]): AdminVariant {
  const values = list(data.values).map(text);
  const label = values.length > 0 ? ` for ${values.join(" / ")}` : "";

  const cents = (value: unknown, what: string) => {
    if (value === null || value === undefined) return null;
    if (!Number.isInteger(value) || (value as number) < limits.minCents || (value as number) > limits.maxCents) {
      errors.push(`Enter ${what}${label} as an amount of at least $0.50, like 35 or 35.50.`);
      return null;
    }
    return value as number;
  };
  const priceCents = cents(data.priceCents, "the price");
  const compareAtCents = cents(data.compareAtCents, "the original price");
  if (compareAtCents !== null && (priceCents === null || compareAtCents <= priceCents)) {
    errors.push(`The original price${label} has to be higher than the price. Leave it empty if it isn't on sale.`);
  }

  let stock: number | null = null;
  if (data.stock !== null && data.stock !== undefined) {
    if (Number.isInteger(data.stock) && (data.stock as number) >= 0 && (data.stock as number) <= limits.maxStock) {
      stock = data.stock as number;
    } else {
      errors.push(`Enter the stock${label} as a whole number, or leave it empty.`);
    }
  }

  const sku = text(data.sku) || null;
  if (sku && sku.length > limits.sku) errors.push(`The SKU${label} is too long.`);

  return { ...(isUuid(data.id) && { id: data.id }), values, priceCents, compareAtCents, sku, stock };
}
