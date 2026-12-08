"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { categories, products, type ProductCategory } from "@/config/products";
import { ProductCard } from "./ProductCard";
import styles from "./Shop.module.css";

type Sort = "featured" | "price-asc" | "price-desc";
const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const isCategory = (value: string | null): value is ProductCategory =>
  categories.some((c) => c.value === value);

/** Reads ?category= so links like /shop?category=prints open filtered. Render inside <Suspense>. */
export function ShopCatalogFromUrl() {
  const value = useSearchParams().get("category");
  return <ShopCatalog initialCategory={isCategory(value) ? value : "all"} />;
}

// The product grid with category filters and sorting. Filtering happens in
// the browser; the category is kept in the URL so it can be shared.
export function ShopCatalog({ initialCategory = "all" }: { initialCategory?: ProductCategory | "all" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState<Sort>("featured");

  const choose = (value: ProductCategory | "all") => {
    setCategory(value);
    router.replace(value === "all" ? pathname : `${pathname}?category=${value}`, { scroll: false });
  };

  const shown = products.filter((p) => category === "all" || p.category === category);
  if (sort !== "featured") {
    // Unpriced products go last either way.
    const price = (p: (typeof products)[number]) => p.price ?? (sort === "price-asc" ? Infinity : -Infinity);
    shown.sort((a, b) => (sort === "price-asc" ? price(a) - price(b) : price(b) - price(a)));
  }

  const tabs = [{ value: "all" as const, label: "All" }, ...categories];

  return (
    <div className={styles.catalog}>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="Filter by category">
          {tabs.map((tab) => {
            const count =
              tab.value === "all" ? products.length : products.filter((p) => p.category === tab.value).length;
            return (
              <button
                key={tab.value}
                type="button"
                className={styles.filter}
                aria-pressed={category === tab.value}
                onClick={() => choose(tab.value)}
              >
                {tab.label}
                <span className={styles.filterCount}>{count}</span>
              </button>
            );
          })}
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
