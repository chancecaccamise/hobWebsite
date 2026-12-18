"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { findPackage } from "@/config/packages";
import { requireAdmin } from "@/lib/auth";
import { addDays, formatBlock, formatShortDay, parseDayKey, zonedTime } from "@/lib/booking-time";
import {
  activeBookingsBetween,
  addBlockedTime,
  addBookingByHand,
  approveBooking,
  cancelBooking,
  declineBooking,
  deleteBlockedTime,
  moveBooking,
  resendConfirmation,
  resendInvoice,
  sendBookingInvoice,
  setBookingPaid,
} from "@/lib/bookings";
import { MAX_BOOKING_HOURS } from "./hours";

// Each lib function checks admin access itself before writing.

const noteFrom = (formData: FormData) => String(formData.get("note") ?? "").trim().slice(0, 2000) || null;

export async function approve(id: string, formData: FormData) {
  await approveBooking(id, noteFrom(formData));
  refresh();
}

export type InvoiceState = { status: "idle" | "error" | "success"; message: string };

const MAX_AMOUNT = 100_000;
const MAX_HOURS = 7 * 24;
const BAD_AMOUNT = "Enter an amount of at least $1, like 500 or 499.50.";

/** Cents from a typed amount like "$1,500", or null if it isn't one. */
function centsFrom(formData: FormData) {
  const typed = String(formData.get("amount") ?? "").replace(/[$,\s]/g, "");
  const amount = /^\d+(\.\d{1,2})?$/.test(typed) ? Number(typed) : 0;
  return amount >= 1 && amount <= MAX_AMOUNT ? Math.round(amount * 100) : null;
}

/** The chosen date, start and length (see WhenFields), or what's wrong with them. */
function timeFrom(formData: FormData): { startsAt: Date; endsAt: Date } | { problem: string } {
  const day = parseDayKey(String(formData.get("date") ?? ""));
  if (!day) return { problem: "Pick a date." };
  const hour = Number(formData.get("hour") || NaN);
  const hours = Number(formData.get("hours") || NaN);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return { problem: "Pick a start time." };
  if (!Number.isInteger(hours) || hours < 1 || hours > MAX_BOOKING_HOURS) return { problem: "Pick a length." };
  if (hour + hours > 24) return { problem: "A booking has to end by midnight." };
  const startsAt = zonedTime(day.year, day.month, day.day, hour);
  if (startsAt <= new Date()) return { problem: "That time has already passed." };
  return { startsAt, endsAt: new Date(startsAt.getTime() + hours * 60 * 60 * 1000) };
}

