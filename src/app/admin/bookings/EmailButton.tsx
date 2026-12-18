"use client";

import { useActionState } from "react";
import { ReplyIcon } from "../_components/icons";
import type { InvoiceState } from "./actions";
import styles from "../admin.module.css";

const initialState: InvoiceState = { status: "idle", message: "" };

/** Sends the customer an email again, and says whether it went out. */
export function EmailButton({ action, label }: { action: () => Promise<InvoiceState>; label: string }) {
  const [state, formAction, pending] = useActionState(action, initialState);
  return (
    <form action={formAction} className={styles.adminForm}>
      {state.status !== "idle" && (
        <p className={state.status === "error" ? styles.formError : styles.formSuccess} role="status">
          {state.message}
        </p>
      )}
      <div>
        <button type="submit" className={styles.outlineButton} disabled={pending}>
          <ReplyIcon />
          {pending ? "Sending…" : label}
        </button>
      </div>
    </form>
  );
}
