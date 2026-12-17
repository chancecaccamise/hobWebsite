import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

/** Stripe client, created on first use so builds don't need the key. */
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set. See README → Bookings.");
  client ??= new Stripe(key);
  return client;
}

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.SUPABASE_SECRET_KEY);
}

/** Test keys take no real money, and Stripe doesn't email test invoices. */
export function stripeTestMode() {
  return /^[a-z]+_test_/.test(process.env.STRIPE_SECRET_KEY ?? "");
}

/**
 * Whether approving a booking can send an invoice. Never with a test key on
 * the live website, where a real customer would get nothing they can pay.
 */
export function invoicingReady() {
  return stripeConfigured() && !(stripeTestMode() && process.env.VERCEL_ENV === "production");
}

/** Whether Stripe can tell the website about payments (/api/stripe/webhook). */
export function webhookConfigured() {
  return Boolean(process.env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_"));
}
