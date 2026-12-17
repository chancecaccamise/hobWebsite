import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What House of Butts collects through this website, why, and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

// Describes what the website actually does. If the site starts collecting
// something new or using a new service, update this page with it.
export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy" accent="policy." updated="December 16, 2026">
      <p>
        We may be cheeky, but not with your information. This page explains what House of Butts LLC
        (&ldquo;we&rdquo;) collects through this website, what we do with it, and how to have it
        removed.
      </p>

      <h2>What we collect</h2>
      <p>Only what you type into our forms:</p>
      <ul>
        <li>
          <strong>Booking requests:</strong> your name, email, phone number if you give it, the
          package, date and time, and anything you tell us about the shoot or your group.
        </li>
        <li>
          <strong>Messages:</strong> your name, email, phone number if you give it, who you are, and
          what you write.
        </li>
        <li>
          <strong>The email list:</strong> your email address.
        </li>
      </ul>
      <p>
        If you pay online, Stripe takes your card details on its own page. We never see or store your
        card number.
      </p>

      <h2>What we use it for</h2>
      <p>
        To answer you, run your booking, send contracts and invoices, and, if you joined the email
        list, tell you about openings, history tours and news. We don&rsquo;t sell your information.
      </p>

      <h2>Who helps us</h2>
      <p>These companies handle information for us so the website can work:</p>
      <ul>
        <li>
          <strong>Vercel</strong> hosts the website and, like most hosts, keeps technical logs such as
          internet addresses.
        </li>
        <li>
          <strong>Supabase</strong> stores bookings, messages and the email list.
        </li>
        <li>
          <strong>Formspree</strong> emails us your booking request or message.
        </li>
        <li>
          <strong>Stripe</strong> handles payments.
        </li>
        <li>
          <strong>Resend</strong> delivers the emails we send you about your booking.
        </li>
      </ul>
      <p>We may also share information if the law requires it.</p>

      <h2>Cookies and tracking</h2>
      <p>
        We don&rsquo;t use advertising or tracking cookies. The only cookies we set keep our own team
        signed in. To stop spam, we keep a scrambled version of your internet address for about a day
        when you send a form. It can&rsquo;t be turned back into your address.
      </p>
      <p>
        Links to Instagram, TikTok and Substack take you to their websites, which have their own
        policies.
      </p>

      <h2>Photos</h2>
      <p>
        If you&rsquo;re in a photo on this website and would like it taken down,{" "}
        <Link href="/contact">tell us which one</Link>.
      </p>

      <h2>Seeing, changing or deleting your information</h2>
      <p>
        <Link href="/contact">Send us a message</Link> from the email address you used, and tell us
        what you&rsquo;d like. That includes leaving the email list. We may need to keep some records,
        such as payments, for taxes or legal reasons.
      </p>

      <h2>Age</h2>
      <p>This website is for adults. We don&rsquo;t knowingly collect information from anyone under 18.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we&rsquo;ll post the new version here with a new date.</p>
    </PolicyPage>
  );
}
