import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  dayKey,
  formatBlock,
  formatDay,
  formatDeadline,
  formatTime,
  paymentDeadline,
  todayKey,
  zonedParts,
  zoneName,
} from "@/lib/booking-time";
import { canEmailConfirmation, canInvoice, canMove, checkInvoice, formatAmount, getBooking, type Booking } from "@/lib/bookings";
import { emailMode } from "@/lib/email";
import { invoicingReady, stripeTestMode, webhookConfigured } from "@/lib/stripe";
import { ConfirmButton } from "../../_components/ConfirmButton";
import { formatDateTime } from "../../_components/format";
import { ArrowLeftIcon, CheckIcon, ExternalLinkIcon, ReplyIcon } from "../../_components/icons";
import { approve, cancel, decline, emailConfirmationAgain, emailInvoiceAgain, markPaid } from "../actions";
import { EmailButton } from "../EmailButton";
import { InvoiceForm } from "../InvoiceForm";
import { MoveForm } from "../MoveForm";
import { RefreshOnReturn } from "../RefreshOnReturn";
import { BookingStatusBadge } from "../StatusBadge";
import styles from "../../admin.module.css";

export default function BookingPage({ params }: PageProps<"/admin/bookings/[id]">) {
  return (
    <>
      <Link href="/admin/bookings" className={styles.backLink}>
        <ArrowLeftIcon />
        All bookings
      </Link>
      <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
        <BookingDetail params={params} />
      </Suspense>
    </>
  );
}

function stripePaymentUrl(paymentIntentId: string) {
  return `https://dashboard.stripe.com/${stripeTestMode() ? "test/" : ""}payments/${paymentIntentId}`;
}

/** The choices for how long a customer has to pay, leaving out any past the start. */
function deadlineChoices(startsAt: string) {
  const start = new Date(startsAt).getTime();
  const longer = [
    { hours: 24, label: "24 hours" },
    { hours: 48, label: "48 hours" },
    { hours: 72, label: "3 days" },
    { hours: 168, label: "7 days" },
  ].filter(({ hours }) => Date.now() + hours * 60 * 60 * 1000 < start);
  return [
    { value: "", label: `Usual: by ${formatDeadline(paymentDeadline(startsAt))}` },
    ...longer.map(({ hours, label }) => ({ value: String(hours), label })),
  ];
}

/** Whether emailing a customer their invoice can work, through Resend or Stripe. */
function canEmail() {
  return emailMode() !== "off" || !stripeTestMode();
}

/** What to know before sending an invoice while email or Stripe isn't fully set up. */
function SetupNotice() {
  const notices = [
    emailMode() === "test" && {
      title: "Email is in test mode:",
      text: "invoices only reach your test addresses (EMAIL_TEST_TO) and the address on your Resend account.",
    },
    !canEmail() && {
      title: "Email isn't set up:",
      text: "customers won't get this by email, so send them the invoice's link. See README → Customer emails.",
    },
    stripeTestMode() && {
      title: "Stripe is in test mode:",
      text: "no real money moves.",
    },
    !webhookConfigured() && {
      title: "Stripe's webhook isn't set up:",
      text: "payments only show once you open the dashboard or bookings. See README → Invoices.",
    },
  ].filter((notice) => notice !== false);
  if (notices.length === 0) return null;
  return (
    <ul className={styles.secondaryText} style={{ marginTop: "0.5rem", paddingLeft: "1.1rem" }}>
      {notices.map(({ title, text }) => (
        <li key={title}>
          <strong>{title}</strong> {text}
        </li>
      ))}
    </ul>
  );
}

/** The amount as typed in a form, e.g. "500" or "499.50". */
function dollars({ amountCents }: Booking) {
  if (amountCents === null) return "";
  return (amountCents / 100).toFixed(amountCents % 100 === 0 ? 0 : 2);
}

