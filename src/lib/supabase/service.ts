import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Supabase client with the secret key, for server code that acts on behalf
 * of the site rather than a signed-in user: placing booking holds and
 * recording Stripe payments. It bypasses row-level security, so never use it
 * to serve data back to a visitor without filtering it first.
 */
export function createServiceClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set. See README → Bookings.");
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
