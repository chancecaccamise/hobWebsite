import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/site/PolicyPage";
import { fullRules } from "@/config/house-rules";

export const metadata: Metadata = {
  title: "Terms",
  description: "The terms for using this website and booking the House of Butts, including the house rules.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PolicyPage title="Terms" accent="of cheek." updated="December 14, 2026">
      <p>
        These terms cover using this website and booking with House of Butts LLC (&ldquo;we&rdquo;) in
        Savannah, Georgia. By using the site or sending a booking request, you agree to them.
      </p>

      <h2>Booking</h2>
      <ul>
        <li>You have to be at least 18 to book.</li>
        <li>
          A booking request is a request, not a confirmed booking. We hold the time while we look it
          over, and we may say no.
        </li>
        <li>
          Once we approve a request, we&rsquo;ll send you a contract and an invoice. Your booking is
          confirmed under that contract. If the contract and this page say different things, the
          contract wins.
        </li>
        <li>
          Each booking is for the package, date and time shown. Prices are in US dollars and can change,
          but not for a booking we&rsquo;ve already confirmed.
        </li>
        <li>
          For changes and cancellations, see our <Link href="/cancellations">cancellation policy</Link>.
        </li>
      </ul>

      <h2>House rules</h2>
      <ul>
        {fullRules.map((rule) => (
          <li key={rule.title}>
            <strong>{rule.title}:</strong> {rule.text}
            {rule.note && <> ({rule.note})</>}
          </li>
        ))}
      </ul>

      <h2>The website</h2>
      <p>
        The photos, words, logos and artwork here belong to us or the people who made them. Please
        don&rsquo;t copy or use them without asking. Please don&rsquo;t misuse the site either: no fake
        bookings, no spam, and no trying to break in.
      </p>
      <p>
        We do our best to keep the site accurate and running, but we can&rsquo;t promise it will always
        be either. To the extent the law allows, we aren&rsquo;t responsible for losses that come from
        using the website itself.
      </p>

      <h2>The law</h2>
      <p>These terms follow the laws of the State of Georgia.</p>

      <h2>Questions</h2>
      <p>
        <Link href="/contact">Ask us anything</Link>. If we change these terms, we&rsquo;ll post the new
        version here with a new date. See also our <Link href="/privacy">privacy policy</Link>.
      </p>
    </PolicyPage>
  );
}
