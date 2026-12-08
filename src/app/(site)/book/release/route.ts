import { NextResponse } from "next/server";
import { findPackage } from "@/config/packages";
import { releaseBooking } from "@/lib/bookings";

/**
 * Where Stripe Checkout's "back" link lands: frees the held slot, then returns
 * the customer to the booking form with their package still chosen.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const bookingId = url.searchParams.get("booking");
  const pkg = findPackage(url.searchParams.get("package"));

  if (bookingId) {
    try {
      await releaseBooking(bookingId);
    } catch (err) {
      // The hold lapses on its own; don't strand the customer on an error.
      console.error("Failed to release booking hold", bookingId, err);
    }
  }

  const back = new URL("/book", url.origin);
  if (pkg) back.searchParams.set("package", pkg.slug);
  back.searchParams.set("checkout", "cancelled");
  return NextResponse.redirect(back, { status: 303 });
}
