"use client";

import { useActionState } from "react";
import { createCategory, type FormState } from "../actions";
import styles from "../../admin.module.css";
import shop from "../products.module.css";

const initialState: FormState = { status: "idle", message: "" };

export function NewCategoryForm() {
  const [state, formAction, pending] = useActionState(createCategory, initialState);

  return (
    <form action={formAction} className={styles.adminForm}>
      <div className={shop.inlineForm}>
        <label className={styles.adminField}>
          <span>Name</span>
          <input type="text" name="name" required maxLength={60} placeholder="e.g. Stickers" />
        </label>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {state.status !== "idle" && (
        <p className={state.status === "error" ? styles.formError : styles.formSuccess} role="status">
          {state.message}
        </p>
      )}
    </form>
  );
}
