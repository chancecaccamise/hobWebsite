import "server-only";
import { bookingConfig } from "@/config/booking";
import { requireAdmin } from "@/lib/auth";
import {
  addDays,
  bookingWindow,
  formatBlock,
  formatDay,
  heldUntil,
  openStarts,
  parseDayKey,
  zonedTime,
  type BusyRange,
} from "@/lib/booking-time";
import { sendContactToFormspree } from "@/lib/formspree";
import { stripe } from "@/lib/stripe";
import { toError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * requested: waiting for an admin to approve or decline (request mode)
 * pending: holding the time while the customer pays in Stripe (payOnline mode)
 * confirmed: approved or paid; the time is theirs
 * declined / expired / cancelled: no longer holds the time
 */
export type BookingStatus = "requested" | "pending" | "confirmed" | "declined" | "expired" | "cancelled";

export type Booking = {
  id: string;
  packageSlug: string;
  packageName: string;
  startsAt: string;
  endsAt: string;
  /** When the house is free again: endsAt plus cleanup time. */
  heldUntil: string;
  status: BookingStatus;
  name: string;
  email: string;
  phone: string | null;
  shootType: string | null;
  groupSize: string | null;
  notes: string | null;
  /** Null when the package had no price yet. */
  amountCents: number | null;
  currency: string;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  approvedAt: string | null;
  declinedAt: string | null;
  adminNote: string | null;
  createdAt: string;
};

type Row = {
  id: string;
  package_slug: string;
  package_name: string;
  starts_at: string;
  ends_at: string;
  held_until: string;
  status: BookingStatus;
  name: string;
  email: string;
  phone: string | null;
  shoot_type: string | null;
  group_size: string | null;
  notes: string | null;
  amount_cents: number | null;
  currency: string;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  paid_at: string | null;
  cancelled_at: string | null;
  refunded_at: string | null;
  approved_at: string | null;
  declined_at: string | null;
  admin_note: string | null;
  created_at: string;
};

const COLUMNS =
  "id, package_slug, package_name, starts_at, ends_at, held_until, status, name, email, phone, shoot_type, group_size, notes, amount_cents, currency, stripe_checkout_session_id, stripe_payment_intent_id, paid_at, cancelled_at, refunded_at, approved_at, declined_at, admin_note, created_at";

function fromRow(row: Row): Booking {
  return {
    id: row.id,
    packageSlug: row.package_slug,
    packageName: row.package_name,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    heldUntil: row.held_until,
    status: row.status,
    name: row.name,
    email: row.email,
    phone: row.phone,
    shootType: row.shoot_type,
    groupSize: row.group_size,
    notes: row.notes,
    amountCents: row.amount_cents,
    currency: row.currency,
    stripeCheckoutSessionId: row.stripe_checkout_session_id,
    stripePaymentIntentId: row.stripe_payment_intent_id,
    paidAt: row.paid_at,
    cancelledAt: row.cancelled_at,
    refundedAt: row.refunded_at,
    approvedAt: row.approved_at,
    declinedAt: row.declined_at,
    adminNote: row.admin_note,
    createdAt: row.created_at,
  };
}

const MINUTE = 60 * 1000;
const EXCLUSION_VIOLATION = "23P01";
const INVALID_UUID = "22P02";
const RANGE_NOT_SATISFIABLE = "PGRST103";

/** e.g. "$450", or "To be confirmed" for a booking made before its package had a price. */
export function formatAmount(cents: number | null, currency: string = bookingConfig.currency) {
  if (cents === null) return "To be confirmed";
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

// Availability (public)

/**
 * Open start times per day between two day keys, limited to the bookable
 * window. Only times leave the server, never who booked them.
 */
export async function getOpenStarts(fromKey: string, toKey: string) {
  const window = bookingWindow();
  const from = fromKey < window.first ? window.first : fromKey;
  const to = toKey > window.last ? window.last : toKey;
  if (from > to) return {};

  const start = parseDayKey(from)!;
  const end = parseDayKey(addDays(to, 1))!;
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("busy_times", {
    range_start: zonedTime(start.year, start.month, start.day).toISOString(),
    range_end: zonedTime(end.year, end.month, end.day).toISOString(),
  });
  if (error) throw toError(error);

  // Bookings come back with their cleanup time included.
  const busy: BusyRange[] = ((data ?? []) as { starts_at: string; ends_at: string; kind: BusyRange["kind"] }[]).map(
    (r) => ({ startsAt: r.starts_at, endsAt: r.ends_at, kind: r.kind }),
  );
  return openStarts(from, to, busy);
}

// Checkout (public)

export type NewBooking = {
  packageSlug: string;
  packageName: string;
  startsAt: Date;
  endsAt: Date;
  name: string;
  email: string;
  phone: string | null;
  shootType: string | null;
  groupSize: string | null;
  notes: string | null;
  amountCents: number | null;
};

function bookingArgs(input: NewBooking, status: "requested" | "pending", holdExpires: Date | null) {
  return {
    p_package_slug: input.packageSlug,
    p_package_name: input.packageName,
    p_starts_at: input.startsAt.toISOString(),
    p_ends_at: input.endsAt.toISOString(),
    p_held_until: heldUntil(input.endsAt).toISOString(),
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone,
    p_shoot_type: input.shootType,
    p_group_size: input.groupSize,
    p_notes: input.notes,
    p_amount_cents: input.amountCents,
    p_currency: bookingConfig.currency,
    p_status: status,
    p_hold_expires_at: holdExpires?.toISOString() ?? null,
  };
}

/**
 * Requests the time (request mode): it's held for the customer until an admin
 * approves or declines it. Returns the booking, or null if the time was taken
 * in the meantime.
 */
export async function requestBooking(input: NewBooking): Promise<Booking | null> {
  const supabase = createServiceClient();
  const { data: bookingId, error } = await supabase.rpc("create_booking", bookingArgs(input, "requested", null));
  if (error) throw toError(error);
  if (!bookingId) return null;

  const { data, error: loadError } = await supabase.from("bookings").select(COLUMNS).eq("id", bookingId).single();
  if (loadError) throw toError(loadError);
  const booking = fromRow(data as Row);
  await notifyNewBooking(booking);
  return booking;
}

/**
 * Holds the slot and opens a Stripe Checkout session for it. Returns the
 * Checkout URL, or null if the slot was taken in the meantime.
 */
export async function createCheckout(
  input: NewBooking & { amountCents: number },
  origin: string,
): Promise<string | null> {
  const supabase = createServiceClient();
  // One extra minute so Stripe's 30-minute minimum is met however long the
  // request takes to arrive.
  const checkoutExpires = new Date(Date.now() + (bookingConfig.checkoutMinutes + 1) * MINUTE);
  // The hold outlasts the session so a payment finished in the last second
  // can't lose its slot; Stripe's "expired" event releases it sooner.
  const holdExpires = new Date(checkoutExpires.getTime() + 60 * MINUTE);

  const { data: bookingId, error } = await supabase.rpc(
    "create_booking",
    bookingArgs(input, "pending", holdExpires),
  );
  if (error) throw toError(error);
  if (!bookingId) return null;
  const id = bookingId as string;

  const when = `${formatDay(input.startsAt)}, ${formatBlock(input.startsAt.toISOString(), input.endsAt.toISOString())}`;
  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      allowed_payment_method_types: ["card"],
      customer_email: input.email,
      client_reference_id: id,
      metadata: { booking_id: id },
      payment_intent_data: {
        description: `${input.packageName} · ${when}`,
        metadata: { booking_id: id },
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: bookingConfig.currency,
            unit_amount: input.amountCents,
            product_data: {
              name: `House of Butts · ${input.packageName}`,
              description: `${when} (${bookingConfig.blockHours} hours, Savannah time)`,
            },
          },
        },
      ],
      expires_at: Math.floor(checkoutExpires.getTime() / 1000),
      success_url: `${origin}/book/confirmed?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/book/release?booking=${id}&package=${encodeURIComponent(input.packageSlug)}`,
    });

    const { error: saveError } = await supabase
      .from("bookings")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", id);
    if (saveError) throw toError(saveError);

    if (!session.url) throw new Error("Stripe returned a Checkout session without a URL.");
    return session.url;
  } catch (err) {
    await expireHold(id);
    throw err;
  }
}

