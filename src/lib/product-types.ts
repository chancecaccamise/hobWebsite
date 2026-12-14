// Shared by the website and the admin dashboard, on the server and in the
// browser. Products themselves live in the database; see src/lib/products.ts.

import type { PhotoTone } from "@/components/site/Photo";
import { formatPrice } from "@/config/packages";

/** e.g. { name: "Size", values: ["S", "M"] } */
export type ProductOption = { name: string; values: string[] };

// What the website shows

export type ProductCategory = { slug: string; name: string };

export type ProductImage = { src: string; alt: string };

export type ProductVariant = {
  id: string;
  /** One value per option, in the same order as the product's options. */
  values: string[];
  /** Null shows "Price soon". */
  priceCents: number | null;
  /** The old price, when the variant is on sale. */
  compareAtCents: number | null;
  soldOut: boolean;
};

/** Just what a product card needs. */
export type ProductSummary = {
  /** Used in the URL: /shop/<slug>. */
  slug: string;
  name: string;
  category: ProductCategory | null;
  /** The lowest variant price. */
  priceCents: number | null;
  /** Whether variants cost different amounts, i.e. "From $40". */
  priceVaries: boolean;
  /** The old price of the lowest-priced variant, when it's on sale. */
  compareAtCents: number | null;
  badge: string | null;
  /** Every variant is out of stock. */
  soldOut: boolean;
  /** Placeholder color while there are no photos. */
  tone: PhotoTone;
  image: ProductImage | null;
};

export type Product = ProductSummary & {
  tagline: string;
  /** Paragraphs. */
  description: string[];
  details: string[];
  options: ProductOption[];
  variants: ProductVariant[];
  images: ProductImage[];
};

export type ShopSettings = {
  heading: string;
  headingAccent: string;
  intro: string;
  shippingReturns: string;
};

export function formatCents(cents: number | null) {
  return cents === null ? "Price soon" : formatPrice(cents / 100);
}

export function productPrice(product: Pick<ProductSummary, "priceCents" | "priceVaries">) {
  const price = formatCents(product.priceCents);
  return product.priceVaries ? `From ${price}` : price;
}

// What the admin dashboard edits

export const PRODUCT_STATUSES = ["active", "draft", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const statusLabels: Record<ProductStatus, string> = {
  active: "Active",
  draft: "Draft",
  archived: "Archived",
};

export type AdminCategory = { id: string; slug: string; name: string; productCount: number };

export type AdminImage = { path: string; alt: string };

export type AdminVariant = {
  /** Missing until the variant has been saved. */
  id?: string;
  values: string[];
  priceCents: number | null;
  compareAtCents: number | null;
  sku: string | null;
  /** Null when stock isn't tracked. */
  stock: number | null;
};

/** Everything the product form sends. */
export type ProductInput = {
  name: string;
  slug: string;
  status: ProductStatus;
  categoryId: string | null;
  tagline: string;
  description: string;
  details: string[];
  badge: string | null;
  options: ProductOption[];
  variants: AdminVariant[];
  images: AdminImage[];
};

export type AdminProduct = ProductInput & {
  id: string;
  categoryName: string | null;
  /** Sent back when saving, to notice if someone else saved in between. */
  updatedAt: string;
};

export const limits = {
  name: 200,
  slug: 120,
  tagline: 200,
  description: 10_000,
  details: 30,
  detail: 300,
  badge: 20,
  sku: 60,
  alt: 300,
  options: 3,
  optionName: 40,
  optionValue: 60,
  variants: 100,
  images: 20,
  maxCents: 99_999_999,
  /** Stripe's smallest charge is $0.50. */
  minCents: 50,
  maxStock: 1_000_000,
} as const;

export const IMAGE_BUCKET = "product-images";

/** Public URL of a product photo. */
export function imageUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
}

/** "Café Tote (Large)" → "cafe-tote-large" */
export function slugify(text: string, maxLength: number = limits.slug) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, maxLength)
    .replace(/^-+|-+$/g, "");
}
