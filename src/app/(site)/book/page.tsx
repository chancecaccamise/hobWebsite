import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookingForm, BookingFormFromUrl } from "@/components/site/BookingForm";
import { FormCard } from "@/components/site/FormCard";
import { PageHero } from "@/components/site/PageHero";
import { Photo } from "@/components/site/Photo";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  title: "Book the House",
  description: "Request a date at the House of Butts for your photoshoot, brandshoot, or film.",
};

export default function BookPage() {
  return (
    <>
      <PageHero eyebrow="Book the house" title="Your butt," accent="on the calendar." overlap>
        <p>
          Pick a package, give us a date, and tell us what you&rsquo;re dreaming up. We&rsquo;ll
          confirm availability and pricing personally.
        </p>
      </PageHero>

      <section className={styles.formSection}>
        <div className={`${styles.container} ${styles.formLayout}`}>
          <div className={styles.formMain}>
            <FormCard
              eyebrow="Booking request"
              title="Reserve your"
              accent="Butt-Venture."
              intro="Four short steps. Nothing is charged until we've confirmed your date and rate."
            >
              {/* The package comes from ?package=…, which is only known at request time. */}
              <Suspense fallback={<BookingForm />}>
                <BookingFormFromUrl />
              </Suspense>
            </FormCard>
          </div>

          <aside className={styles.formAside}>
            <Photo label="The Opium Bedroom" tone="mustard" ratio="4 / 3" sizes="(min-width: 64rem) 30vw, 100vw" />

            <div className={styles.panel}>
              <p className={styles.asideLabel}>How booking works</p>
              <ol className={styles.steps}>
                <li>
                  <span>
                    <strong>Send a request</strong>
                    Choose a package and a date or two.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>We confirm</strong>
                    We&rsquo;ll check the calendar and reply with your rate.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>Lock it in</strong>
                    Secure your date and start planning the look.
                  </span>
                </li>
              </ol>
            </div>

            <div>
              <p className={styles.asideLabel}>Not sure yet?</p>
              <p className={styles.muted} style={{ marginTop: "0.75rem" }}>
                Compare the <Link href="/packages">Butt-Ventures</Link>, or{" "}
                <Link href="/contact">tell us your idea</Link> and we&rsquo;ll help you pick the
                rooms.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