async function expireHold(id: string) {
  const { error } = await createServiceClient()
    .from("bookings")
    .update({ status: "expired" })
    .eq("id", id)
    .eq("status", "pending");
  if (error) console.error("Failed to release booking hold", id, error);
}

/**
 * The customer backed out of Stripe Checkout: close the session and free the
 * slot straight away. Only touches unpaid holds.
 */
export async function releaseBooking(id: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("id, status, stripe_checkout_session_id")
    .eq("id", id)
    .maybeSingle();
  if (error?.code === INVALID_UUID) return;
  if (error) throw toError(error);
  const row = data as { id: string; status: BookingStatus; stripe_checkout_session_id: string | null } | null;
  if (!row || row.status !== "pending") return;

  if (row.stripe_checkout_session_id) {
    try {
      const session = await stripe().checkout.sessions.retrieve(row.stripe_checkout_session_id);
      // Paid after all (e.g. a second tab): keep it and record the payment.
      if (session.payment_status === "paid") {
        await confirmCheckoutSession(session.id);
        return;
      }
      if (session.status === "open") await stripe().checkout.sessions.expire(session.id);
    } catch (err) {
      console.error("Could not expire Stripe Checkout session", row.stripe_checkout_session_id, err);
      return; // Leave the hold; it lapses on its own.
    }
  }
  await expireHold(id);
}

