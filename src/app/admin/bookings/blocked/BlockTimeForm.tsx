"use client";

import { useActionState, useState } from "react";
import { bookingConfig } from "@/config/booking";
import { blockTime, type BlockState } from "../actions";
import styles from "../../admin.module.css";

const HOURS = Array.from({ length: 25 }, (_, h) => ({
  value: h,
  label: h === 0 || h === 24 ? "Midnight" : h === 12 ? "Noon" : `${h % 12} ${h < 12 ? "AM" : "PM"}`,
}));

const initialState: BlockState = { status: "idle", message: "" };

export function BlockTimeForm({ today }: { today: string }) {
  const [state, formAction, pending] = useActionState(blockTime, initialState);
  const [allDay, setAllDay] = useState(true);

  return (
    <form action={formAction} className={styles.adminForm}>
      <div className={styles.adminFieldRow}>
        <label className={styles.adminField}>
          <span>Date</span>
          <input type="date" name="date" required min={today} />
        </label>
        <label className={styles.adminField}>
          <span>From</span>
          <select name="from" defaultValue={bookingConfig.openHour} disabled={allDay}>
            {HOURS.slice(0, 24).map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.adminField}>
          <span>Until</span>
          <select name="to" defaultValue={bookingConfig.closeHour} disabled={allDay}>
            {HOURS.slice(1).map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={styles.checkboxField}>
        <input type="checkbox" name="allDay" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
        All day
      </label>
      <label className={styles.adminField}>
        <span>Reason (only admins see this)</span>
        <input type="text" name="reason" maxLength={200} placeholder="e.g. Private event, maintenance" />
      </label>
      {state.status !== "idle" && (
        <p className={state.status === "error" ? styles.formError : styles.formSuccess} role="status">
          {state.message}
        </p>
      )}
      <div>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? "Blocking…" : "Block this time"}
        </button>
      </div>
    </form>
  );
}
