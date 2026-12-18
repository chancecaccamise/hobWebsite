import "server-only";
import { bookingConfig } from "@/config/booking";
import type { ShootPackage } from "@/config/packages";
import { requireAdmin } from "@/lib/auth";
import {
  addDays,
  bookingWindow,
  formatBlock,
  formatDay,
  formatShortDay,
  heldUntil,
  openStarts,
  parseDayKey,
  paymentDeadline,
  zonedTime,
  type BusyRange,
} from "@/lib/booking-time";
import { confirmationEmail, invoiceEmail, type InvoiceEmailKind } from "@/lib/booking-emails";
import { EmailError, emailMode, sendEmail } from "@/lib/email";
import { sendContactToFormspree } from "@/lib/formspree";
import {
  closeInvoice,
  createInvoice,
  emailInvoiceFromStripe,
  getInvoiceForEmail,
  getInvoicePayment,
  markInvoicePaidElsewhere,
} from "@/lib/invoices";
import { invoicingReady, stripe, stripeConfigured, stripeTestMode } from "@/lib/stripe";
import { stripePriceFor } from "@/lib/stripe-packages";
import { toError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * requested: waiting for an admin to approve or decline (request mode)
 * approved: invoice sent; the time is held until paymentDueAt
 * pending: holding the time while the customer pays in Stripe (payOnline mode)
 * confirmed: paid, or approved without an invoice; the time is theirs
 * declined / expired / cancelled: no longer holds the time
 */
export type BookingStatus = "requested" | "approved" | "pending" | "confirmed" | "declined" | "expired" | "cancelled";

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
  /** The latest invoice sent for it. */
  stripeInvoiceId: string | null;
  invoiceNumber: string | null;
  /** Stripe's page where the customer views and pays the invoice. */
  invoiceUrl: string | null;
  invoiceSentAt: string | null;
  paymentDueAt: string | null;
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
  stripe_invoice_id: string | null;
  invoice_number: string | null;
  invoice_url: string | null;
  invoice_sent_at: string | null;
  payment_due_at: string | null;
  paid_at: string | null;
  cancelled_at: string | null;
  refunded_at: string | null;
  approved_at: string | null;
  declined_at: string | null;
  admin_note: string | null;
  created_at: string;
};

