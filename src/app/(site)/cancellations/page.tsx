import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = {
  title: "Cancellations & Refunds",
  description: "How to cancel or move a House of Butts booking, and how refunds work.",
  alternates: { canonical: "/cancellations" },
};

// Says only what's true today. Deadlines and refund amounts are waiting on a
// decision; see QUESTIONS-FOR-KIKI.md. Settle them before taking payments
// online, when there's no contract to spell them out.
export default function CancellationsPage() {
  return (
    <PolicyPage title="Cancellations" accent="and refunds." updated="December 14, 2026">
      <p>Plans change, and sometimes pants go back on. Here&rsquo;s how it works.</p>

      <h2>Before your booking is confirmed</h2>
      <p>
        Sending a booking request is free, and you can cancel it any time before you sign your
        contract. You won&rsquo;t owe us anything.
      </p>

      <h2>After your booking is confirmed</h2>
      <p>
        Your contract spells out the deadlines for cancelling, and what&rsquo;s refunded. Please read
        that part before you sign, and ask us if anything isn&rsquo;t clear.
      </p>

      <h2>Moving your booking</h2>
      <p>
        Tell us as early as you can and we&rsquo;ll do our best to find you another time. It depends on
        what&rsquo;s open on the calendar.
      </p>

      <h2>How to cancel or move it</h2>
      <p>
        <Link href="/contact">Send us a message</Link> with your name and the date of your booking.
      </p>

      <h2>Refunds</h2>
      <p>
        Refunds go back to the card or account you paid with. Once we send one, your bank decides how
        long it takes to show up.
      </p>
    </PolicyPage>
  );
}