export type CreateState = { status: "idle" | "error"; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Adds a booking arranged outside the website, then opens it. */
export async function createByHand(_prev: CreateState, formData: FormData): Promise<CreateState> {
  await requireAdmin();
  const fail = (message: string): CreateState => ({ status: "error", message });
  const field = (name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

  // Add-ons come after a colon; the booking's name already includes them.
  const pkg = findPackage(field("package", 200).split(":")[0]);
  if (!pkg) return fail("Pick a package.");
  const title = field("title", 200);
  if (!title) return fail("Give the booking a name.");
  const amountCents = centsFrom(formData);
  if (field("amount", 50) && amountCents === null) return fail(`${BAD_AMOUNT} Or leave it empty for now.`);
  const time = timeFrom(formData);
  if ("problem" in time) return fail(time.problem);
  const name = field("name", 200);
  if (!name) return fail("Add the customer's name.");
  const email = field("email", 300).toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return fail("Add a valid email address.");

  let result: Awaited<ReturnType<typeof addBookingByHand>>;
  try {
    result = await addBookingByHand({
      packageSlug: pkg.slug,
      packageName: title,
      startsAt: time.startsAt,
      endsAt: time.endsAt,
      name,
      email,
      phone: field("phone", 40) || null,
      shootType: field("shootType", 100) || null,
      groupSize: field("groupSize", 50) || null,
      notes: field("notes", 5000) || null,
      amountCents,
    });
  } catch (err) {
    console.error("Failed to add a booking by hand", err);
    return fail("The booking couldn't be added. Try again in a moment.");
  }
  if ("problem" in result) return fail(result.problem);
  redirect(`/admin/bookings/${result.id}`);
}

export type MoveState = { status: "idle" | "error" | "success"; message: string };

export async function move(id: string, _prev: MoveState, formData: FormData): Promise<MoveState> {
  await requireAdmin();
  const time = timeFrom(formData);
  if ("problem" in time) return { status: "error", message: time.problem };

  let result: Awaited<ReturnType<typeof moveBooking>>;
  try {
    result = await moveBooking(id, time.startsAt, time.endsAt);
  } catch (err) {
    console.error("Failed to move booking", id, err);
    return { status: "error", message: "The booking couldn't be moved. Try again in a moment." };
  }
  refresh();
  if (!result.moved) return { status: "error", message: result.problem ?? "" };
  if (result.problem) return { status: "error", message: `The booking was moved. ${result.problem}` };
  const when = `${formatShortDay(time.startsAt)}, ${formatBlock(time.startsAt.toISOString(), time.endsAt.toISOString())}`;
  return { status: "success", message: `Moved to ${when}. ${result.emailed ? "The customer was emailed a new invoice." : "Let the customer know."}` };
}

/** Emails the customer an invoice, which also approves a request. */
export async function sendInvoice(id: string, _prev: InvoiceState, formData: FormData): Promise<InvoiceState> {
  await requireAdmin();
  const amountCents = centsFrom(formData);
  if (amountCents === null) return { status: "error", message: BAD_AMOUNT };
  const hours = Number(formData.get("hours") || 0);
  if (!Number.isInteger(hours) || hours < 0 || hours > MAX_HOURS) {
    return { status: "error", message: "Pick how long the customer has to pay." };
  }

  let problem: string | null;
  try {
    problem = await sendBookingInvoice(id, {
      amountCents,
      hours: hours || undefined,
      message: String(formData.get("message") ?? "").trim().slice(0, 500) || null,
      note: noteFrom(formData),
    });
  } catch (err) {
    console.error("Failed to send an invoice for booking", id, err);
    problem = "The invoice couldn't be sent. Try again in a moment.";
  }
  refresh();
  return problem ? { status: "error", message: problem } : { status: "success", message: "" };
}

export async function emailInvoiceAgain(id: string): Promise<InvoiceState> {
  const problem = await resendInvoice(id);
  refresh();
  return problem ? { status: "error", message: problem } : { status: "success", message: "Invoice emailed." };
}

export async function emailConfirmationAgain(id: string): Promise<InvoiceState> {
  const problem = await resendConfirmation(id);
  refresh();
  return problem ? { status: "error", message: problem } : { status: "success", message: "Confirmation emailed." };
}

export async function decline(id: string, formData: FormData) {
  await declineBooking(id, noteFrom(formData));
  refresh();
}

export async function cancel(id: string, formData: FormData) {
  const refund = formData.get("refund") === "on";
  await cancelBooking(id, refund, noteFrom(formData));
  refresh();
}

export async function markPaid(id: string, paid: boolean) {
  await setBookingPaid(id, paid);
  refresh();
}

export type BlockState = { status: "idle" | "error" | "success"; message: string };

export async function blockTime(_prev: BlockState, formData: FormData): Promise<BlockState> {
  await requireAdmin();
  const day = parseDayKey(String(formData.get("date") ?? ""));
  if (!day) return { status: "error", message: "Pick a date." };

  const allDay = formData.get("allDay") === "on";
  const from = Number(formData.get("from"));
  const to = Number(formData.get("to"));
  if (!allDay && !(Number.isInteger(from) && Number.isInteger(to) && from >= 0 && to <= 24 && to > from)) {
    return { status: "error", message: "The end time has to be after the start time." };
  }

  const next = parseDayKey(addDays(String(formData.get("date")), 1))!;
  const startsAt = zonedTime(day.year, day.month, day.day, allDay ? 0 : from);
  const endsAt = allDay ? zonedTime(next.year, next.month, next.day, 0) : zonedTime(day.year, day.month, day.day, to);
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 200) || null;

  const clashes = await activeBookingsBetween(startsAt, endsAt);
  if (clashes.length > 0) {
    const list = clashes
      .map((b) => `${b.name} on ${formatShortDay(b.startsAt)}, ${formatBlock(b.startsAt, b.endsAt)}`)
      .join("; ");
    return {
      status: "error",
      message: `That overlaps a booking or request (${list}). Cancel or decline it first, or block different hours.`,
    };
  }

  await addBlockedTime(startsAt, endsAt, reason);
  refresh();
  return { status: "success", message: "Blocked. Customers can't book those hours." };
}

export async function unblock(id: string) {
  await deleteBlockedTime(id);
  refresh();
}