const COLUMNS =
  "id, package_slug, package_name, starts_at, ends_at, held_until, status, name, email, phone, shoot_type, group_size, notes, amount_cents, currency, stripe_checkout_session_id, stripe_payment_intent_id, stripe_invoice_id, invoice_number, invoice_url, invoice_sent_at, payment_due_at, paid_at, cancelled_at, refunded_at, approved_at, declined_at, admin_note, created_at";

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
    stripeInvoiceId: row.stripe_invoice_id,
    invoiceNumber: row.invoice_number,
    invoiceUrl: row.invoice_url,
    invoiceSentAt: row.invoice_sent_at,
    paymentDueAt: row.payment_due_at,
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
  await releaseUnpaidBookings();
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
  pkg: ShootPackage,
  origin: string,
): Promise<string | null> {
  await releaseUnpaidBookings();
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
      line_items: [{ quantity: 1, price: await stripePriceFor(pkg) }],
      custom_text: {
        submit: {
          message: `${input.packageName}: ${when} (${bookingConfig.blockHours} hours, Savannah time).`,
        },
      },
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
  if (confirmed && (updated as unknown[] | null)?.length) return announcePaidBooking(confirmed);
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
      ? `New booking request for ${booking.packageName} (${price}). Approve or decline it in the admin dashboard under Bookings → Requests.`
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

/** Left on a booking when its confirmation couldn't be emailed, so an admin sees it. */
const NOT_EMAILED = "The payment confirmation wasn't emailed to the customer. Send it again from this page.";

/** Whether a booking is one to email a confirmation for: paid and still ahead. */
export function canEmailConfirmation(booking: Booking) {
  return booking.status === "confirmed" && booking.paidAt !== null && new Date(booking.endsAt) > new Date();
}

/** Emails the customer that they're booked. Returns what went wrong, or null. */
async function emailConfirmation(booking: Booking): Promise<string | null> {
  try {
    await sendEmail(await confirmationEmail(booking));
    return null;
  } catch (err) {
    console.error("Couldn't email a booking confirmation", booking.id, err);
    return `The confirmation wasn't emailed. ${err instanceof EmailError ? err.message : "Try sending it again."}`;
  }
}

/**
 * Tells the owner and the customer that a booking is paid, and returns it. The
 * payment counts whether or not the emails go out.
 */
async function announcePaidBooking(booking: Booking): Promise<Booking> {
  const emailing = emailMode() !== "off" && canEmailConfirmation(booking);
  const [problem] = await Promise.all([emailing ? emailConfirmation(booking) : null, notifyNewBooking(booking)]);
  if (!problem) return booking;

  const adminNote = [booking.adminNote, NOT_EMAILED].filter(Boolean).join("\n");
  // Too long a note to add to? Then it's only in the logs.
  if (adminNote.length > 2000) return booking;
  const { error } = await createServiceClient().from("bookings").update({ admin_note: adminNote }).eq("id", booking.id);
  if (error) console.error("Couldn't note a missing confirmation", booking.id, error.message);
  return error ? booking : { ...booking, adminNote };
}

/** Emails a paid customer their confirmation again. Returns what went wrong, or null. */
export async function resendConfirmation(id: string): Promise<string | null> {
  await requireAdmin();
  const booking = await getBooking(id);
  if (!booking || !canEmailConfirmation(booking)) return "Only paid bookings that are still ahead get a confirmation.";
  const problem = await emailConfirmation(booking);
  if (problem || !booking.adminNote?.includes(NOT_EMAILED)) return problem;

  const adminNote = booking.adminNote.replace(NOT_EMAILED, "").trim() || null;
  const supabase = await createClient();
  const { error } = await supabase.from("bookings").update({ admin_note: adminNote }).eq("id", id);
  if (error) console.error("Couldn't clear a note", id, error.message);
  return null;
}

// Invoices

/**
 * Records a paid invoice as a confirmed booking. Safe to call more than once
 * (Stripe's webhook and the dashboard both do). Returns the booking if this
 * call confirmed it; invoices that aren't for a booking, or aren't paid, are
 * ignored.
 */
export async function confirmInvoicePayment(invoiceId: string): Promise<Booking | null> {
  const payment = await getInvoicePayment(invoiceId);
  if (!payment?.bookingId) return null;

  const { data, error } = await createServiceClient()
    .from("bookings")
    .update({
      status: "confirmed",
      paid_at: payment.paidAt.toISOString(),
      stripe_payment_intent_id: payment.paymentIntentId,
    })
    .eq("id", payment.bookingId)
    .eq("stripe_invoice_id", invoiceId)
    .eq("status", "approved")
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw toError(error);
  if (!data) return null;
  // Only the call that actually flipped the status sends the notification.
  return announcePaidBooking(fromRow(data as Row));
}

/**
 * Puts approved bookings whose payment is overdue back on the calendar. Each
 * invoice is cancelled first, so it can't be paid once the time is free; if
 * that fails, the booking keeps its time until the next try. Runs before
 * every new booking and once a day (/api/cron/release-unpaid).
 */
export async function releaseUnpaidBookings(exceptId?: string) {
  const supabase = createServiceClient();
  let overdue = supabase
    .from("bookings")
    .select("id, stripe_invoice_id")
    .eq("status", "approved")
    .lte("payment_due_at", new Date().toISOString())
    .limit(50);
  if (exceptId) overdue = overdue.neq("id", exceptId);
  const { data, error } = await overdue;
  if (error) {
    console.error("Couldn't look for overdue bookings", error.message);
    return;
  }

  for (const row of data as { id: string; stripe_invoice_id: string }[]) {
    try {
      if ((await closeInvoice(row.stripe_invoice_id)) === "paid") {
        await confirmInvoicePayment(row.stripe_invoice_id);
        continue;
      }
      const { error: expireError } = await supabase
        .from("bookings")
        .update({ status: "expired" })
        .eq("id", row.id)
        .eq("stripe_invoice_id", row.stripe_invoice_id)
        .eq("status", "approved");
      if (expireError) throw toError(expireError);
    } catch (err) {
      console.error("Couldn't release an overdue booking", row.id, err);
    }
  }
}

// Admin. Reads use the admin's own session, so row-level security applies.

export type BookingFilter = "requests" | "awaiting" | "upcoming" | "past" | "declined" | "cancelled" | "unpaid";

/** Invoiced and not paid yet, or approved without an invoice and not marked as paid. */
const AWAITING_PAYMENT = "status.eq.approved,and(status.eq.confirmed,paid_at.is.null)";

export async function listBookings(filter: BookingFilter, page: number, pageSize: number) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const from = (page - 1) * pageSize;

  let query = supabase.from("bookings").select(COLUMNS, { count: "exact" }).range(from, from + pageSize - 1);
  if (filter === "requests") {
    query = query.eq("status", "requested").order("starts_at", { ascending: true });
  } else if (filter === "awaiting") {
    query = query.or(AWAITING_PAYMENT).order("starts_at", { ascending: true });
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
  Record<BookingFilter, number> & { thisWeek: number }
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
    count().or(AWAITING_PAYMENT),
  ]);
  for (const r of results) if (r.error) throw toError(r.error);
  const [requests, declined, upcoming, past, cancelled, unpaid, thisWeek, awaiting] = results.map(
    (r) => r.count ?? 0,
  );
  return { requests, awaiting, declined, upcoming, past, cancelled, unpaid, thisWeek };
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

