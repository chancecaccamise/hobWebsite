"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import type { AdminCategory } from "@/lib/product-types";
import { ConfirmButton } from "../../_components/ConfirmButton";
import { ArrowDownIcon, ArrowUpIcon, TrashIcon } from "../../_components/icons";
import { moveItem, useReorder } from "../../_components/useReorder";
import { orderCategories, removeCategory, saveCategoryName } from "../actions";
import styles from "../../admin.module.css";
import shop from "../products.module.css";

export function CategoryList({ categories }: { categories: AdminCategory[] }) {
  const [rows, setRows] = useOptimistic(categories);
  const move = (from: number, to: number) => {
    const next = moveItem(rows, from, to);
    startTransition(async () => {
      setRows(next);
      await orderCategories(next.map((c) => c.id));
    });
  };
  const dragProps = useReorder(move);

  if (rows.length === 0) {
    return (
      <div className={styles.card}>
        <p className={styles.empty}>No categories yet.</p>
      </div>
    );
  }

  return (
    <ul className={`${styles.card} ${shop.categoryList}`}>
      {rows.map((category, i) => (
        <li key={category.id} {...dragProps(i)}>
          <NameForm key={category.name} category={category} />
          <span className={styles.secondaryText}>
            {category.productCount} {category.productCount === 1 ? "product" : "products"}
          </span>
          <div className={styles.rowActions}>
            <button
              type="button"
              className={styles.iconButton}
              disabled={i === 0}
              onClick={() => move(i, i - 1)}
              aria-label={`Move ${category.name} up`}
            >
              <ArrowUpIcon />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              disabled={i === rows.length - 1}
              onClick={() => move(i, i + 1)}
              aria-label={`Move ${category.name} down`}
            >
              <ArrowDownIcon />
            </button>
            <form action={removeCategory.bind(null, category.id)}>
              <ConfirmButton
                confirmMessage={
                  category.productCount > 0
                    ? `Delete ${category.name}? Its products stay in the shop, without a category.`
                    : `Delete ${category.name}?`
                }
                className={`${styles.iconButton} ${styles.danger}`}
                aria-label={`Delete ${category.name}`}
              >
                <TrashIcon />
              </ConfirmButton>
            </form>
          </div>
        </li>
      ))}
      <li className={shop.categoryFoot}>
        Set a product&apos;s category on <Link href="/admin/products">its page</Link>.
      </li>
    </ul>
  );
}

// Renaming in place: the Save button appears once the name is different.
function NameForm({ category }: { category: AdminCategory }) {
  const [name, setName] = useState(category.name);
  const changed = name.trim() !== category.name && name.trim() !== "";
  return (
    <form action={saveCategoryName.bind(null, category.id)} className={shop.renameForm}>
      <input
        type="text"
        name="name"
        value={name}
        maxLength={60}
        required
        onChange={(e) => setName(e.target.value)}
        aria-label={`Name of ${category.name}`}
      />
      {changed && (
        <button type="submit" className={styles.outlineButton}>
          Save
        </button>
      )}
    </form>
  );
}
