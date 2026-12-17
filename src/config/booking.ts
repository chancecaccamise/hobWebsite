// When the house can be booked. Every booking holds the whole house for one
// block of `blockHours`, starting on any hour between `openHour` and
// `closeHour - blockHours`, and the house stays held for `cleanupHours`
// afterwards, so bookings always have that much time between them. Times are
// in the house's own time zone.

export const bookingConfig = {
  timeZone: "America/New_York",

  /** Length of one booking, in hours. */
  blockHours: 2,
  /**
   * Time held after every booking to clean up and take a break, in hours. The
   * next booking can start once it's over. It may run past closeHour.
   */
  cleanupHours: 2,

  /** First possible start, as an hour of the day (24-hour clock). */
  openHour: 9,
  /** Every booking must end by this hour (24-hour clock). 22 = 10 PM, so the last one starts at 8 PM. */
  closeHour: 22,

  /** Days the house takes bookings: 0 = Sunday … 6 = Saturday. */
  openDays: [0, 1, 2, 3, 4, 5, 6],

  /** How far ahead a booking must start, in hours. */
  minNoticeHours: 24,
  /** How far ahead the calendar goes, in days. */
  maxAdvanceDays: 120,

  /**
   * How long a customer has to pay in Stripe Checkout before the slot is
   * released. Stripe's minimum is 30 minutes.
   */
  checkoutMinutes: 30,

  /**
   * How long a customer has to pay their invoice once a request is approved:
   * `hours`, or until `hoursBeforeStart` before the booking if that's sooner,
   * but always at least `minHours`. An admin can pick something else when
   * approving. Unpaid bookings go back on the calendar.
   */
  payment: { hours: 48, hoursBeforeStart: 24, minHours: 4 },

  currency: "usd",

  /**
   * How a booking is made:
   * - "request": the customer requests a time, which is held while an admin
   *   approves or declines it in the dashboard. Approving emails the customer
   *   an invoice; contracts are handled personally. Used while renovations are
   *   underway.
   * - "payOnline": the customer pays in Stripe Checkout and the booking is
   *   confirmed as soon as payment goes through. Needs the Stripe keys (see
   *   README → Bookings).
   *
   * Set with NEXT_PUBLIC_BOOKING_MODE, so checkout can be tested in one place
   * while another (e.g. the live site) still takes requests.
   */
  mode: (process.env.NEXT_PUBLIC_BOOKING_MODE === "payOnline" ? "payOnline" : "request") as BookingMode,
} as const;

export type BookingMode = "request" | "payOnline";

/** Whether customers pay online to book (bookingConfig.mode). */
export const payOnline = bookingConfig.mode === "payOnline";