/**
 * Why a time can't be used, naming what's in the way, or null if it's free.
 * `exceptId` is the booking being moved, which can't be in its own way.
 */
async function describeClash(startsAt: Date, endsAt: Date, exceptId?: string): Promise<string | null> {
  const supabase = await createClient();
  let bookings = supabase
    .from("bookings")
    .select(COLUMNS)
    .or(
      `status.in.(requested,approved,confirmed),and(status.eq.pending,hold_expires_at.gt.${new Date().toISOString()})`,
    )
    // Cleanup counts on both sides, as it does for customers.
    .lt("starts_at", heldUntil(endsAt).toISOString())
    .gt("held_until", startsAt.toISOString())
    .order("starts_at", { ascending: true });
  if (exceptId) bookings = bookings.neq("id", exceptId);
  const [taken, blocked] = await Promise.all([
    bookings,
    supabase
      .from("blocked_times")
      .select("reason")
      .lt("starts_at", endsAt.toISOString())
      .gt("ends_at", startsAt.toISOString()),
  ]);
  if (taken.error) throw toError(taken.error);
  if (blocked.error) throw toError(blocked.error);

  if (taken.data.length > 0) {
    const list = (taken.data as Row[])
      .map((b) => `${b.name} on ${formatShortDay(b.starts_at)}, ${formatBlock(b.starts_at, b.ends_at)}`)
      .join("; ");
    return `That's too close to another booking (${list}). Leave ${bookingConfig.cleanupHours} hours between bookings to clean up.`;
  }
  if (blocked.data.length > 0) {
    const reason = (blocked.data as { reason: string | null }[])[0].reason;
    return `You've blocked off that time${reason ? ` (${reason})` : ""}. Unblock it first, or pick another time.`;
  }
  return null;
}

const TIME_TAKEN = "Someone just took that time. Pick another one.";

/**
 * Adds a booking arranged outside the website, e.g. an elopement. It starts
 * as a request, holding its time, so it's approved and invoiced like any
 * other. Opening hours and notice don't apply; clashes do.
 */
export async function addBookingByHand(input: NewBooking): Promise<{ id: string } | { problem: string }> {
  await requireAdmin();
  await releaseUnpaidBookings();
  const clash = await describeClash(input.startsAt, input.endsAt);
  if (clash) return { problem: clash };

  // The database checks again, in case someone books it in the meantime.
  const { data: id, error } = await createServiceClient().rpc("create_booking", bookingArgs(input, "requested", null));
  if (error) throw toError(error);
  return id ? { id: id as string } : { problem: TIME_TAKEN };
}

/** Whether a booking can still be moved to another time. */
export function canMove(booking: Booking) {
  return ["requested", "approved", "confirmed"].includes(booking.status) && new Date(booking.endsAt) > new Date();
}

/**
 * Moves a booking to another time, keeping its status and any payment. An
 * unpaid invoice names the old time, so it's replaced with a new one. Returns
 * whether it moved, whether the customer was emailed, and anything the admin
 * should know.
 */
