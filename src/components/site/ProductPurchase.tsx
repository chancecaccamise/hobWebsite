"use client";

import { useState } from "react";
import { formatCents, type Product } from "@/lib/product-types";
import forms from "./forms.module.css";
import styles from "./Shop.module.css";

const MAX_QUANTITY = 10;

// Options, quantity and the add-to-cart button. Checkout isn't connected yet,
// so the button is a placeholder. The chosen variant is what it will sell.
export function ProductPurchase({ product }: { product: Pick<Product, "options" | "variants" | "priceVaries" | "soldOut"> }) {
  const { options, variants, soldOut } = product;
  // Start on something that can be bought.
  const [chosen, setChosen] = useState(() => (variants.find((v) => !v.soldOut) ?? variants[0])?.values ?? []);
  const [quantity, setQuantity] = useState(1);
  const variant = variants.find((v) => v.values.every((value, i) => value === chosen[i]));
  const unavailable = !variant || variant.soldOut;

  const withChoice = (index: number, value: string) => chosen.map((v, i) => (i === index ? value : v));
  const isSoldOut = (values: string[]) =>
    variants.find((v) => v.values.every((value, i) => value === values[i]))?.soldOut ?? true;

  return (
    <div className={styles.purchase}>
      {options.map((option, i) => (
        <fieldset key={option.name} className={styles.optionGroup}>
          <legend className={forms.label}>
            {option.name}: <span className={styles.optionValue}>{chosen[i]}</span>
          </legend>
          <div className={forms.chips}>
            {option.values.map((value) => {
              const gone = isSoldOut(withChoice(i, value));
              return (
                <label key={value} className={`${forms.chip} ${gone ? styles.goneChip : ""}`}>
                  <input
                    type="radio"
                    name={`option-${i}`}
                    value={value}
                    checked={chosen[i] === value}
                    onChange={() => setChosen(withChoice(i, value))}
                    disabled={soldOut}
                  />
                  <span>
                    {value}
                    {gone && <span className={styles.srOnly}> (sold out)</span>}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      {product.priceVaries && variant && (
        <p className={styles.variantPrice} aria-live="polite">
          {formatCents(variant.priceCents)}
          {variant.compareAtCents && <s className={styles.oldPrice}>{formatCents(variant.compareAtCents)}</s>}
        </p>
      )}

      <div className={styles.buyRow}>
        <div className={styles.quantity} role="group" aria-label="Quantity">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1 || unavailable}
            aria-label="One fewer"
          >
            −
          </button>
          <span aria-live="polite">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            disabled={quantity >= MAX_QUANTITY || unavailable}
            aria-label="One more"
          >
            +
          </button>
        </div>
        <button type="button" className={styles.addToCart} disabled>
          {unavailable ? "Sold out" : "Add to cart"}
          {!unavailable && <span className={styles.soon}>Coming soon</span>}
        </button>
      </div>
    </div>
  );
}
