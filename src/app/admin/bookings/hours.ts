/** The hours of a day for a select: 0 and 24 are both midnight. */
export const HOURS = Array.from({ length: 25 }, (_, h) => ({
  value: h,
  label: h === 0 || h === 24 ? "Midnight" : h === 12 ? "Noon" : `${h % 12} ${h < 12 ? "AM" : "PM"}`,
}));

/** The longest booking an admin can make, in hours. */
export const MAX_BOOKING_HOURS = 12;

export const LENGTHS = Array.from({ length: MAX_BOOKING_HOURS }, (_, i) => ({
  value: i + 1,
  label: i === 0 ? "1 hour" : `${i + 1} hours`,
}));
