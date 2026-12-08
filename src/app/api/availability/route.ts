import { addDays, parseDayKey } from "@/lib/booking-time";
import { getOpenStarts } from "@/lib/bookings";

const MAX_DAYS = 62;

/**
 * Open booking start times per day: GET /api/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Answers { days: { "2027-03-06": ["2027-03-06T14:00:00.000Z", …] } }, with
 * times only; nothing about who booked.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  if (!parseDayKey(from) || !parseDayKey(to) || to < from || addDays(from, MAX_DAYS) < to) {
    return Response.json({ error: "Pass from and to as YYYY-MM-DD, at most 62 days apart." }, { status: 400 });
  }

  try {
    const days = await getOpenStarts(from, to);
    return Response.json({ days }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Failed to load availability", err);
    return Response.json({ error: "Couldn't load availability." }, { status: 500 });
  }
}
