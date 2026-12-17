import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/service";

// How often one visitor can send each form. Generous for people, and tight
// enough that a script can't fill the calendar or the inbox.
const HOUR = 60 * 60;
const LIMITS = {
  booking: { max: 5, seconds: 24 * HOUR },
  contact: { max: 5, seconds: HOUR },
  newsletter: { max: 10, seconds: HOUR },
} as const;

/** Booking requests one email address can have waiting or coming up. */
const MAX_OPEN_BOOKINGS = 3;

/**
 * Whether this visitor may send the form again, counting this time. If the
 * check itself fails it says yes: losing a real customer is worse than
 * letting some spam through.
 */
export async function allowForm(form: keyof typeof LIMITS): Promise<boolean> {
  const requestHeaders = await headers();
  // Set by Vercel, which replaces anything a visitor sends. Missing locally.
  const address = requestHeaders.get("x-real-ip") ?? requestHeaders.get("x-forwarded-for")?.split(",")[0].trim();
  if (!address) return true;

  // Scrambled with a secret, so the stored value can't be traced back.
  const visitor = createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "")
    .update(address)
    .digest("hex")
    .slice(0, 32);
  const { max, seconds } = LIMITS[form];
  const { data, error } = await createServiceClient().rpc("allow_form", {
    p_key: `${form}:${visitor}`,
    p_max: max,
    p_window_seconds: seconds,
  });
  if (error) {
    console.error("Couldn't check the form limit. Has 20261216000000_form_limits.sql been run?", error.message);
    return true;
  }
  return data === true;
}

/** Whether this email address already holds as many times as one person can. */
export async function hasTooManyBookings(email: string): Promise<boolean> {
  const { count, error } = await createServiceClient()
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gt("ends_at", new Date().toISOString())
    .or(`status.in.(requested,approved),and(status.eq.pending,hold_expires_at.gt.${new Date().toISOString()})`);
  if (error) {
    console.error("Couldn't count open bookings", error.message);
    return false;
  }
  return (count ?? 0) >= MAX_OPEN_BOOKINGS;
}