export async function moveBooking(
  id: string,
  startsAt: Date,
  endsAt: Date,
): Promise<{ moved: boolean; emailed?: boolean; problem: string | null }> {
  await requireAdmin();
  const booking = await getBooking(id);
  if (!booking || !canMove(booking)) {
    return { moved: false, problem: "This booking can't be moved any more. Reload the page to see why." };
  }
  if (
    new Date(booking.startsAt).getTime() === startsAt.getTime() &&
    new Date(booking.endsAt).getTime() === endsAt.getTime()
  ) {
    return { moved: false, problem: "That's the time it already has." };
  }

  await releaseUnpaidBookings(id);
  const clash = await describeClash(startsAt, endsAt, id);
  if (clash) return { moved: false, problem: clash };

  // Admins can't change times in the database themselves, so the server does
  // it for them, after the checks above.
  const supabase = createServiceClient();
  const { error: lapsedError } = await supabase
    .from("bookings")
    .update({ status: "expired" })
    .eq("status", "pending")
    .lte("hold_expires_at", new Date().toISOString());
  if (lapsedError) throw toError(lapsedError);

  const { data, error } = await supabase
    .from("bookings")
    .update({
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      held_until: heldUntil(endsAt).toISOString(),
    })
    .eq("id", id)
    // Only if nobody has changed the booking in the meantime.
    .eq("status", booking.status)
    .eq("starts_at", booking.startsAt)
    .select("id");
  if (error?.code === EXCLUSION_VIOLATION) return { moved: false, problem: TIME_TAKEN };
  if (error) throw toError(error);
  if (!data.length) {
    return { moved: false, problem: "This booking just changed, so it wasn't moved. Reload the page to see it." };
  }

  if (booking.status !== "approved" || booking.amountCents === null) return { moved: true, problem: null };
  try {
    const problem = await sendBookingInvoice(id, { amountCents: booking.amountCents, message: null, note: null });
    return { moved: true, emailed: !problem, problem };
  } catch (err) {
    console.error("Moved a booking but couldn't replace its invoice", id, err);
    return { moved: true, problem: "Its invoice may still show the old time, so send a new one below." };
  }
}

/** Whether an invoice can be sent for a booking, the first or a new one. */
export function canInvoice(booking: Booking) {
  const open =
    booking.status === "requested" ||
    booking.status === "approved" ||
    // Wasn't paid in time: a new invoice brings it back if the time is still free.
    (booking.status === "expired" && booking.stripeInvoiceId !== null);
  return open && new Date(booking.startsAt) > new Date();
}

export type InvoiceInput = {
  amountCents: number;
  /** Hours to pay, or undefined for the usual deadline. */
  hours?: number;
  message: string | null;
  note: string | null;
};

/**
 * Approves a request by emailing the customer an invoice, and holds the time
 * until it's due. Also replaces an invoice already sent: the old one is
 * cancelled. Returns what went wrong, or null.
 */
export async function sendBookingInvoice(id: string, input: InvoiceInput): Promise<string | null> {
  await requireAdmin();
  if (!invoicingReady()) return "Invoices aren't set up yet. See README → Invoices.";
  const booking = await getBooking(id);
  if (!booking || !canInvoice(booking)) return "This booking can't be invoiced any more. Reload the page to see why.";

  if (booking.stripeInvoiceId && (await closeInvoice(booking.stripeInvoiceId)) === "paid") {
    await confirmInvoicePayment(booking.stripeInvoiceId);
    return "The customer has just paid the last invoice, so no new one was sent.";
  }

  const dueAt = paymentDeadline(booking.startsAt, input.hours);
  const invoice = await createInvoice({ ...booking, ...input, bookingId: booking.id, dueAt });

  // Only if nobody has changed the booking in the meantime.
  const supabase = await createClient();
  let update = supabase
    .from("bookings")
    .update({
      status: "approved",
      approved_at: booking.approvedAt ?? new Date().toISOString(),
      amount_cents: input.amountCents,
      stripe_invoice_id: invoice.id,
      invoice_number: invoice.number,
      invoice_url: invoice.url,
      invoice_sent_at: null,
      payment_due_at: dueAt.toISOString(),
      ...(input.note && { admin_note: input.note }),
    })
    .eq("id", id)
    .eq("status", booking.status);
  update = booking.stripeInvoiceId
    ? update.eq("stripe_invoice_id", booking.stripeInvoiceId)
    : update.is("stripe_invoice_id", null);
  const { data, error } = await update.select("id");
  if (error || !data?.length) {
    // Never emailed, so the customer doesn't know about it.
    await closeInvoice(invoice.id);
    if (error?.code === EXCLUSION_VIOLATION) return "Someone else has booked that time since, so no invoice was sent.";
    if (error) throw toError(error);
    return "Someone else just changed this booking, so no invoice was sent. Reload the page to see it.";
  }

  return emailBookingInvoice(id, booking.stripeInvoiceId ? "replaced" : "approved");
}

/** Emails the customer their unpaid invoice again. Returns what went wrong, or null. */
export async function resendInvoice(id: string): Promise<string | null> {
  return emailBookingInvoice(id, "reminder");
}

/**
 * Emails the customer their current invoice and records that it was sent.
 * Returns what went wrong, or null.
 */
