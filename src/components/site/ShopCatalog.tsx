"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { ProductCategory, ProductSummary } from "@/lib/product-types";
import { ProductCard } from "./ProductCard";
import styles from "./Shop.module.css";

type Sort = "featured" | "price-asc" | "price-desc";
const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

type Props = { products: ProductSummary[]; categories: ProductCategory[] };

/** Reads ?category= so links like /shop?category=prints open filtered. Render inside <Suspense>. */
export function ShopCatalogFromUrl(props: Props) {
  return <ShopCatalog {...props} initialCategory={useSearchParams().get("category")} />;
}

// The product grid with category filters and sorting. Filtering happens in
// the browser; the category is kept in the URL so it can be shared.
// `category` is a category's slug, or null for everything.
export function ShopCatalog({ products, categories, initialCategory = null }: Props & { initialCategory?: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [chosen, setChosen] = useState(initialCategory);
  const [sort, setSort] = useState<Sort>("featured");

  const inCategory = (slug: string) => products.filter((p) => p.category?.slug === slug);
  const tabs = [
    { value: null, label: "All", count: products.length },
    ...categories
      .map((c) => ({ value: c.slug, label: c.name, count: inCategory(c.slug).length }))
      .filter((tab) => tab.count > 0),
  ];
  // Links to a category that's gone or empty show everything.
  const category = tabs.some((tab) => tab.value === chosen) ? chosen : null;

  const choose = (value: string | null) => {
    setChosen(value);
    router.replace(value === null ? pathname : `${pathname}?category=${encodeURIComponent(value)}`, { scroll: false });
  };

  const shown = category === null ? [...products] : inCategory(category);
  if (sort !== "featured") {
    // Unpriced products go last either way.
    const price = (p: ProductSummary) => p.priceCents ?? (sort === "price-asc" ? Infinity : -Infinity);
    shown.sort((a, b) => (sort === "price-asc" ? price(a) - price(b) : price(b) - price(a)));
  }

  if (products.length === 0) {
    return <p className={styles.emptyShop}>The shelves are bare right now. Check back soon.</p>;
  }

  return (
    <div className={styles.catalog}>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="Filter by category">
          {tabs.map((tab) => (
            <button
              key={tab.value ?? "all"}
              type="button"
              className={styles.filter}
              aria-pressed={category === tab.value}
              onClick={() => choose(tab.value)}
            >
              {tab.label}
              <span className={styles.filterCount}>{tab.count}</span>
            </button>
          ))}
        </div>
        <label className={styles.sort}>
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className={styles.resultCount} aria-live="polite">
        {shown.length} {shown.length === 1 ? "product" : "products"}
      </p>

      <ul className={styles.grid}>
        {shown.map((product) => (
          <li key={product.slug}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </div>
  );
}
