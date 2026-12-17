"use client";

import { useActionState, useState } from "react";
import { move, type MoveState } from "./actions";
import { WhenFields, type When } from "./WhenFields";
import styles from "../admin.module.css";

const initialState: MoveState = { status: "idle", message: "" };

/** Moves a booking to another time. */
export function MoveForm({ bookingId, current, today }: { bookingId: string; current: When; today: string }) {
  const [state, formAction, pending] = useActionState(move.bind(null, bookingId), initialState);
  const [when, setWhen] = useState(current);

  return (
    // React clears a form after sending it, which would put the menus back to
    // their first choice while we still show the rest as typed.
    <form action={formAction} onReset={(e) => e.preventDefault()} className={styles.adminForm}>
      <WhenFields when={when} today={today} onChange={(change) => setWhen((w) => ({ ...w, ...change }))} />
      {state.status !== "idle" && (
        <p className={state.status === "error" ? styles.formError : styles.formSuccess} role="status">
          {state.message}
        </p>
      )}
      <div>
        <button type="submit" className={styles.outlineButton} disabled={pending}>
          {pending ? "Moving…" : "Move booking"}
        </button>
      </div>
    </form>
  );
}