/** Stripe says the Checkout session expired unpaid: free the slot. */
export async function releaseCheckoutSession(sessionId: string) {
  const { error } = await createServiceClient()
    .from("bookings")
    .update({ status: "expired" })
    .eq("stripe_checkout_session_id", sessionId)
    .eq("status", "pending");
  if (error) throw toError(error);
}

/**
 * Records a paid Checkout session as a confirmed booking. Safe to call more
 * than once (the webhook and the confirmation page both do). Returns the
 * booking, or null if the session isn't one of ours or isn't paid yet.
 */
export async function confirmCheckoutSession(sessionId: string): Promise<Booking | null> {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  const bookingId = session.client_reference_id ?? session.metadata?.booking_id;
  if (!bookingId) return null;

  const supabase = createServiceClient();
  const load = async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select(COLUMNS)
      .eq("id", bookingId)
      .eq("stripe_checkout_session_id", session.id)
      .maybeSingle();
    if (error) throw toError(error);
    return data ? fromRow(data as Row) : null;
  };

  const booking = await load();
  if (!booking || session.payment_status !== "paid") return booking;
  if (booking.status === "confirmed" || booking.status === "cancelled") return booking;

  const paymentIntent =
    typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;

  const { data: updated, error } = await supabase
    .from("bookings")
    .update({
      status: "confirmed",
      paid_at: new Date().toISOString(),
      stripe_payment_intent_id: paymentIntent,
    })
    .eq("id", booking.id)
    .in("status", ["pending", "expired"])
    .select("id");

  if (error?.code === EXCLUSION_VIOLATION) {
    // The hold had lapsed and someone else booked the slot before this
    // payment came through. Refund rather than double-book.
    await refundUnplaceable(booking, paymentIntent);
    return load();
  }
  if (error) throw toError(error);

  const confirmed = await load();
  // Only the call that actually flipped the status sends the notification.
  if (confirmed && (updated as unknown[] | null)?.length) await notifyNewBooking(confirmed);
  return confirmed;
}

