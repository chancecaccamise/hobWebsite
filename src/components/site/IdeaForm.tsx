"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { submitContact, type ContactState } from "@/app/actions";
import type { ContactTopic } from "@/config/packages";
import { buttonClass } from "./ButtonLink";
import styles from "./forms.module.css";

// What the form opens on for links like /contact?about=bespoke.
const TOPICS: Record<ContactTopic, { who: string; placeholder: string }> = {
  elopement: {
    who: "A couple eloping",
    placeholder: "Who’s getting hitched, when you’re thinking, how many guests, and what Kiki should wear…",
  },
  bespoke: {
    who: "Someone with a bespoke request",
    placeholder: "What you’re after, when you’re thinking, how many people, the rooms or looks you love, and your rough budget…",
  },
};

const WHO = [
  "A photographer",
  "A brand",
  "A boudoir client",
  TOPICS.elopement.who,
  "Film / video",
  TOPICS.bespoke.who,
  "Just curious",
];

const initialState: ContactState = { status: "idle", message: "" };

/** Reads ?about= so package links open the form ready for them. Render inside <Suspense>. */
export function IdeaFormFromUrl() {
  const about = useSearchParams().get("about");
  const topic = about === "elopement" || about === "bespoke" ? about : undefined;
  // The key starts the form afresh if the link changes while it's open.
  return <IdeaForm key={topic ?? "any"} topic={topic} />;
}

// "Tell us your idea": the website contact form. Messages land in the admin
// inbox, tagged with who's asking (inquiryType).
export function IdeaForm({ topic }: { topic?: ContactTopic }) {
  const preset = topic && TOPICS[topic];
  const [state, formAction, pending] = useActionState(submitContact, initialState);
  const f = state.fields;
  const who = f ? f.inquiryType : preset?.who;

  if (state.status === "success") {
    return (
      <div className={styles.success} role="status">
        <p className={styles.successTitle}>
          Ooh. <em>We&rsquo;re intrigued.</em>
        </p>
        <p className={styles.successText}>{state.message}</p>
        <Link href="/packages" className={buttonClass} data-variant="text">
          Browse the Ass-Ventures →
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className={styles.form}>
      <fieldset className={styles.group}>
        <legend className={styles.groupHead}>
          <span className={styles.groupIndex}>01</span>
          Who&rsquo;s asking?
          <span className={styles.groupHint}>Optional</span>
        </legend>
        <div className={styles.chips}>
          {WHO.map((w) => (
            <label key={w} className={styles.chip}>
              <input type="radio" name="inquiryType" value={w} defaultChecked={who === w} />
              <span>{w}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.groupHead}>
          <span className={styles.groupIndex}>02</span>
          How to reach you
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
          <span className={styles.groupIndex}>03</span>
          The wild idea
        </legend>
        <label className={styles.field}>
          <span className={styles.label}>Tell us everything</span>
          <textarea
            name="message"
            rows={6}
            maxLength={5000}
            required
            placeholder={
              preset?.placeholder ?? "The concept, the mood, the outfit you've been saving, links to references…"
            }
            defaultValue={f?.message}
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
          {pending ? "Sending…" : "Send it over"}
          <span aria-hidden="true">→</span>
        </button>
        <p className={styles.fine}>
          Every message is read by a real person in the house. Here&rsquo;s how we{" "}
          <Link href="/privacy">handle your information</Link>.
        </p>
      </div>
    </form>
  );
}
