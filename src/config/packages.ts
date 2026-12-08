import { bookingConfig } from "./booking";

// "Choose Your Butt-Venture" packages. Prices are whole US dollars for one
// booking block (bookingConfig.blockHours). A null price shows "Pricing soon"
// on the site, and that package can't be booked online until it has one.
// Slugs are used in booking links (/book?package=main-cheek) and stored on
// each booking, so keep them stable once the site is live.

export type Rate = {
  label?: string;
  /** Whole dollars, e.g. 450. */
  price: number | null;
};

export type ShootPackage = {
  slug: string;
  tier: string;
  name: string;
  title: string;
  description: string;
  includes: string[];
  rates: Rate[];
  cta: string;
  badge?: string;
  kind: "package" | "add-on" | "limited";
};

export const packages: ShootPackage[] = [
  {
    slug: "main-cheek",
    tier: "★ Start here",
    name: "The Main Cheek",
    title: "The Opium Bedroom",
    description:
      "One room, one legendary bed. The only opium bed in the US available to shoot on.",
    includes: ["Exclusive use of the Opium Bedroom"],
    rates: [{ price: null }],
    cta: "Book The Main Cheek",
    kind: "package",
  },
  {
    slug: "double-cheek",
    tier: "Show a little more",
    name: "The Double Cheek",
    title: "Add a Second Room",
    description:
      "Everything in The Main Cheek, plus a second bedroom for a whole new mood.",
    includes: ["Opium Bedroom + your choice of one more bedroom"],
    rates: [{ price: null }],
    cta: "Book The Double Cheek",
    kind: "package",
  },
  {
    slug: "whole-cheek",
    tier: "Give me it all",
    name: "The Whole Cheek",
    title: "All-Inclusive",
    badge: "Best value",
    description:
      "Every bedroom plus the Shipwrecked Tiki Bar + Garden. Change looks, change moods, tell the whole story.",
    includes: ["All 3 bedrooms + the Tiki Bar & Garden"],
    rates: [{ price: null }],
    cta: "Book The Whole Cheek",
    kind: "package",
  },
  {
    slug: "garden-variety",
    tier: "Add a booty",
    name: "The Garden Variety",
    title: "The Shipwrecked Tiki Bar & Garden Access Only",
    description: "A standalone booking or an add-on to any package above.",
    includes: [],
    rates: [
      { label: "Standalone", price: null },
      { label: "Add-on", price: null },
    ],
    cta: "Book the Tiki Bar & Garden",
    kind: "add-on",
  },
  {
    slug: "renovation-shoot",
    tier: "Dare I derriere? For a limited time",
    name: "The Renovation Shoot",
    title: "Through Spring 2027",
    description:
      "While we finish the house, book a shoot in our work-in-progress at a promotional price.",
    includes: ["Limited availability while renovations continue"],
    rates: [{ price: null }],
    cta: "Book the Renovation Shoot",
    kind: "limited",
  },
];

export function findPackage(slug: string | null | undefined) {
  return packages.find((p) => p.slug === slug);
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/** e.g. "$450", or "$450.50" for amounts with cents. */
export function formatPrice(amount: number) {
  return Number.isInteger(amount)
    ? dollars.format(amount)
    : amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function formatRate(rate: Rate) {
  const price =
    rate.price === null ? "Pricing soon" : `${formatPrice(rate.price)} · ${bookingConfig.blockHours} hrs`;
  return rate.label ? `${rate.label}: ${price}` : price;
}

/**
 * What one online booking of this package costs, in cents, or null if it can't
 * be booked online yet. The Garden Variety's standalone rate applies; its
 * add-on rate is for adding it to another package.
 */
export function bookingPriceCents(pkg: ShootPackage) {
  const rate = pkg.rates.find((r) => r.label !== "Add-on");
  return rate?.price ? Math.round(rate.price * 100) : null;
}