async function refundUnplaceable(booking: Booking, paymentIntent: string | null) {
  if (paymentIntent) {
    await stripe().refunds.create({ payment_intent: paymentIntent, metadata: { booking_id: booking.id } });
  }
  const now = new Date().toISOString();
  const { error } = await createServiceClient()
    .from("bookings")
    .update({
      status: "cancelled",
      paid_at: now,
      cancelled_at: now,
      refunded_at: paymentIntent ? now : null,
      stripe_payment_intent_id: paymentIntent,
      admin_note: "Paid after the hold lapsed and the slot had been taken. Refunded automatically.",
    })
    .eq("id", booking.id);
  if (error) throw toError(error);
}

async function notifyNewBooking(booking: Booking) {
  const when = `${formatDay(booking.startsAt)}, ${formatBlock(booking.startsAt, booking.endsAt)}`;
  const price = booking.amountCents === null ? "price to be confirmed" : formatAmount(booking.amountCents, booking.currency);
  const headline =
    booking.status === "requested"
      ? `New booking request for ${booking.packageName} (${price}). Approve or decline it in the admin dashboard under Bookings → Requests, then send the contract and invoice.`
      : `${booking.packageName} is booked and paid (${price}).`;
  try {
    await sendContactToFormspree({
      name: booking.name,
      email: booking.email,
      phone: booking.phone,
      subject: `${booking.status === "requested" ? "Booking request" : "New booking"}: ${booking.packageName}, ${when}`,
      inquiryType: "booking",
      message: [
        headline,
        `When: ${when}`,
        `Shoot type: ${booking.shootType || "Not specified"}`,
        `Group size: ${booking.groupSize || "Not specified"}`,
        "",
        booking.notes || "(No notes)",
      ].join("\n"),
    });
  } catch (err) {
    // The booking stands either way; it's in the admin dashboard.
    console.error("Failed to send booking notification", booking.id, err);
  }
}

// Admin. Reads use the admin's own session, so row-level security applies.

export type BookingFilter = "requests" | "upcoming" | "past" | "declined" | "cancelled" | "unpaid";

export async function listBookings(filter: BookingFilter, page: number, pageSize: number) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const from = (page - 1) * pageSize;

  let query = supabase.from("bookings").select(COLUMNS, { count: "exact" }).range(from, from + pageSize - 1);
  if (filter === "requests") {
    query = query.eq("status", "requested").order("starts_at", { ascending: true });
  } else if (filter === "declined") {
    query = query.eq("status", "declined").order("starts_at", { ascending: false });
  } else if (filter === "upcoming") {
    query = query.eq("status", "confirmed").gte("ends_at", now).order("starts_at", { ascending: true });
  } else if (filter === "past") {
    query = query.eq("status", "confirmed").lt("ends_at", now).order("starts_at", { ascending: false });
  } else if (filter === "cancelled") {
    query = query.eq("status", "cancelled").order("starts_at", { ascending: false });
  } else {
    query = query.in("status", ["pending", "expired"]).order("created_at", { ascending: false });
  }

  const { data, count, error } = await query;
  if (error?.code === RANGE_NOT_SATISFIABLE) return { bookings: [], total: 0 };
  if (error) throw toError(error);
  return { bookings: (data as Row[]).map(fromRow), total: count ?? 0 };
}

export async function getBookingCounts(): Promise<
  Record<BookingFilter, number> & { thisWeek: number; awaitingPayment: number }
