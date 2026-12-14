"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { submitBooking, type BookingFields, type BookingState } from "@/app/actions";
import { bookingConfig, payOnline } from "@/config/booking";
import { bookingPriceCents, findPackage, formatPrice, formatRate, insuranceNote, packages } from "@/config/packages";
import { formatBlock, formatDay, zoneName } from "@/lib/booking-time";
import { BookingCalendar } from "./BookingCalendar";
import { buttonClass } from "./ButtonLink";
import styles from "./forms.module.css";
import steps from "./BookingForm.module.css";

const SHOOT_TYPES = [
  "Boudoir",
  "Calendar shoot",
  "Styled shoot",
  "Brand shoot",
  "Film",
  "Something else",
];

const STEPS = [
  { title: "Choose your Ass-Venture", short: "Ass-Venture" },
  { title: "Pick your time", short: "Date & time", hint: `${bookingConfig.blockHours} hours, all yours` },
  { title: "About you", short: "About you" },
  payOnline
    ? { title: "Review & pay", short: "Review & pay" }
    : { title: "Review & request", short: "Review & request" },
];
const LAST = STEPS.length - 1;

// Which step each field lives on, so a server-side error can send the visitor
// back to the right place.
const FIELD_STEP: Record<keyof BookingFields, number> = {
  package: 0,
  addOn: 0,
  startsAt: 1,
  shootType: 2,
  groupSize: 2,
  name: 2,
  email: 2,
  phone: 2,
  notes: 3,
};

/**
 * Packages a customer can pick. Paying online needs a price; requests can be
 * made for any package and priced when it's approved. Packages arranged
 * personally aren't in the form at all.
 */
const offered = packages.filter((p) => p.bookOnline);
const canBook = (slug: string) => {
  const pkg = findPackage(slug);
  return !!pkg?.bookOnline && (!payOnline || bookingPriceCents(pkg) !== null);
};
const bookable = offered.filter((p) => canBook(p.slug));

const initialState: BookingState = { status: "idle", message: "" };

const noSubscribe = () => () => {};

type Summary = { step: number; label: string; value: string }[];
type Answers = (name: keyof BookingFields) => string;

function priceOf(slug: string) {
  const pkg = findPackage(slug);
  if (!pkg) return "";
  const cents = bookingPriceCents(pkg);
  return cents === null ? "To be confirmed" : formatPrice(cents / 100);
}

function describeTime(startsAt: string) {
  if (!startsAt) return "";
  return `${formatDay(startsAt)} · ${formatBlock(startsAt)} ${zoneName(startsAt)}`;
}

function summarize(get: Answers): Summary {
  const pkg = findPackage(get("package"));
  const group = get("groupSize");
  return [
    { step: 0, label: "Ass-Venture", value: [pkg?.name, pkg?.addOns && get("addOn")].filter(Boolean).join(" + ") },
    { step: 1, label: "Date & time", value: describeTime(get("startsAt")) },
    { step: 2, label: "You", value: [get("name"), get("email"), get("phone")].filter(Boolean).join(" · ") },
    {
      step: 2,
      label: "The shoot",
      value: [get("shootType"), group && `Group of ${group}`].filter(Boolean).join(" · ") || "Not specified",
    },
  ];
}

/** The first field on a step that fails its built-in validation, if any. */
function firstInvalid(panel: HTMLElement | null | undefined) {
  if (!panel) return undefined;
  return Array.from(panel.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")).find(
    (el) => !el.checkValidity(),
  );
}

/** Preselects the package from ?package=slug. Render inside <Suspense>. */
export function BookingFormFromUrl() {
  const params = useSearchParams();
  return (
    <BookingForm
      defaultPackage={findPackage(params.get("package"))?.slug}
      checkoutCancelled={params.get("checkout") === "cancelled"}
    />
  );
}

