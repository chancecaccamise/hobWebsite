"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import {
  formatCents,
  imageUrl,
  PRODUCT_STATUSES,
  statusLabels,
  type AdminProduct,
  type ProductStatus,
} from "@/lib/product-types";
import { ConfirmButton } from "../_components/ConfirmButton";
import { CopyIcon, GripIcon, ImageIcon, PencilIcon, TrashIcon } from "../_components/icons";
import { moveItem } from "../_components/useReorder";
import { useSortableRows } from "../_components/useSortableRows";
import { duplicate, remove, reorder, setStatus } from "./actions";
import styles from "../admin.module.css";
import shop from "./products.module.css";

export function ProductTable({ products, canReorder }: { products: AdminProduct[]; canReorder: boolean }) {
  // Show moves and status changes straight away while they save.
  const [rows, setRows] = useOptimistic(products);

  // Read out by screen readers after a move.
  const [moved, setMoved] = useState("");

  const move = (from: number, to: number) => {
    const next = moveItem(rows, from, to);
    setMoved(`${rows[from].name} is now number ${to + 1} of ${rows.length}.`);
    startTransition(async () => {
      setRows(next);
      await reorder(next.map((p) => p.id));
    });
  };
  const changeStatus = (id: string, status: ProductStatus) => {
    startTransition(async () => {
      setRows((current) => current.map((p) => (p.id === id ? { ...p, status } : p)));
      await setStatus(id, status);
    });
  };
  const { rowProps, handleProps } = useSortableRows(rows.length, move);

  return (
    <div className={styles.card}>
      <p className={shop.srOnly} aria-live="polite">
        {moved}
      </p>
      <div className={styles.tableWrap}>
        <table className={`${styles.table} ${shop.table}`}>
          <thead>
            <tr>
              {canReorder && (
                <th scope="col" className={shop.gripCol}>
                  <span className={shop.srOnly}>Order</span>
                </th>
              )}
              <th scope="col">Product</th>
              <th scope="col">Status</th>
              <th scope="col">Stock</th>
              <th scope="col">Category</th>
              <th scope="col">Price</th>
              <th scope="col" className={styles.actionsCol}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((product, i) => (
              <tr key={product.id} {...(canReorder && rowProps(i))}>
                {canReorder && (
                  <td className={shop.gripCol}>
                    <button
                      {...handleProps(i)}
                      className={shop.grip}
                      title="Drag to reorder"
                      aria-label={`Reorder ${product.name}. Drag, or press the up and down arrow keys.`}
                    >
                      <GripIcon />
                    </button>
                  </td>
                )}
                <td>
                  <Link href={`/admin/products/${product.id}`} className={`${styles.rowLink} ${shop.productCell}`} draggable={false}>
                    <span className={shop.thumb}>
                      {product.images[0] ? (
                        <Image src={imageUrl(product.images[0].path)} alt="" fill sizes="48px" draggable={false} />
                      ) : (
                        <ImageIcon />
                      )}
                    </span>
                    <span>
                      <span className={styles.primaryText}>{product.name}</span>
                      {product.images.length === 0 && <span className={styles.secondaryText}>No photos yet</span>}
                    </span>
                  </Link>
                </td>
                <td>
                  <select
                    className={shop.statusSelect}
                    data-status={product.status}
                    value={product.status}
                    aria-label={`Status of ${product.name}`}
                    onChange={(e) => changeStatus(product.id, e.target.value as ProductStatus)}
                  >
                    {PRODUCT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className={styles.nowrap}>
                  <Stock product={product} />
                </td>
                <td className={styles.nowrap}>{product.categoryName ?? "—"}</td>
                <td className={styles.nowrap}>{priceRange(product)}</td>
                <td>
                  <div className={styles.rowActions}>
                    <Link
                      href={`/admin/products/${product.id}`}
                      className={`${styles.outlineButton} ${shop.edit}`}
                      aria-label={`Edit ${product.name}`}
                    >
                      <PencilIcon />
                      Edit
                    </Link>
                    <form action={duplicate.bind(null, product.id)}>
                      <button type="submit" className={styles.iconButton} title="Duplicate" aria-label={`Duplicate ${product.name}`}>
                        <CopyIcon />
                      </button>
                    </form>
                    <form action={remove.bind(null, product.id)}>
                      <ConfirmButton
                        confirmMessage={`Delete ${product.name}? This can't be undone. To hide it instead, set it to Archived.`}
                        className={`${styles.iconButton} ${styles.danger}`}
                        title="Delete"
                        aria-label={`Delete ${product.name}`}
                      >
                        <TrashIcon />
                      </ConfirmButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const LOW_STOCK = 5;

function Stock({ product }: { product: AdminProduct }) {
  const tracked = product.variants.filter((v) => v.stock !== null);
  if (tracked.length === 0) return <span className={styles.muted}>Not tracked</span>;

  const total = tracked.reduce((sum, v) => sum + v.stock!, 0);
  const out = tracked.filter((v) => v.stock === 0).length;
  if (out === product.variants.length) {
    return (
      <span className={styles.badge} data-tone="bad">
        Sold out
      </span>
    );
  }
  if (out > 0) {
    return (
      <span className={styles.badge} data-tone="attention">
        {total} left, {out} of {product.variants.length} sold out
      </span>
    );
  }
  return total <= LOW_STOCK ? (
    <span className={styles.badge} data-tone="attention">
      {total} left
    </span>
  ) : (
    <>{total.toLocaleString("en-US")} in stock</>
  );
}

function priceRange({ variants }: AdminProduct) {
  const prices = variants.flatMap((v) => (v.priceCents === null ? [] : [v.priceCents]));
  if (prices.length === 0) return <span className={styles.muted}>No price</span>;
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return low === high ? formatCents(low) : `${formatCents(low)} – ${formatCents(high)}`;
}
