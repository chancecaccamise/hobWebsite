import Link from "next/link";
import { Suspense } from "react";
import { PRODUCT_STATUSES, statusLabels, type ProductStatus } from "@/lib/product-types";
import { listProducts } from "@/lib/products";
import { PlusIcon } from "../_components/icons";
import { ProductTable } from "./ProductTable";
import { SetupNotice } from "./SetupNotice";
import styles from "../admin.module.css";
import shop from "./products.module.css";

type Props = Pick<PageProps<"/admin/products">, "searchParams">;

export default function ProductsPage({ searchParams }: Props) {
  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Products</h1>
          <p className={styles.subtitle}>Everything in the shop. Changes show on the website as soon as you save.</p>
        </div>
        <Link href="/admin/products/new" className={styles.primaryButton}>
          <PlusIcon />
          Add product
        </Link>
      </header>
      <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
        <Products searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Products({ searchParams }: Props) {
  const [params, products] = await Promise.all([searchParams, listProducts()]);
  if (!products) return <SetupNotice />;

  const status = PRODUCT_STATUSES.find((s) => s === params.status) ?? null;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const needle = query.toLowerCase();

  const found = products.filter(
    (p) =>
      !needle ||
      p.name.toLowerCase().includes(needle) ||
      p.variants.some((v) => v.sku?.toLowerCase().includes(needle)),
  );
  const shown = status ? found.filter((p) => p.status === status) : found;

  const filters: { value: ProductStatus | null; label: string }[] = [
    { value: null, label: "All" },
    ...PRODUCT_STATUSES.map((value) => ({ value, label: statusLabels[value] })),
  ];
  const href = (value: ProductStatus | null) => {
    const search = new URLSearchParams({ ...(value && { status: value }), ...(query && { q: query }) });
    return search.size > 0 ? `/admin/products?${search}` : "/admin/products";
  };

  return (
    <>
      <div className={shop.listToolbar}>
        <nav className={shop.statusFilters} aria-label="Filter by status">
          {filters.map((f) => (
            <Link
              key={f.label}
              href={href(f.value)}
              className={styles.filterChip}
              aria-current={f.value === status ? "page" : undefined}
            >
              {f.label}
              <span className={styles.filterCount}>
                {f.value ? found.filter((p) => p.status === f.value).length : found.length}
              </span>
            </Link>
          ))}
        </nav>
        <form action="/admin/products" className={shop.search} role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <input key={query} type="search" name="q" defaultValue={query} placeholder="Search name or SKU" aria-label="Search products" />
          <button type="submit" className={styles.outlineButton}>
            Search
          </button>
        </form>
      </div>

      {shown.length === 0 ? (
        <div className={styles.card}>
          <p className={styles.empty}>
            {products.length === 0 ? "No products yet. Add your first one." : "No products match."}
          </p>
        </div>
      ) : (
        <>
          <ProductTable products={shown} canReorder={!status && !query} />
          <p className={shop.hint}>
            {!status && !query
              ? "The shop shows products in this order. Drag a row by its handle to move it."
              : "To change the shop's order, go to All and clear the search."}
          </p>
        </>
      )}
    </>
  );
}
