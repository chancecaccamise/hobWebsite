"use client";

import { useActionState, useState } from "react";
import type { ShopSettings } from "@/lib/product-types";
import { saveShopPage, type FormState } from "../actions";
import styles from "../../admin.module.css";

const initialState: FormState = { status: "idle", message: "" };

export function ShopPageForm({ settings }: { settings: ShopSettings }) {
  const [state, formAction, pending] = useActionState(saveShopPage, initialState);
  // Controlled, so an error doesn't clear what was typed.
  const [values, setValues] = useState(settings);
  const bind = (name: keyof ShopSettings) => ({
    name,
    value: values[name],
    onChange: (e: { target: { value: string } }) => setValues({ ...values, [name]: e.target.value }),
  });

  return (
    <form action={formAction} className={styles.adminForm}>
      <div className={styles.adminFieldRow}>
        <label className={styles.adminField}>
          <span>Heading</span>
          <input type="text" required maxLength={80} {...bind("heading")} />
        </label>
        <label className={styles.adminField}>
          <span>Second line (in gold)</span>
          <input type="text" maxLength={80} {...bind("headingAccent")} />
        </label>
      </div>
      <label className={styles.adminField}>
        <span>Intro under the heading</span>
        <textarea rows={3} maxLength={600} {...bind("intro")} />
      </label>
      <label className={styles.adminField}>
        <span>Shipping &amp; returns (shown on every product; leave a blank line between paragraphs)</span>
        <textarea rows={7} maxLength={5000} {...bind("shippingReturns")} />
      </label>
      {state.status !== "idle" && (
        <p className={state.status === "error" ? styles.formError : styles.formSuccess} role="status">
          {state.message}
        </p>
      )}
      <div>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
