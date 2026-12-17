import "server-only";
import { stripeTestMode } from "@/lib/stripe";

// Sends email to customers through Resend. What the emails say is in
// src/lib/booking-emails.ts.

// Resend's own sender. It only delivers to the address on our Resend account,
// whoever the email is for, so test emails can't reach a real customer.
const TEST_FROM = "House of Butts <onboarding@resend.dev>";

/**
 * - live: emails go to customers, from EMAIL_FROM
 * - test: they only reach the addresses in EMAIL_TEST_TO, from EMAIL_FROM,
 *   and the address on our Resend account, from Resend's test sender
 * - off: not set up, so nothing is sent
 *
 * Going live needs an inbox for replies, as the emails invite them, and a live
 * Stripe key, so nobody is asked to pay a test invoice. The live website
 * never sends test emails: its customers wouldn't get them.
 */
export function emailMode(): "live" | "test" | "off" {
  if (!process.env.RESEND_API_KEY) return "off";
  if (process.env.EMAIL_FROM && process.env.EMAIL_REPLY_TO && !stripeTestMode()) return "live";
  return process.env.VERCEL_ENV === "production" ? "off" : "test";
}

/** Whether test emails can go to this address from our own domain. */
function isTestInbox(address: string) {
  const allowed = (process.env.EMAIL_TEST_TO ?? "").split(",").map((a) => a.trim().toLowerCase());
  return allowed.includes(address.trim().toLowerCase());
}

export type EmailAttachment = {
  filename: string;
  content: Buffer;
  contentType: string;
  /** Set for a picture shown in the email itself, as <img src="cid:…">. */
  contentId?: string;
};

export type Email = {
  to: string;
  subject: string;
  html: string;
  /** The same email without formatting, for apps that don't show HTML. */
  text: string;
  attachments?: EmailAttachment[];
};

/** Why an email wasn't sent, worded for the dashboard. */
export class EmailError extends Error {}

/** Sends one email. Throws an EmailError if Resend didn't accept it. */
export async function sendEmail({ to, subject, html, text, attachments = [] }: Email) {
  const mode = emailMode();
  if (mode === "off") throw new EmailError("Email isn't set up yet. See README → Customer emails.");

  const fromUs = process.env.EMAIL_FROM && (mode === "live" || isTestInbox(to));

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromUs ? process.env.EMAIL_FROM : TEST_FROM,
        to: [to],
        ...(process.env.EMAIL_REPLY_TO && { reply_to: process.env.EMAIL_REPLY_TO }),
        subject,
        html,
        text,
        attachments: attachments.map((a) => ({
          filename: a.filename,
          content: a.content.toString("base64"),
          content_type: a.contentType,
          ...(a.contentId && { content_id: a.contentId }),
        })),
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (err) {
    console.error("Couldn't reach Resend", err);
    throw new EmailError("The email service didn't answer. Try again in a moment.");
  }
  if (response.ok) return;

  const error = (await response.json().catch(() => ({}))) as { name?: string; message?: string };
  console.error("Resend refused an email", response.status, error.name, error.message);
  if (!fromUs && response.status === 403) {
    throw new EmailError(
      "Email is in test mode, and this address isn't one of your test addresses. Add it to EMAIL_TEST_TO (see README → Customer emails), or use the address on your Resend account.",
    );
  }
  if (response.status === 429) {
    throw new EmailError(
      error.name?.includes("quota")
        ? "The email service's sending limit has been reached."
        : "Too many emails at once. Try again in a moment.",
    );
  }
  throw new EmailError("The email service refused the email. Check its settings (README → Customer emails).");
}
