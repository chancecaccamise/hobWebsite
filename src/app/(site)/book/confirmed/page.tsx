import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/site/ButtonLink";
import { FormCard } from "@/components/site/FormCard";
import { PageHero } from "@/components/site/PageHero";
import { insuranceNote } from "@/config/packages";
import { formatBlock, formatDay, zoneName } from "@/lib/booking-time";
import { confirmCheckoutSession, formatAmount } from "@/lib/bookings";
import styles from "../../inner.module.css";

export const metadata: Metadata = {
  title: "You're booked",
  robots: { index: false, follow: false },
};

// Stripe sends customers here after paying. The webhook usually records the
// payment first; confirming again here covers the case where it hasn't yet.
export default function BookingConfirmedPage({ searchParams }: PageProps<"/book/confirmed">) {
  return (
    <>
      <PageHero photo="book-banner" title="Thank you," accent="darling." tone="navy" overlap>
        <p>Here are the details of your booking.</p>
      </PageHero>

      <section className={styles.formSection}>
        <div className={`${styles.container} ${styles.narrow}`}>
          <div className={styles.formMain}>
            <Suspense
              fallback={
                <FormCard title="Checking your" accent="booking…">
                  <p className={styles.muted}>One moment while we confirm your payment.</p>
                </FormCard>
              }
            >
              <Confirmation searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}

async function Confirmation({ searchParams }: Pick<PageProps<"/book/confirmed">, "searchParams">) {
  const sessionId = (await searchParams).session_id;
  let booking = null;
  if (typeof sessionId === "string" && sessionId.startsWith("cs_")) {
    try {
      booking = await confirmCheckoutSession(sessionId);
    } catch (err) {
      console.error("Failed to confirm booking on the confirmation page", sessionId, err);
    }
  }

  if (!booking) {
    return (
      <FormCard title="We couldn't find" accent="that booking.">
        <p className={styles.muted}>
          If you paid, it&rsquo;s safe: your receipt from Stripe has the details, and we&rsquo;ll be in
          touch. Questions? <Link href="/contact">Get in touch</Link>.
        </p>
      </FormCard>
    );
  }

  if (booking.status === "cancelled") {
    return (
      <FormCard title="That time was" accent="just taken.">
        <p className={styles.muted}>
          Someone else booked it moments before your payment came through, so we&rsquo;ve refunded
          you in full. Sorry about that. <Link href={`/book?package=${booking.packageSlug}`}>Pick another time</Link>.
        </p>
      </FormCard>
    );
  }

  const paid = booking.status === "confirmed";
  return (
    <FormCard
      title={paid ? "Consider it" : "Payment"}
      accent={paid ? "booked." : "processing."}
      intro={
        paid
          ? `A receipt is on its way to ${booking.email}.`
          : "Your payment is still going through. We'll confirm by email as soon as it does."
      }
    >
      <dl className={styles.details}>
        <div className={styles.detail}>
          <dt>Ass-Venture</dt>
          <dd>{booking.packageName}</dd>
        </div>
        <div className={styles.detail}>
          <dt>Date</dt>
          <dd>{formatDay(booking.startsAt)}</dd>
        </div>
        <div className={styles.detail}>
          <dt>Time</dt>
          <dd>
            {formatBlock(booking.startsAt, booking.endsAt)} {zoneName(booking.startsAt)}
          </dd>
        </div>
        <div className={styles.detail}>
          <dt>{paid ? "Paid" : "Total"}</dt>
          <dd>{formatAmount(booking.amountCents, booking.currency)}</dd>
        </div>
      </dl>
      <p className={styles.muted} style={{ marginTop: "1.5rem" }}>
        {insuranceNote}
      </p>
      <p className={styles.muted} style={{ marginTop: "1rem" }}>
        Need to change something? <Link href="/contact">Tell us</Link> and we&rsquo;ll sort it out.
      </p>
      <div style={{ marginTop: "2rem" }}>
        <ButtonLink href="/">Back to the house</ButtonLink>
      </div>
    </FormCard>
  );
}
