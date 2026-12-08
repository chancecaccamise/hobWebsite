"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { requestBooking, type BookingState } from "@/app/actions";
import { findPackage, packages } from "@/config/packages";
import { buttonClass } from "./ButtonLink";
import styles from "./forms.module.css";

const SHOOT_TYPES = [
  "Boudoir",
  "Calendar shoot",
  "Styled shoot",
  "Brand shoot",
  "Film",
  "Something else",
];

const initialState: BookingState = { status: "idle", message: "" };

/** Preselects the package from ?package=slug. Render inside <Suspense>. */
export function BookingFormFromUrl() {
  const slug = useSearchParams().get("package");
  return <BookingForm defaultPackage={findPackage(slug)?.slug} />;
}

// Booking request form. For now it sends a request that lands in the admin
// inbox; Stripe checkout and live availability will replace the submit step.
export function BookingForm({ defaultPackage }: { defaultPackage?: string }) {
  const [state, formAction, pending] = useActionState(requestBooking, initialState);
  const f = state.fields;
  const selected = f?.package ?? defaultPackage ?? packages[0].slug;

  if (state.status === "success") {
    return (
      <div className={styles.success} role="status">
        <p className={styles.successTitle}>
          Consider it <em>penciled in.</em>
        </p>
        <p className={styles.successText}>{state.message}</p>
        <Link href="/" className={buttonClass} data-variant="text">
          Back to the house →
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className={styles.form}>
      <fieldset className={styles.group}>
        <legend className={styles.groupHead}>
          <span className={styles.groupIndex}>01</span>
          Choose your Butt-Venture
        </legend>
        <div className={styles.choices}>
          {packages.map((p) => (
            <label key={p.slug} className={styles.choice}>
              <input
                type="radio"
                name="package"
                value={p.slug}
                defaultChecked={p.slug === selected}
                required
              />
              <span className={styles.choiceTier}>{p.tier}</span>
              <span className={styles.choiceName}>{p.name}</span>
              <span className={styles.choiceTitle}>{p.title}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.groupHead}>
          <span className={styles.groupIndex}>02</span>
          The shoot
        </legend>
        <div className={styles.fields}>
          <fieldset className={`${styles.chips} ${styles.full}`}>
            <legend className={styles.label}>Type of shoot</legend>
            {SHOOT_TYPES.map((t) => (
              <label key={t} className={styles.chip}>
                <input type="radio" name="shootType" value={t} defaultChecked={f?.shootType === t} />
                <span>{t}</span>
              </label>
            ))}
          </fieldset>
          <label className={styles.field}>
            <span className={styles.label}>Preferred date</span>
            <input name="date" type="date" required defaultValue={f?.date} className={styles.input} />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>
              Backup date <span className={styles.optional}>(optional)</span>
            </span>
            <input name="altDate" type="date" defaultValue={f?.altDate} className={styles.input} />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>
              Group size <span className={styles.optional}>(cast &amp; crew)</span>
            </span>
            <input
              name="groupSize"
              type="text"
              inputMode="numeric"
              maxLength={50}
              placeholder="e.g. 4"
              defaultValue={f?.groupSize}
              className={styles.input}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.groupHead}>
          <span className={styles.groupIndex}>03</span>
          About you
        </legend>
        <div className={styles.fields}>
          <label className={`${styles.field} ${styles.full}`}>
            <span className={styles.label}>Full name</span>
            <input
              name="name"
              type="text"
              autoComplete="name"
              maxLength={200}
              required
              defaultValue={f?.name}
              className={styles.input}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              defaultValue={f?.email}
              className={styles.input}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>
              Phone <span className={styles.optional}>(optional)</span>
            </span>
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={25}
              defaultValue={f?.phone}
              className={styles.input}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.groupHead}>
          <span className={styles.groupIndex}>04</span>
          The vision
          <span className={styles.groupHint}>The more deranged, the better</span>
        </legend>
        <label className={styles.field}>
          <span className={styles.label}>
            Notes <span className={styles.optional}>(optional)</span>
          </span>
          <textarea
            name="notes"
            rows={5}
            maxLength={5000}
            placeholder="Looks, moods, props, references, anything we should know…"
            defaultValue={f?.notes}
            className={`${styles.input} ${styles.textarea}`}
          />
        </label>
      </fieldset>

      {/* Honeypot for bots; hidden from people and assistive tech. */}
      <input
        name="company"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className={styles.honeypot}
      />

      {state.status === "error" && (
        <p className={styles.error} role="alert">
          {state.message}
        </p>
      )}

      <div className={styles.actions}>
        <button type="submit" className={buttonClass} disabled={pending}>
          {pending ? "Sending…" : "Send booking request"}
          <span aria-hidden="true">→</span>
        </button>
        <p className={styles.fine}>
          No payment yet. We&rsquo;ll confirm availability and pricing before anything is booked.
        </p>
      </div>
    </form>
  );
}
