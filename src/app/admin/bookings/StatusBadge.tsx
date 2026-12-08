import type { Booking } from "@/lib/bookings";
import styles from "../admin.module.css";

type BadgeBooking = Pick<Booking, "status" | "refundedAt" | "endsAt" | "paidAt">;

function describe(booking: BadgeBooking): { label: string; tone: string } {
  const past = new Date(booking.endsAt) < new Date();
  switch (booking.status) {
    case "requested":
      return { label: "Awaiting approval", tone: "attention" };
    case "pending":
      return { label: "Checking out", tone: "attention" };
    case "confirmed":
      if (!booking.paidAt) return { label: past ? "Done · not paid" : "Approved · not paid", tone: "attention" };
      return { label: past ? "Done" : "Paid", tone: "good" };
    case "declined":
      return { label: "Declined", tone: "bad" };
    case "cancelled":
      return { label: booking.refundedAt ? "Refunded" : "Cancelled", tone: "bad" };
    case "expired":
      return { label: "Abandoned", tone: "neutral" };
  }
}

export function BookingStatusBadge({ booking }: { booking: BadgeBooking }) {
  const { label, tone } = describe(booking);
  return (
    <span className={styles.badge} data-tone={tone}>
      {label}
    </span>
  );
}
