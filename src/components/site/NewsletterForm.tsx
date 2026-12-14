"use client";

import { useActionState, useId } from "react";
import { subscribe, type SubscribeState } from "@/app/actions";
import styles from "./NewsletterForm.module.css";

const initialState: SubscribeState = { status: "idle", message: "" };

// Email signup; saves to the subscribers list shown in the admin dashboard.
export function NewsletterForm({
  button = "Subscribe",
  tone = "light",
  look = "line",
}: {
  button?: string;
  tone?: "light" | "dark";
  /** "pill" is the bolder one, for sections that are all about signing up. */
  look?: "line" | "pill";
}) {
  const [state, formAction, pending] = useActionState(subscribe, initialState);
  const id = useId();

  if (state.status === "success") {
    return (
      <p className={styles.success} data-tone={tone} role="status">
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} className={styles.form} data-tone={tone} data-look={look} noValidate>
      <label htmlFor={`${id}-email`} className={styles.visuallyHidden}>
        Email address
      </label>
      <div className={styles.field}>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          placeholder="Your email address"
          autoComplete="email"
          required
          className={styles.input}
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? `${id}-error` : undefined}
        />
        {/* Honeypot for bots; hidden from people and assistive tech. */}
        <input
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className={styles.honeypot}
        />
        <button type="submit" className={styles.button} disabled={pending}>
          {pending ? "One moment…" : button}
        </button>
      </div>
      {state.status === "error" && (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
