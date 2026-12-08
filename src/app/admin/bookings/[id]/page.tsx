import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatBlock, formatDay, formatTime, zoneName } from "@/lib/booking-time";
import { formatAmount, getBooking } from "@/lib/bookings";
import { ConfirmButton } from "../../_components/ConfirmButton";
import { formatDateTime } from "../../_components/format";
import { ArrowLeftIcon, CheckIcon, ExternalLinkIcon, ReplyIcon } from "../../_components/icons";
import { approve, cancel, decline, markPaid } from "../actions";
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
  const testMode = process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_");
  return `https://dashboard.stripe.com/${testMode ? "test/" : ""}payments/${paymentIntentId}`;
}

async function BookingDetail({ params }: Pick<PageProps<"/admin/bookings/[id]">, "params">) {
  const { id } = await params;
  const booking = await getBooking(id);
  if (!booking) notFound();

  const amount = formatAmount(booking.amountCents, booking.currency);
  const when = `${formatDay(booking.startsAt)}, ${formatBlock(booking.startsAt, booking.endsAt)} ${zoneName(booking.startsAt)}`;
  const replyHref = `mailto:${booking.email}?subject=${encodeURIComponent(`Your House of Butts booking on ${formatDay(booking.startsAt)}`)}`;
  const canCancel = booking.status === "confirmed" && new Date(booking.endsAt) > new Date();
  // Payments taken outside Stripe are recorded by hand.
  const manualPayment = booking.status === "confirmed" && !booking.stripePaymentIntentId;

  return (
    <>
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
                <button type="submit" className={styles.outlineButton}>
                  <CheckIcon />
                  {booking.paidAt ? "Mark as not paid" : "Mark as paid"}
                </button>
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
            <dt>Butt-Venture</dt>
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
            <strong>Admin note:</strong> {booking.adminNote}
          </p>
        )}
      </article>

      {booking.status === "requested" && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Approve this request?</h2>
          <p className={styles.secondaryText}>
            The time is held until you decide. Approving confirms it; then send the contract and
            invoice yourself, as the customer isn&apos;t emailed automatically. Declining frees the time
            on the calendar.
          </p>
          <form className={styles.adminForm}>
            <label className={styles.adminField}>
              <span>Note (only admins see this)</span>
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

      {canCancel && (
        <section className={`${styles.card} ${styles.formCard}`}>
          <h2 className={styles.formCardTitle}>Cancel this booking</h2>
          <p className={styles.secondaryText}>
            Frees the time on the calendar. The customer isn&apos;t emailed automatically, so let them
            know.
          </p>
          <form action={cancel.bind(null, booking.id)} className={styles.adminForm}>
            {booking.stripePaymentIntentId && (
              <label className={styles.checkboxField}>
                <input type="checkbox" name="refund" defaultChecked />
                Refund {amount} in full through Stripe
              </label>
            )}
            <label className={styles.adminField}>
              <span>Note (only admins see this)</span>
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
