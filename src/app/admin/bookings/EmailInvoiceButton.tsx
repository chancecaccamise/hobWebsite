"use client";

import { useActionState } from "react";
import { ReplyIcon } from "../_components/icons";
import { emailInvoiceAgain, type InvoiceState } from "./actions";
import styles from "../admin.module.css";

const initialState: InvoiceState = { status: "idle", message: "" };

/** Emails the customer their unpaid invoice, e.g. as a reminder. */
export function EmailInvoiceButton({ bookingId, sent }: { bookingId: string; sent: boolean }) {
  const [state, formAction, pending] = useActionState(emailInvoiceAgain.bind(null, bookingId), initialState);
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
          {pending ? "Sending…" : sent ? "Email it again" : "Email the invoice"}
        </button>
      </div>
    </form>
  );
}
