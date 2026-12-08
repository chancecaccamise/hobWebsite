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
