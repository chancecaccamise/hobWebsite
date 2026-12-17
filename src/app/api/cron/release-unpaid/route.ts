import { releaseUnpaidBookings } from "@/lib/bookings";

/**
 * Cancels overdue invoices and frees their times. Vercel calls this once a
 * day (see vercel.json) with CRON_SECRET; nobody else can.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  await releaseUnpaidBookings();
  return Response.json({ done: true });
}