> {
  const supabase = await createClient();
  const now = new Date();
  const weekOut = new Date(now.getTime() + 7 * 24 * 60 * MINUTE).toISOString();
  const count = () => supabase.from("bookings").select("id", { count: "exact", head: true });

  const results = await Promise.all([
    count().eq("status", "requested"),
    count().eq("status", "declined"),
    count().eq("status", "confirmed").gte("ends_at", now.toISOString()),
    count().eq("status", "confirmed").lt("ends_at", now.toISOString()),
    count().eq("status", "cancelled"),
    count().in("status", ["pending", "expired"]),
    count().eq("status", "confirmed").gte("ends_at", now.toISOString()).lt("starts_at", weekOut),
    count().eq("status", "confirmed").is("paid_at", null),
  ]);
  for (const r of results) if (r.error) throw toError(r.error);
  const [requests, declined, upcoming, past, cancelled, unpaid, thisWeek, awaitingPayment] = results.map(
    (r) => r.count ?? 0,
  );
  return { requests, declined, upcoming, past, cancelled, unpaid, thisWeek, awaitingPayment };
}

/** How many requests are waiting, for the sidebar badge. */
export async function countBookingRequests() {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("status", "requested");
  if (error) throw toError(error);
  return count ?? 0;
}

/** Approves a request: the time is theirs. The customer isn't emailed. */
export async function approveBooking(id: string, note: string | null) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ status: "confirmed", approved_at: new Date().toISOString(), ...(note && { admin_note: note }) })
    .eq("id", id)
    .eq("status", "requested");
  if (error) throw toError(error);
}

/** Declines a request and frees its time. The customer isn't emailed. */
export async function declineBooking(id: string, note: string | null) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ status: "declined", declined_at: new Date().toISOString(), ...(note && { admin_note: note }) })
    .eq("id", id)
    .eq("status", "requested");
  if (error) throw toError(error);
}

export async function getBooking(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("bookings").select(COLUMNS).eq("id", id).maybeSingle();
  if (error?.code === INVALID_UUID) return null;
  if (error) throw toError(error);
  return data ? fromRow(data as Row) : null;
}

/** Cancels a confirmed booking, refunding the payment in full if asked. */
export async function cancelBooking(id: string, refund: boolean, note: string | null) {
  await requireAdmin();
  const booking = await getBooking(id);
  if (!booking || booking.status !== "confirmed") return;

  let refundedAt: string | null = null;
  if (refund && booking.stripePaymentIntentId) {
    await stripe().refunds.create({
      payment_intent: booking.stripePaymentIntentId,
      metadata: { booking_id: booking.id },
    });
    refundedAt = new Date().toISOString();
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      refunded_at: refundedAt,
      admin_note: note,
    })
    .eq("id", id)
    .eq("status", "confirmed");
  if (error) throw toError(error);
}

/** Records a payment taken outside Stripe, or undoes that. */
export async function setBookingPaid(id: string, paid: boolean) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ paid_at: paid ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("status", "confirmed")
    .is("stripe_payment_intent_id", null);
  if (error) throw toError(error);
}

export type BlockedTime = { id: string; startsAt: string; endsAt: string; reason: string | null };

export async function listBlockedTimes(): Promise<BlockedTime[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("blocked_times")
    .select("id, starts_at, ends_at, reason")
    .gte("ends_at", new Date().toISOString())
    .order("starts_at", { ascending: true });
  if (error) throw toError(error);
  return (data as { id: string; starts_at: string; ends_at: string; reason: string | null }[]).map((r) => ({
    id: r.id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    reason: r.reason,
  }));
}

export async function addBlockedTime(startsAt: Date, endsAt: Date, reason: string | null) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("blocked_times").insert({
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    reason,
  });
  if (error) throw toError(error);
}

export async function deleteBlockedTime(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("blocked_times").delete().eq("id", id);
  if (error) throw toError(error);
}

/** Confirmed bookings and open requests that overlap a time range, for warning before blocking it. */
export async function activeBookingsBetween(startsAt: Date, endsAt: Date) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(COLUMNS)
    .in("status", ["confirmed", "requested"])
    .lt("starts_at", endsAt.toISOString())
    .gt("ends_at", startsAt.toISOString());
  if (error) throw toError(error);
  return (data as Row[]).map(fromRow);
}
