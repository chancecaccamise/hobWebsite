"use client";

import { useActionState, useState, type ReactNode } from "react";
import { CheckIcon } from "../_components/icons";
import { sendInvoice, type InvoiceState } from "./actions";
import styles from "../admin.module.css";

const initialState: InvoiceState = { status: "idle", message: "" };

/** Sends a booking's invoice: the first one, which approves it, or a new one. */
export function InvoiceForm({
  bookingId,
  amount,
  deadlines,
  submitLabel,
  children,
}: {
  bookingId: string;
  /** In dollars, e.g. "500", or empty if the package has no set price. */
  amount: string;
  /** How long the customer can have to pay: hours, or "" for the usual deadline. */
  deadlines: { value: string; label: string }[];
  submitLabel: string;
  /** More buttons next to the main one. */
  children?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(sendInvoice.bind(null, bookingId), initialState);
  // Controlled, so nothing typed is lost if sending fails.
  const [fields, setFields] = useState({ amount, hours: "", message: "", note: "" });
  const bind = (name: keyof typeof fields) => ({
    name,
    value: fields[name],
    onChange: (event: { target: { value: string } }) =>
      setFields((current) => ({ ...current, [name]: event.target.value })),
  });

  return (
    // React clears a form after sending it, which would put the menus back to
    // their first choice while we still show the rest as typed.
    <form action={formAction} onReset={(e) => e.preventDefault()} className={styles.adminForm}>
      <div className={styles.adminFieldRow}>
        <label className={styles.adminField}>
          <span>Amount (US dollars)</span>
          <input type="text" inputMode="decimal" required placeholder="e.g. 500" {...bind("amount")} />
        </label>
        <label className={styles.adminField}>
          <span>Time to pay</span>
          <select {...bind("hours")}>
            {deadlines.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={styles.adminField}>
        <span>Message to the customer (optional, shown in the email and on the invoice)</span>
        <textarea rows={2} maxLength={500} placeholder="e.g. Can't wait to have you!" {...bind("message")} />
      </label>
      <label className={styles.adminField}>
        <span>Private note (optional)</span>
        <textarea rows={2} maxLength={2000} placeholder="e.g. Contract sent Dec 9" {...bind("note")} />
      </label>
      {state.status === "error" && (
        <p className={styles.formError} role="alert">
          {state.message}
        </p>
      )}
      <div className={styles.messageActions}>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          <CheckIcon />
          {pending ? "Sending…" : submitLabel}
        </button>
        {children}
      </div>
    </form>
  );
}
