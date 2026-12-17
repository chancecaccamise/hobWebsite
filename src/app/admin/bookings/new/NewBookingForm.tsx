"use client";

import { useActionState, useState } from "react";
import { bookingConfig } from "@/config/booking";
import { packages } from "@/config/packages";
import { createByHand, type CreateState } from "../actions";
import { WhenFields } from "../WhenFields";
import styles from "../../admin.module.css";

export type Prefill = { package: string; name: string; email: string; phone: string; notes: string };

// One choice per package, or per add-on for packages that come with one.
const CHOICES = packages.flatMap((p) =>
  (p.addOns ?? [null]).map((addOn) => ({
    value: addOn ? `${p.slug}:${addOn}` : p.slug,
    title: addOn ? `${p.name} + ${addOn}` : p.name,
    price: p.price === null ? "" : String(p.price),
  })),
);
const choiceFor = (value: string) => CHOICES.find((c) => c.value === value) ?? CHOICES[0];

const initialState: CreateState = { status: "idle", message: "" };

/** Adds a booking arranged by message, phone or in person. */
export function NewBookingForm({ today, prefill }: { today: string; prefill: Prefill }) {
  const [state, formAction, pending] = useActionState(createByHand, initialState);
  const start = choiceFor(prefill.package);
  // Controlled, so nothing typed is lost if the time turns out to be taken.
  const [fields, setFields] = useState({
    ...prefill,
    package: start.value,
    title: start.title,
    amount: start.price,
    shootType: "",
    groupSize: "",
  });
  const [when, setWhen] = useState({
    date: "",
    hour: String(bookingConfig.openHour),
    hours: String(bookingConfig.blockHours),
  });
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
      <label className={styles.adminField}>
        <span>Package</span>
        <select
          name="package"
          value={fields.package}
          onChange={(e) => {
            const choice = choiceFor(e.target.value);
            setFields((f) => ({ ...f, package: choice.value, title: choice.title, amount: choice.price }));
          }}
        >
          {CHOICES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.adminFieldRow}>
        <label className={styles.adminField}>
          <span>Name on the booking and invoice</span>
          <input type="text" required maxLength={200} {...bind("title")} />
        </label>
        <label className={styles.adminField}>
          <span>Price in US dollars (can wait)</span>
          <input type="text" inputMode="decimal" placeholder="e.g. 1500" {...bind("amount")} />
        </label>
      </div>

      <WhenFields when={when} today={today} onChange={(change) => setWhen((w) => ({ ...w, ...change }))} />

      <div className={styles.adminFieldRow}>
        <label className={styles.adminField}>
          <span>Customer&apos;s name</span>
          <input type="text" required maxLength={200} {...bind("name")} />
        </label>
        <label className={styles.adminField}>
          <span>Email</span>
          <input type="email" required maxLength={254} {...bind("email")} />
        </label>
        <label className={styles.adminField}>
          <span>Phone (optional)</span>
          <input type="tel" maxLength={40} {...bind("phone")} />
        </label>
      </div>
      <div className={styles.adminFieldRow}>
        <label className={styles.adminField}>
          <span>Shoot type (optional)</span>
          <input type="text" maxLength={100} placeholder="e.g. Elopement" {...bind("shootType")} />
        </label>
        <label className={styles.adminField}>
          <span>Group size (optional)</span>
          <input type="text" maxLength={50} placeholder="e.g. 8" {...bind("groupSize")} />
        </label>
      </div>
      <label className={styles.adminField}>
        <span>Notes (optional, only admins see them)</span>
        <textarea rows={5} maxLength={5000} {...bind("notes")} />
      </label>

      {state.status === "error" && (
        <p className={styles.formError} role="alert">
          {state.message}
        </p>
      )}
      <div>
        <button type="submit" className={styles.primaryButton} disabled={pending}>
          {pending ? "Adding…" : "Add booking"}
        </button>
      </div>
    </form>
  );
}
