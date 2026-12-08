"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { addDays, formatBlock, formatShortDay, parseDayKey, zonedTime } from "@/lib/booking-time";
import {
  activeBookingsBetween,
  addBlockedTime,
  approveBooking,
  cancelBooking,
  declineBooking,
  deleteBlockedTime,
  setBookingPaid,
} from "@/lib/bookings";

// Each lib function checks admin access itself before writing.

const noteFrom = (formData: FormData) => String(formData.get("note") ?? "").trim().slice(0, 2000) || null;

export async function approve(id: string, formData: FormData) {
  await approveBooking(id, noteFrom(formData));
  refresh();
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