async function emailBookingInvoice(id: string, kind: InvoiceEmailKind): Promise<string | null> {
  await requireAdmin();
  const booking = await getBooking(id);
  if (booking?.status !== "approved" || !booking.stripeInvoiceId) return "There's no unpaid invoice to send.";
  const { stripeInvoiceId, invoiceUrl, amountCents, paymentDueAt } = booking;

  try {
    if (emailMode() !== "off" && invoiceUrl && amountCents !== null && paymentDueAt) {
      const { paid, message, pdf } = await getInvoiceForEmail(stripeInvoiceId);
      if (paid) {
        await confirmInvoicePayment(stripeInvoiceId);
        return "The customer has just paid, so the invoice wasn't emailed.";
      }
      await sendEmail(
        await invoiceEmail({
          ...booking,
          // If the first email never went out, this is the first they hear of it.
          kind: kind === "reminder" && !booking.invoiceSentAt ? "approved" : kind,
          amountCents,
          paymentDueAt,
          invoiceUrl,
          message,
          pdf,
        }),
      );
    } else if (stripeTestMode()) {
      return "The test invoice is ready, but nobody was emailed: email isn't set up yet. See README → Customer emails.";
    } else {
      await emailInvoiceFromStripe(stripeInvoiceId);
    }
  } catch (err) {
    console.error("Couldn't email an invoice", stripeInvoiceId, err);
    const why = err instanceof EmailError ? err.message : "Try sending it again.";
    return `The invoice is ready, but it wasn't emailed. ${why} You can also send the customer its link.`;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ invoice_sent_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "approved");
  if (error) throw toError(error);
  return null;
}

/**
 * Checks an unpaid booking's invoice with Stripe, in case the webhook missed
 * the payment, and returns the booking as it is now.
 */
export async function checkInvoice(booking: Booking): Promise<Booking> {
  if (booking.status !== "approved" || !booking.stripeInvoiceId) return booking;
  try {
    // Not read again from the database: while rendering a page, Next.js would
    // answer with the booking as it was before.
    return (await confirmInvoicePayment(booking.stripeInvoiceId)) ?? booking;
  } catch (err) {
    console.error("Couldn't check an invoice with Stripe", booking.stripeInvoiceId, err);
    return booking;
  }
}

/**
 * Checks every unpaid invoice with Stripe, so lists show payments the webhook
 * missed. Call it before reading bookings. If Stripe can't be reached, the
 * lists show what we last knew.
 */
export async function checkUnpaidInvoices() {
  await requireAdmin();
  if (!stripeConfigured()) return;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select("stripe_invoice_id")
    .eq("status", "approved")
    .order("payment_due_at", { ascending: true })
    .limit(50);
  if (error) throw toError(error);

  const results = await Promise.allSettled(
    (data as { stripe_invoice_id: string }[]).map((row) => confirmInvoicePayment(row.stripe_invoice_id)),
  );
  for (const result of results) {
    if (result.status === "rejected") console.error("Couldn't check an invoice with Stripe", result.reason);
  }
}

/** Approves a request without an invoice: the time is theirs. The customer isn't emailed. */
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

/**
 * Cancels an approved or confirmed booking. An unpaid invoice is cancelled
 * too; a payment is refunded in full if asked.
 */
export async function cancelBooking(id: string, refund: boolean, note: string | null) {
  await requireAdmin();
  const booking = await getBooking(id);
  if (!booking || (booking.status !== "confirmed" && booking.status !== "approved")) return;

  if (booking.status === "approved" && booking.stripeInvoiceId) {
    if ((await closeInvoice(booking.stripeInvoiceId)) === "paid") {
      // Paid just now: show that, and let the admin decide about a refund.
      await confirmInvoicePayment(booking.stripeInvoiceId);
      return;
    }
  }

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
    .eq("status", booking.status);
  if (error) throw toError(error);
}

/**
 * Records a payment taken outside Stripe, or undoes that. For an invoiced
 * booking the invoice is marked as paid too, which can't be undone.
 */
export async function setBookingPaid(id: string, paid: boolean) {
  await requireAdmin();
  const booking = await getBooking(id);
  if (booking?.stripeInvoiceId) {
    if (!paid || booking.status !== "approved") return;
    await markInvoicePaidElsewhere(booking.stripeInvoiceId);
    await confirmInvoicePayment(booking.stripeInvoiceId);
    return;
  }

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

/** Approved and confirmed bookings and open requests that overlap a time range, for warning before blocking it. */
export async function activeBookingsBetween(startsAt: Date, endsAt: Date) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(COLUMNS)
    .in("status", ["confirmed", "approved", "requested"])
    .lt("starts_at", endsAt.toISOString())
    .gt("ends_at", startsAt.toISOString());
  if (error) throw toError(error);
  return (data as Row[]).map(fromRow);
}
