import type { AdminVariant, ProductOption } from "@/lib/product-types";

// The product form keeps prices and stock as typed text until it's saved.

export type DraftVariant = {
  id?: string;
  values: string[];
  price: string;
  compareAt: string;
  sku: string;
  stock: string;
};

export const blankVariant: DraftVariant = { values: [], price: "", compareAt: "", sku: "", stock: "" };

const key = (values: string[]) => JSON.stringify(values);

/**
 * The variants for a set of options: one for every combination. Keeps what's
 * already been filled in. A new combination starts with the price of the one
 * it grew out of (e.g. adding Color to S, M, L), or of the first variant.
 */
export function buildVariants(options: ProductOption[], previous: DraftVariant[]): DraftVariant[] {
  const usable = options.filter((option) => option.values.length > 0);
  const combinations = usable.reduce<string[][]>(
    (sets, option) => sets.flatMap((set) => option.values.map((value) => [...set, value])),
    [[]],
  );
  const existing = new Map(previous.map((v) => [key(v.values), v]));
  return combinations.map((values) => {
    const same = existing.get(key(values));
    if (same) return same;
    const parent =
      previous.find((v) => v.values.length > 0 && v.values.every((value) => values.includes(value))) ??
      previous.find((v) => values.length > 0 && values.every((value) => v.values.includes(value))) ??
      previous[0];
    return { ...blankVariant, values, price: parent?.price ?? "", compareAt: parent?.compareAt ?? "" };
  });
}

/** "$1,250.50" → 125050, "" → null, anything else → NaN (the server asks for a fix). */
export function parseMoney(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\$?\s*(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(trimmed)) return NaN;
  return Math.round(Number(trimmed.replace(/[$,\s]/g, "")) * 100);
}

export function parseStock(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^\d+$/.test(trimmed) ? Number(trimmed) : NaN;
}

const moneyText = (cents: number | null) =>
  cents === null ? "" : cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);

export const toDraftVariant = (v: AdminVariant): DraftVariant => ({
  id: v.id,
  values: v.values,
  price: moneyText(v.priceCents),
  compareAt: moneyText(v.compareAtCents),
  sku: v.sku ?? "",
  stock: v.stock === null ? "" : String(v.stock),
});

export const fromDraftVariant = (v: DraftVariant): AdminVariant => ({
  id: v.id,
  values: v.values,
  priceCents: parseMoney(v.price),
  compareAtCents: parseMoney(v.compareAt),
  sku: v.sku.trim() || null,
  stock: parseStock(v.stock),
});
