import { bookingConfig } from "@/config/booking";

// Booking times live in the house's time zone (bookingConfig.timeZone), no
// matter where the visitor is. Days are "YYYY-MM-DD" keys in that zone; slot
// starts are ISO instants. Used on the server to work out availability and
// check a chosen slot, and in the browser to label them.

const { timeZone, blockHours, payment, cleanupHours, openHour, closeHour, openDays, minNoticeHours, maxAdvanceDays } =
  bookingConfig;
const HOUR = 60 * 60 * 1000;

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  weekday: "short",
  hourCycle: "h23",
});
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type ZonedParts = {
  year: number;
  month: number; // 1–12
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number; // 0 = Sunday
};

/** Wall-clock parts of an instant in the house's time zone. */
export function zonedParts(date: Date): ZonedParts {
  const parts = partsFormat.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    second: Number(get("second")),
    weekday: WEEKDAYS.indexOf(get("weekday")),
  };
}

function offsetMs(date: Date) {
  const p = zonedParts(date);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wall - Math.floor(date.getTime() / 1000) * 1000;
}

/** The instant a wall-clock time in the house's time zone happens. */
export function zonedTime(year: number, month: number, day: number, hour = 0): Date {
  const wall = Date.UTC(year, month - 1, day, hour);
  let time = wall - offsetMs(new Date(wall));
  // Second pass in case the first guess landed across a DST change.
  const corrected = wall - offsetMs(new Date(time));
  if (corrected !== time) time = corrected;
  return new Date(time);
}

export function dayKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseDayKey(key: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return { year, month, day };
}

/** Today's day key in the house's time zone. */
export function todayKey(now = new Date()) {
  const p = zonedParts(now);
  return dayKey(p.year, p.month, p.day);
}

/** The day key `days` after `key`. */
export function addDays(key: string, days: number) {
  const d = parseDayKey(key)!;
  const date = new Date(Date.UTC(d.year, d.month - 1, d.day + days));
  return dayKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** The first and last days someone can book, as day keys. */
export function bookingWindow(now = new Date()) {
  const first = new Date(now.getTime() + minNoticeHours * HOUR);
  const last = new Date(now.getTime() + maxAdvanceDays * 24 * HOUR);
  const f = zonedParts(first);
  const l = zonedParts(last);
  return { first: dayKey(f.year, f.month, f.day), last: dayKey(l.year, l.month, l.day) };
}

/** Every start the opening hours allow on a day, before checking what's taken. */
function candidateStarts(key: string): Date[] {
  const d = parseDayKey(key);
  if (!d) return [];
  const weekday = new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
  if (!(openDays as readonly number[]).includes(weekday)) return [];
  const starts: Date[] = [];
  for (let hour = openHour; hour + blockHours <= closeHour; hour++) {
    starts.push(zonedTime(d.year, d.month, d.day, hour));
  }
  return starts;
}

/**
 * Something already on the calendar. For a booking, endsAt includes its
 * cleanup time; for a blocked time it's just the blocked hours.
 */
export type BusyRange = { startsAt: string; endsAt: string; kind: "booking" | "blocked" };

/**
 * Whether a booking starting at `start` would clash. Against other bookings,
 * both sides' cleanup time counts, so there's always a gap between them.
 * Against blocked times only the booking itself counts.
 */
function overlapsBusy(start: Date, busy: BusyRange[]) {
  const s = start.getTime();
  const end = s + blockHours * HOUR;
  const heldUntil = end + cleanupHours * HOUR;
  return busy.some((b) => {
    const e = b.kind === "booking" ? heldUntil : end;
    return new Date(b.startsAt).getTime() < e && new Date(b.endsAt).getTime() > s;
  });
}

/** When the house is free again after a booking ending at `end`. */
export function heldUntil(end: Date) {
  return new Date(end.getTime() + cleanupHours * HOUR);
}

function withinNotice(start: Date, now: Date) {
  const t = start.getTime();
  return t >= now.getTime() + minNoticeHours * HOUR && t <= now.getTime() + maxAdvanceDays * 24 * HOUR;
}

/**
 * Open start times for each day from `fromKey` to `toKey` (inclusive), given
 * what's already taken. Days with nothing open are left out.
 */
export function openStarts(fromKey: string, toKey: string, busy: BusyRange[], now = new Date()) {
  const days: Record<string, string[]> = {};
  for (let key = fromKey; key <= toKey; key = addDays(key, 1)) {
    const starts = candidateStarts(key)
      .filter((start) => withinNotice(start, now) && !overlapsBusy(start, busy))
      .map((start) => start.toISOString());
    if (starts.length > 0) days[key] = starts;
  }
  return days;
}

/**
 * Whether `start` is a start time the opening hours and notice rules allow
 * (not whether it's free). Returns the block's end if so.
 */
export function checkStart(start: Date, now = new Date()): Date | null {
  if (Number.isNaN(start.getTime()) || !withinNotice(start, now)) return null;
  const p = zonedParts(start);
  const allowed = candidateStarts(dayKey(p.year, p.month, p.day));
  if (!allowed.some((s) => s.getTime() === start.getTime())) return null;
  return new Date(start.getTime() + blockHours * HOUR);
}

/**
 * When an invoice sent now has to be paid: after `hours` if given, otherwise
 * by the usual rule (bookingConfig.payment). Never later than the start.
 */
export function paymentDeadline(startsAt: string | Date, hours?: number, now = new Date()) {
  const start = new Date(startsAt).getTime();
  const usual = Math.max(
    Math.min(now.getTime() + payment.hours * HOUR, start - payment.hoursBeforeStart * HOUR),
    now.getTime() + payment.minHours * HOUR,
  );
  return new Date(Math.min(hours ? now.getTime() + hours * HOUR : usual, start));
}

// Labels, always in the house's time zone.

const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const shortDayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const zoneFormat = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" });

/** e.g. "1:00 PM" */
export function formatTime(iso: string | Date) {
  return timeFormat.format(new Date(iso));
}

/** e.g. "1:00 PM – 5:00 PM" for a block starting at `startIso`. */
export function formatBlock(startIso: string, endIso?: string) {
  const end = endIso ?? new Date(new Date(startIso).getTime() + blockHours * HOUR).toISOString();
  return `${formatTime(startIso)} – ${formatTime(end)}`;
}

/** e.g. "Saturday, March 6, 2027" */
export function formatDay(iso: string | Date) {
  return dayFormat.format(new Date(iso));
}

/** e.g. "Sat, Mar 6, 2027" */
export function formatShortDay(iso: string | Date) {
  return shortDayFormat.format(new Date(iso));
}

/** e.g. "Sat, Mar 6, 2027, 3:15 PM EST" */
export function formatDeadline(iso: string | Date) {
  return `${formatShortDay(iso)}, ${formatTime(iso)} ${zoneName(iso)}`;
}

/** e.g. "EST" or "EDT", for the date given. */
export function zoneName(iso: string | Date) {
  return zoneFormat.formatToParts(new Date(iso)).find((p) => p.type === "timeZoneName")?.value ?? "";
}

/** A day key's date at noon, for labelling a calendar day. */
export function dayKeyToDate(key: string) {
  const d = parseDayKey(key)!;
  return zonedTime(d.year, d.month, d.day, 12);
}
