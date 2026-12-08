"use client";

import { useState } from "react";
import type { Product } from "@/config/products";
import forms from "./forms.module.css";
import styles from "./Shop.module.css";

const MAX_QUANTITY = 10;

// Option, quantity and the add-to-cart button. Checkout isn't connected yet
// (products will come from Stripe), so the button is a placeholder.
export function ProductPurchase({ product }: { product: Product }) {
  const [option, setOption] = useState(product.option?.values[0] ?? "");
  const [quantity, setQuantity] = useState(1);

  return (
    <div className={styles.purchase}>
      {product.option && (
        <fieldset className={styles.optionGroup}>
          <legend className={forms.label}>
            {product.option.name}: <span className={styles.optionValue}>{option}</span>
          </legend>
          <div className={forms.chips}>
            {product.option.values.map((value) => (
              <label key={value} className={forms.chip}>
                <input
                  type="radio"
                  name="option"
                  value={value}
                  checked={option === value}
                  onChange={() => setOption(value)}
                  disabled={product.soldOut}
                />
                <span>{value}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className={styles.buyRow}>
        <div className={styles.quantity} role="group" aria-label="Quantity">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1 || product.soldOut}
            aria-label="One fewer"
          >
            −
          </button>
          <span aria-live="polite">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            disabled={quantity >= MAX_QUANTITY || product.soldOut}
            aria-label="One more"
          >
            +
          </button>
        </div>
        <button type="button" className={styles.addToCart} disabled>
          {product.soldOut ? "Sold out" : "Add to cart"}
          {!product.soldOut && <span className={styles.soon}>Coming soon</span>}
        </button>
      </div>
    </div>
  );
}
