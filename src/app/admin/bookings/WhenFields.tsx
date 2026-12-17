"use client";

import { HOURS, LENGTHS } from "./hours";
import styles from "../admin.module.css";

export type When = { date: string; hour: string; hours: string };

/** Date, start and length of a booking, in Savannah time. */
export function WhenFields({
  when,
  today,
  onChange,
}: {
  when: When;
  today: string;
  onChange: (change: Partial<When>) => void;
}) {
  return (
    <div className={styles.adminFieldRow}>
      <label className={styles.adminField}>
        <span>Date</span>
        <input
          type="date"
          name="date"
          required
          min={today}
          value={when.date}
          onChange={(e) => onChange({ date: e.target.value })}
        />
      </label>
      <label className={styles.adminField}>
        <span>Starts (Savannah time)</span>
        <select name="hour" value={when.hour} onChange={(e) => onChange({ hour: e.target.value })}>
          {HOURS.slice(0, 24).map((h) => (
            <option key={h.value} value={h.value}>
              {h.label}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.adminField}>
        <span>Length</span>
        <select name="hours" value={when.hours} onChange={(e) => onChange({ hours: e.target.value })}>
          {LENGTHS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