// Booking form, one step at a time: package, an open time from the calendar,
// contact details, then review and send a request for approval (or, in
// payOnline mode, pay in Stripe Checkout). Every step stays in
// the one <form> (inactive steps are hidden), so answers survive going back
// and forth, and the whole booking is sent together from the last step.
export function BookingForm({
  defaultPackage,
  checkoutCancelled = false,
}: {
  defaultPackage?: string;
  checkoutCancelled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(submitBooking, initialState);
  // False until the form's JavaScript is running. Before then a click on
  // Continue would submit the form natively and reload the page at step 1, so
  // the buttons wait.
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const f = state.fields;
  const preferred = f?.package ?? defaultPackage;
  const selected = bookable.some((p) => p.slug === preferred) ? preferred : bookable[0]?.slug;

  // The radio buttons keep the answer; this shows the add-ons that go with it.
  const [chosenSlug, setChosenSlug] = useState(selected);
  const addOns = findPackage(chosenSlug)?.addOns;

  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [summary, setSummary] = useState<Summary>([]);
  const [total, setTotal] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [calendarKey, setCalendarKey] = useState(0);
  // A step's own message, for problems the browser can't flag on a field
  // (no package, no time picked).
  const [notice, setNotice] = useState<{ step: number; message: string } | null>(null);
  // Set when we move to a step because one of its fields is invalid, so the
  // browser's message shows once that step is on screen.
  const reportOnArrive = useRef(false);

  // A server-side error sends the visitor back to the step it's about. If the
  // time was taken in the meantime, drop it and reload the calendar.
  const errorStep = state.status === "error" ? (state.field ? FIELD_STEP[state.field] : LAST) : -1;
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "error") {
      if (state.slotTaken) {
        setStartsAt("");
        setCalendarKey((k) => k + 1);
      }
      if (state.fields) {
        const fields = state.fields;
        setSummary(summarize((name) => fields[name]));
        setTotal(priceOf(fields.package));
      }
      setDirection(errorStep < step ? "back" : "forward");
      setStep(errorStep);
    }
  }

  // Step panels are looked up from the form when needed (in effects and handlers).
  const panelAt = (i: number) =>
    formRef.current?.querySelector<HTMLFieldSetElement>(`[data-step="${i}"]`) ?? null;

  // After moving, put focus on the new step's heading (for keyboard and screen
  // reader users) and bring the top of the form back into view.
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const panel = panelAt(step);
    panel?.querySelector<HTMLElement>("legend")?.focus({ preventScroll: true });
    const form = formRef.current;
    if (form && form.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      form.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    if (reportOnArrive.current) {
      reportOnArrive.current = false;
      firstInvalid(panel)?.reportValidity();
    }
  }, [step]);

  /** What's stopping a step from being complete, or null if nothing. */
  function problemOn(i: number): { field?: HTMLInputElement | HTMLTextAreaElement; message?: string } | null {
    const panel = panelAt(i);
    if (i === 0 && !panel?.querySelector('input[name="package"]:checked')) {
      return {
        message: bookable.length
          ? "Pick an Ass-Venture to continue."
          : "Online booking opens soon. In the meantime, tell us your idea and we’ll set it up.",
      };
    }
    if (i === 0 && addOns && !panel?.querySelector('input[name="addOn"]:checked')) {
      return { message: "Pick your add-on to continue." };
    }
    if (i === 1 && !startsAt) return { message: "Pick a day and a time to continue." };
    const field = firstInvalid(panel);
    return field ? { field } : null;
  }

  function show(target: number) {
    setDirection(target < step ? "back" : "forward");
    setStep(target);
  }

  /** Shows what's wrong on step `i`, moving there first if needed. */
  function flag(i: number, problem: NonNullable<ReturnType<typeof problemOn>>) {
    if (problem.message) setNotice({ step: i, message: problem.message });
    if (i === step) {
      problem.field?.reportValidity();
    } else {
      reportOnArrive.current = Boolean(problem.field);
      show(i);
    }
  }

  function goTo(target: number) {
    if (target === step || target < 0 || target > LAST) return;
    // Moving forward: every step on the way has to be complete.
    for (let i = step; i < target; i++) {
      const problem = problemOn(i);
      if (problem) {
        flag(i, problem);
        return;
      }
    }
    if (target === LAST && formRef.current) {
      const data = new FormData(formRef.current);
      const get: Answers = (name) => String(data.get(name) ?? "").trim();
      setSummary(summarize(get));
      setTotal(priceOf(get("package")));
    }
    setNotice(null);
    show(target);
    setReached((r) => Math.max(r, target));
  }

  // Continue and Enter both submit the form; before the last step that just
  // moves forward. Cancelling the event stops React from running the action.
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    if (step < LAST) {
      e.preventDefault();
      goTo(step + 1);
      return;
    }
    for (let i = 0; i <= LAST; i++) {
      const problem = problemOn(i);
      if (problem) {
        e.preventDefault();
        flag(i, problem);
        return;
      }
    }
  }

  if (state.status === "success" && state.booked) {
    const b = state.booked;
    return (
      <div className={styles.success} role="status">
        <p className={styles.successTitle}>
          Request <em>sent.</em>
        </p>
        <p className={styles.successText}>
          <strong>{b.packageName}</strong>
          <br />
          {formatDay(b.startsAt)}, {formatBlock(b.startsAt, b.endsAt)} {zoneName(b.startsAt)}
        </p>
        <p className={styles.successText}>
          We&rsquo;re holding that time for you while we look it over. Once it&rsquo;s approved,
          we&rsquo;ll be in touch at {b.email} with your contract and invoice
          {b.amountCents === null ? "" : ` (${formatPrice(b.amountCents / 100)})`} to lock it in.
        </p>
        <Link href="/" className={buttonClass} data-variant="text">
          Back to the house →
        </Link>
      </div>
    );
  }

  function chooseTime(value: string) {
    setStartsAt(value);
    if (value && notice?.step === 1) setNotice(null);
  }

  const panelProps = (i: number) => ({
    "data-step": i,
    className: `${styles.group} ${steps.panel}`,
    hidden: i !== step,
    "data-direction": direction,
  });

  const head = (i: number) => (
    <legend className={styles.groupHead} tabIndex={-1}>
      <span className={styles.groupIndex}>{String(i + 1).padStart(2, "0")}</span>
      {STEPS[i].title}
      {STEPS[i].hint && <span className={styles.groupHint}>{STEPS[i].hint}</span>}
    </legend>
  );

  // Messages for a step: the server's error (if it's about this step), or the
  // step's own notice.
  const messages = (i: number) => (
    <>
      {notice?.step === i && (
        <p className={`${styles.error} ${steps.error}`} role="alert">
          {notice.message}
        </p>
      )}
      {errorStep === i && notice?.step !== i && (
        <p className={`${styles.error} ${steps.error}`} role="alert">
          {state.message}
        </p>
      )}
    </>
  );

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} noValidate className={steps.form}>
      {checkoutCancelled && state.status === "idle" && (
        <p className={steps.banner} role="status">
          Checkout cancelled, so nothing was charged and your time was released. Pick it again
          whenever you&rsquo;re ready.
        </p>
      )}

      <ol className={steps.progress} aria-label="Booking steps">
        {STEPS.map((s, i) => (
          <li
            key={s.short}
            className={steps.progressItem}
            data-state={i < step ? "done" : i === step ? "current" : "todo"}
            aria-current={i === step ? "step" : undefined}
          >
            <button
              type="button"
              className={steps.progressButton}
              onClick={() => goTo(i)}
              disabled={i > reached || pending}
            >
              <span className={steps.progressIndex}>{String(i + 1).padStart(2, "0")}</span>
              <span className={steps.progressLabel}>{s.short}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className={steps.viewport}>
        <fieldset {...panelProps(0)}>
          {head(0)}
          <div className={styles.choices} onChange={() => notice?.step === 0 && setNotice(null)}>
            {offered.map((p) => {
              const available = canBook(p.slug);
              return (
                <label key={p.slug} className={`${styles.choice} ${available ? "" : steps.choiceOff}`}>
                  <input
                    type="radio"
                    name="package"
                    value={p.slug}
                    defaultChecked={p.slug === selected}
                    onChange={() => setChosenSlug(p.slug)}
                    disabled={!available}
                    required
                  />
                  <span className={styles.choiceTier}>{p.tier}</span>
                  <span className={styles.choiceName}>{p.name}</span>
                  <span className={steps.choicePrice}>{formatRate(p)}</span>
                </label>
              );
            })}
          </div>
          {addOns && (
            <fieldset
              className={`${styles.chips} ${steps.addOns}`}
              onChange={() => notice?.step === 0 && setNotice(null)}
            >
              <legend className={styles.label}>Pick your add-on</legend>
              {addOns.map((addOn) => (
                <label key={addOn} className={styles.chip}>
                  <input type="radio" name="addOn" value={addOn} defaultChecked={f?.addOn === addOn} />
                  <span>{addOn}</span>
                </label>
              ))}
            </fieldset>
          )}
          {messages(0)}
        </fieldset>

        <fieldset {...panelProps(1)}>
          {head(1)}
          <BookingCalendar value={startsAt} onChange={chooseTime} refreshKey={calendarKey} />
          <input type="hidden" name="startsAt" value={startsAt} />
          {messages(1)}
        </fieldset>

        <fieldset {...panelProps(2)}>
          {head(2)}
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
            <fieldset className={`${styles.chips} ${styles.full}`}>
              <legend className={styles.label}>
                Type of shoot <span className={styles.optional}>(optional)</span>
              </legend>
              {SHOOT_TYPES.map((t) => (
                <label key={t} className={styles.chip}>
                  <input type="radio" name="shootType" value={t} defaultChecked={f?.shootType === t} />
                  <span>{t}</span>
                </label>
              ))}
            </fieldset>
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
          {messages(2)}
        </fieldset>

        <fieldset {...panelProps(3)}>
          {head(3)}
          <label className={styles.field}>
            <span className={styles.label}>
              The vision <span className={styles.optional}>(optional, the more deranged the better)</span>
            </span>
            <textarea
              name="notes"
              rows={4}
              maxLength={5000}
              placeholder="Looks, moods, props, references, anything we should know…"
              defaultValue={f?.notes}
              className={`${styles.input} ${styles.textarea}`}
            />
          </label>

          {summary.length > 0 && (
            <div className={steps.summary}>
              <p className={styles.label}>Your booking</p>
              <dl className={steps.summaryList}>
                {summary.map((row) => (
                  <div key={row.label} className={steps.summaryRow}>
                    <dt>{row.label}</dt>
                    <dd>{row.value || "—"}</dd>
                    <button type="button" className={steps.edit} onClick={() => goTo(row.step)} disabled={pending}>
                      Edit<span className={steps.srOnly}> {row.label.toLowerCase()}</span>
                    </button>
                  </div>
                ))}
              </dl>
              {total && (
                <p className={steps.total}>
                  <span>{payOnline ? "Total due today" : "Rate"}</span>
                  <strong>{total}</strong>
                </p>
              )}
            </div>
          )}
          <p className={steps.insurance}>{insuranceNote}</p>
          {messages(3)}
        </fieldset>
      </div>

      {/* Honeypot for bots; hidden from people and assistive tech. */}
      <input
        name="company"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className={styles.honeypot}
      />

      <div className={steps.nav}>
        {step > 0 && (
          <button type="button" className={steps.back} onClick={() => goTo(step - 1)} disabled={pending}>
            <span aria-hidden="true">←</span> Back
          </button>
        )}
        {step < LAST ? (
          <button type="submit" className={buttonClass} disabled={!ready}>
            Continue
            <span aria-hidden="true">→</span>
          </button>
        ) : (
          <button type="submit" className={buttonClass} disabled={pending || !ready}>
            {payOnline
              ? pending
                ? "Opening secure checkout…"
                : total
                  ? `Pay ${total} & book`
                  : "Pay & book"
              : pending
                ? "Sending request…"
                : "Request this time"}
            <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
      {step === LAST && (
        <p className={`${styles.fine} ${steps.fine}`}>
          {payOnline ? (
            <>
              Secure payment by Stripe. Your time is held for {bookingConfig.checkoutMinutes} minutes
              while you pay, and it&rsquo;s yours as soon as payment goes through.
            </>
          ) : (
            <>
              Nothing is charged now. We&rsquo;ll hold this time while we review your request, then
              get back to you personally with a contract and invoice to lock it in.
            </>
          )}
          <br />
          By booking you agree to our <Link href="/terms">terms</Link> and{" "}
          <Link href="/cancellations">cancellation policy</Link>, and to how we{" "}
          <Link href="/privacy">handle your information</Link>.
        </p>
      )}
    </form>
  );
}
