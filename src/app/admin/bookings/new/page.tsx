import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { todayKey } from "@/lib/booking-time";
import { getContactSubmission } from "@/lib/contact";
import { ArrowLeftIcon } from "../../_components/icons";
import { NewBookingForm, type Prefill } from "./NewBookingForm";
import styles from "../../admin.module.css";

export default function NewBookingPage({ searchParams }: PageProps<"/admin/bookings/new">) {
  return (
    <>
      <Link href="/admin/bookings" className={styles.backLink}>
        <ArrowLeftIcon />
        All bookings
      </Link>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Add a booking</h1>
          <p className={styles.subtitle}>
            For elopements, bespoke requests and anything else you arrange yourself. You can pick times outside
            the usual opening hours.
          </p>
        </div>
      </header>
      <section className={`${styles.card} ${styles.formCard}`}>
        <p className={styles.secondaryText}>
          This holds the time and doesn&apos;t email anyone. Next, you can send the invoice or confirm it without
          one.
        </p>
        <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
          <PrefilledForm searchParams={searchParams} />
        </Suspense>
      </section>
    </>
  );
}

/** Filled in from a contact message when opened from one (?message=<id>). */
async function PrefilledForm({ searchParams }: Pick<PageProps<"/admin/bookings/new">, "searchParams">) {
  await connection();
  const { message: id } = await searchParams;
  const message = typeof id === "string" ? await getContactSubmission(id) : null;
  const prefill: Prefill = {
    // Messages say who's asking, e.g. "A couple eloping" (see IdeaForm).
    package: /elop/i.test(message?.inquiryType ?? "") ? "opium-bed-elopement" : "bespoke",
    name: message?.name ?? "",
    email: message?.email ?? "",
    phone: message?.phone ?? "",
    notes: message?.message ?? "",
  };
  return <NewBookingForm today={todayKey()} prefill={prefill} />;
}
