import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { bookingConfig, payOnline } from "@/config/booking";
import { BookingForm, BookingFormFromUrl } from "@/components/site/BookingForm";
import { FormCard } from "@/components/site/FormCard";
import { HouseList } from "@/components/site/HouseRules";
import { PageHero } from "@/components/site/PageHero";
import { Photo } from "@/components/site/Photo";
import { getSitePhotos } from "@/lib/site-photos";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/book" },
  title: "Book the House",
  description:
    "Book the House of Butts for your photoshoot, brandshoot, or film. Pick a package and an open time.",
};

export default async function BookPage() {
  const bedroom = (await getSitePhotos()).one("book-opium-bedroom");
  return (
    <>
      <PageHero photo="book-banner" title="Your butt," accent="on the calendar." tone="navy" overlap>
        {payOnline ? (
          <p>
            Pick a package and an open time, pay securely, and the house is yours. No back-and-forth
            required.
          </p>
        ) : (
          <p>
            Pick a package and an open time, and we&rsquo;ll hold it while we look over your request.
            We&rsquo;ll take it from there, personally.
          </p>
        )}
      </PageHero>

      <section className={styles.formSection}>
        <div className={`${styles.container} ${styles.formLayout}`}>
          <div className={styles.formMain}>
            <FormCard
              title="Reserve your"
              accent="Ass-Venture."
              intro={
                payOnline
                  ? "Four short steps. Your time is booked the moment you pay."
                  : "Four short steps. Nothing is charged until we've approved your request."
              }
            >
              {/* The package comes from ?package=…, which is only known at request time. */}
              <Suspense fallback={<BookingForm />}>
                <BookingFormFromUrl />
              </Suspense>
            </FormCard>
          </div>

          <aside className={styles.formAside}>
            <Photo
              label="The Opium Bedroom"
              src={bedroom.src}
              alt={bedroom.alt}
              focus={bedroom.focus}
              caption="The Opium Bedroom"
              ratio="4 / 3"
              sizes="(min-width: 64rem) 30vw, 100vw"
            />

            <div className={styles.panel}>
              <p className={styles.asideLabel}>How booking works</p>
              <ol className={styles.steps}>
                <li>
                  <span>
                    <strong>Pick your time</strong>
                    Choose a package and any open {bookingConfig.blockHours}-hour block on the calendar.
                  </span>
                </li>
                {payOnline ? (
                  <>
                    <li>
                      <span>
                        <strong>Pay securely</strong>
                        Checkout is handled by Stripe. Your time is held while you pay.
                      </span>
                    </li>
                    <li>
                      <span>
                        <strong>It&rsquo;s yours</strong>
                        You&rsquo;ll get a receipt by email. Start planning the look.
                      </span>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <span>
                        <strong>We review it</strong>
                        Your time is held while we look over the request. The house is mid-renovation,
                        so we check every shoot personally.
                      </span>
                    </li>
                    <li>
                      <span>
                        <strong>Contract &amp; invoice</strong>
                        Once approved, we&rsquo;ll email your contract and invoice to lock it in.
                      </span>
                    </li>
                  </>
                )}
              </ol>
            </div>

            <HouseList list="rules" />

            <div>
              <p className={styles.asideLabel}>Not sure yet?</p>
              <p className={styles.muted} style={{ marginTop: "0.75rem" }}>
                Compare the <Link href="/packages">Ass-Ventures</Link>, or{" "}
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