/** A booking's time as the move form's starting values. */
function whenFields({ startsAt, endsAt }: Booking) {
  const start = zonedParts(new Date(startsAt));
  return {
    date: dayKey(start.year, start.month, start.day),
    hour: String(start.hour),
    hours: String(Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 3_600_000)),
  };
}

async function BookingDetail({ params }: Pick<PageProps<"/admin/bookings/[id]">, "params">) {
  const { id } = await params;
  const found = await getBooking(id);
  if (!found) notFound();
  const booking = await checkInvoice(found);

  const amount = formatAmount(booking.amountCents, booking.currency);
  const when = `${formatDay(booking.startsAt)}, ${formatBlock(booking.startsAt, booking.endsAt)} ${zoneName(booking.startsAt)}`;
  const replyHref = `mailto:${booking.email}?subject=${encodeURIComponent(`Your House of Butts booking on ${formatDay(booking.startsAt)}`)}`;
  const canCancel =
    (booking.status === "confirmed" || booking.status === "approved") && new Date(booking.endsAt) > new Date();
  // Payments taken outside Stripe are recorded by hand. Once an invoice is
  // marked as paid, Stripe can't take that back.
  const manualPayment =
    booking.status === "approved" ||
    (booking.status === "confirmed" && !booking.stripePaymentIntentId && !booking.stripeInvoiceId);
  const invoicing = invoicingReady();

  return (
    <>
      {booking.status === "approved" && <RefreshOnReturn />}
      <article className={styles.card}>
        <header className={styles.messageHeader}>
          <div>
            <h1 className={styles.messageTitle}>{booking.name}</h1>
            <p className={styles.secondaryText}>{when}</p>
          </div>
          <div className={styles.messageActions}>
            <a href={replyHref} className={styles.primaryButton}>
              <ReplyIcon />
              Email {booking.name.split(" ")[0]}
            </a>
            {manualPayment && (
              <form action={markPaid.bind(null, booking.id, !booking.paidAt)}>
                {booking.status === "approved" ? (
                  <ConfirmButton
                    className={styles.outlineButton}
                    confirmMessage={`Did ${booking.name} pay ${amount} another way, like cash? This closes the invoice and can't be undone.${emailMode() === "off" ? "" : " They'll be emailed a confirmation."}`}
                  >
                    <CheckIcon />
                    Mark as paid
                  </ConfirmButton>
                ) : (
                  <button type="submit" className={styles.outlineButton}>
                    <CheckIcon />
                    {booking.paidAt ? "Mark as not paid" : "Mark as paid"}
                  </button>
                )}
              </form>
            )}
            {booking.stripePaymentIntentId && (
              <a
                href={stripePaymentUrl(booking.stripePaymentIntentId)}
                className={styles.outlineButton}
                target="_blank"
                rel="noopener"
              >
                <ExternalLinkIcon />
                View in Stripe
              </a>
            )}
          </div>
        </header>

        <dl className={styles.messageMeta}>
          <div>
            <dt>Status</dt>
            <dd>
              <BookingStatusBadge booking={booking} />
            </dd>
          </div>
          <div>
            <dt>Package</dt>
            <dd>{booking.packageName}</dd>
          </div>
          {booking.heldUntil > booking.endsAt && (
            <div>
              <dt>Cleanup until</dt>
              <dd>{formatTime(booking.heldUntil)}</dd>
            </div>
          )}
          <div>
            <dt>Amount</dt>
            <dd>{amount}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>
              <a href={`mailto:${booking.email}`}>{booking.email}</a>
            </dd>
          </div>
          {booking.phone && (
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={`tel:${booking.phone.replace(/[^\d+]/g, "")}`}>{booking.phone}</a>
              </dd>
            </div>
          )}
          <div>
            <dt>Shoot type</dt>
            <dd>{booking.shootType ?? "—"}</dd>
          </div>
          <div>
            <dt>Group size</dt>
            <dd>{booking.groupSize ?? "—"}</dd>
          </div>
          <div>
            <dt>{booking.status === "pending" || booking.status === "expired" ? "Started checkout" : "Requested"}</dt>
            <dd>{formatDateTime(booking.createdAt)}</dd>
          </div>
          {booking.approvedAt && (
            <div>
              <dt>Approved</dt>
              <dd>{formatDateTime(booking.approvedAt)}</dd>
            </div>
          )}
          {booking.declinedAt && (
            <div>
              <dt>Declined</dt>
              <dd>{formatDateTime(booking.declinedAt)}</dd>
            </div>
          )}
          {booking.invoiceUrl && (
            <div>
              <dt>Invoice</dt>
              <dd>
                <a href={booking.invoiceUrl} target="_blank" rel="noopener">
                  {booking.invoiceNumber ?? "Open"}
                </a>
                {booking.status === "approved" &&
                  (booking.invoiceSentAt ? ` · sent ${formatDateTime(booking.invoiceSentAt)}` : " · not emailed yet")}
              </dd>
            </div>
          )}
          {booking.status === "approved" && booking.paymentDueAt && (
            <div>
              <dt>Pay by</dt>
              <dd>{formatDeadline(booking.paymentDueAt)}</dd>
            </div>
          )}
          {booking.status === "confirmed" && (
            <div>
              <dt>Paid</dt>
              <dd>
                {booking.paidAt
                  ? `${formatDateTime(booking.paidAt)}${booking.stripePaymentIntentId ? " · Stripe" : ""}`
                  : "Not yet"}
              </dd>
            </div>
          )}
          {booking.cancelledAt && (
            <div>
              <dt>Cancelled</dt>
              <dd>
                {formatDateTime(booking.cancelledAt)}
                {booking.refundedAt ? " · refunded in full" : " · not refunded"}
              </dd>
            </div>
          )}
        </dl>

        <p className={styles.messageBody}>{booking.notes || "No notes about the vision."}</p>
        {booking.adminNote && (
          <p className={styles.adminNote}>
            <strong>Note:</strong> {booking.adminNote}
          </p>
        )}
      </article>

      {booking.status === "requested" && invoicing && canInvoice(booking) && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Approve this booking?</h2>
          <p className={styles.secondaryText}>
            Approving emails {booking.name} an invoice to pay online{emailMode() !== "off" && ", with the house rules"}.
            The time is theirs once it&apos;s paid, and goes back on the calendar if it isn&apos;t paid in time. Send
            the contract yourself for now.
          </p>
          <SetupNotice />
          <InvoiceForm
            bookingId={booking.id}
            amount={dollars(booking)}
            deadlines={deadlineChoices(booking.startsAt)}
            submitLabel="Approve & send invoice"
          >
            <ConfirmButton
              formNoValidate
              formAction={approve.bind(null, booking.id)}
              confirmMessage={`Approve ${booking.name}'s booking without an invoice? It's confirmed straight away, and nobody is emailed.`}
              className={styles.outlineButton}
            >
              Approve without invoice
            </ConfirmButton>
            <ConfirmButton
              formNoValidate
              formAction={decline.bind(null, booking.id)}
              confirmMessage={`Decline ${booking.name}'s request for ${formatDay(booking.startsAt)}? The time goes back on the calendar.`}
              className={`${styles.outlineButton} ${styles.danger}`}
            >
              Decline
            </ConfirmButton>
          </InvoiceForm>
        </section>
      )}

      {booking.status === "approved" && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Waiting for payment</h2>
          <p className={styles.secondaryText}>
            {booking.invoiceSentAt ? (
              `The invoice was emailed to ${booking.email}.`
            ) : (
              <strong>The invoice is ready, but it hasn&apos;t been emailed to {booking.email}.</strong>
            )}{" "}
            Once it&apos;s paid, the booking moves to Upcoming.
          </p>
          <SetupNotice />
          <EmailButton
            action={emailInvoiceAgain.bind(null, booking.id)}
            label={booking.invoiceSentAt ? "Email it again" : "Email the invoice"}
          />
        </section>
      )}

      {canEmailConfirmation(booking) && emailMode() !== "off" && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Booking confirmation</h2>
          <p className={styles.secondaryText}>
            Customers are emailed a thank you with their booking and how to get ready as soon as they pay. Send it
            again if they&apos;ve lost it or you&apos;ve moved their booking.
          </p>
          <EmailButton action={emailConfirmationAgain.bind(null, booking.id)} label="Email the confirmation" />
        </section>
      )}

      {(booking.status === "approved" || booking.status === "expired") && invoicing && canInvoice(booking) && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Send a new invoice</h2>
          <p className={styles.secondaryText}>
            {booking.status === "approved"
              ? "To change the price or give them more time. It replaces the current invoice, which can't be paid any more."
              : "They didn't pay in time, so the time went back on the calendar. A new invoice holds it again if it's still free."}
          </p>
          <InvoiceForm
            key={booking.stripeInvoiceId}
            bookingId={booking.id}
            amount={dollars(booking)}
            deadlines={deadlineChoices(booking.startsAt)}
            submitLabel="Send new invoice"
          />
        </section>
      )}

      {booking.status === "requested" && !(invoicing && canInvoice(booking)) && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Approve this booking?</h2>
          <p className={styles.secondaryText}>
            The time is held until you decide. Approving confirms it; then send the contract and
            invoice yourself, as the customer isn&apos;t emailed automatically. Declining frees the time
            on the calendar.
          </p>
          <form className={styles.adminForm}>
            <label className={styles.adminField}>
              <span>Note (optional)</span>
              <textarea name="note" rows={2} maxLength={2000} placeholder="e.g. Contract sent Dec 9" />
            </label>
            <div className={styles.messageActions}>
              <button type="submit" formAction={approve.bind(null, booking.id)} className={styles.primaryButton}>
                <CheckIcon />
                Approve
              </button>
              <ConfirmButton
                formAction={decline.bind(null, booking.id)}
                confirmMessage={`Decline ${booking.name}'s request for ${formatDay(booking.startsAt)}? The time goes back on the calendar.`}
                className={`${styles.outlineButton} ${styles.danger}`}
              >
                Decline
              </ConfirmButton>
            </div>
          </form>
        </section>
      )}

      {canMove(booking) && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Move this booking</h2>
          <p className={styles.secondaryText}>
            {booking.status === "approved"
              ? "Keeps the booking and frees its old time. The unpaid invoice names the old time, so it's replaced with a new one and the time to pay starts again."
              : booking.paidAt
                ? "Keeps the booking and its payment, and frees the old time. The customer isn't emailed automatically, so let them know."
                : "Keeps the booking and frees its old time. The customer isn't emailed automatically, so let them know."}
          </p>
          <MoveForm bookingId={booking.id} current={whenFields(booking)} today={todayKey()} />
        </section>
      )}

      {canCancel && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Cancel this booking</h2>
          <p className={styles.secondaryText}>
            Frees the time on the calendar{booking.status === "approved" && " and cancels the invoice"}. The
            customer isn&apos;t emailed automatically, so let them know.
          </p>
          <form action={cancel.bind(null, booking.id)} className={styles.adminForm}>
            {booking.stripePaymentIntentId && (
              <label className={styles.checkboxField}>
                <input type="checkbox" name="refund" defaultChecked />
                Refund {amount} in full through Stripe
              </label>
            )}
            <label className={styles.adminField}>
              <span>Note (optional)</span>
              <textarea name="note" rows={2} maxLength={2000} placeholder="e.g. Customer asked to cancel" />
            </label>
            <div>
              <ConfirmButton
                confirmMessage={`Cancel ${booking.name}'s booking on ${formatDay(booking.startsAt)}? This can't be undone.`}
                className={`${styles.outlineButton} ${styles.danger}`}
              >
                Cancel booking
              </ConfirmButton>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
