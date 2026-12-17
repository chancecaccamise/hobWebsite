import { bookingConfig } from "./booking";

// "Choose Your Ass-Venture" packages. This is the one place prices are set:
// checkout keeps the matching Stripe products up to date (see
// src/lib/stripe-packages.ts). Prices are whole US dollars for one booking
// block (bookingConfig.blockHours). A null price shows "Pricing soon", and
// that package can't be paid for online until it has one. Slugs are used in
// links (/book?package=crescent-moon), in Stripe and on each booking, so keep
// them stable once the site is live.

export type ShootPackage = {
  slug: string;
  /** Small line above the name. */
  tier?: string;
  name: string;
  description?: string;
  includes: string[];
  /** The customer picks exactly one of these when booking. */
  addOns?: string[];
  /** What the customer brings, for the approval email. A full sentence. */
  bring?: string;
  /** Whole dollars, e.g. 450. */
  price: number | null;
  cta: string;
  badge?: string;
  /** False for packages arranged personally: they link to the contact page. */
  bookOnline: boolean;
  /** For those: what the contact form opens on (see IdeaForm). */
  contactTopic?: ContactTopic;
  /** Shown in place of the price when there isn't a set one. */
  priceNote?: string;
};

export type ContactTopic = "elopement" | "bespoke";

export const packages: ShootPackage[] = [
  {
    slug: "crescent-moon",
    tier: "★ Start here",
    name: "The Crescent Moon",
    description:
      "We give you the floor and access to three sets. You bring your photographer, style your shoot, and sing the praises of House of Butts.",
    includes: [],
    bring: "You get the floor and access to three sets. Bring your photographer and your styling.",
    price: 500,
    cta: "Book The Crescent Moon",
    bookOnline: true,
  },
  {
    slug: "double-cheek",
    tier: "Show a little more",
    name: "The Double Cheek",
    description: "Everything in The Crescent Moon, plus one add-on of your choice:",
    includes: [],
    addOns: ["Hair and makeup", "Creative direction", "Photography and six edited photos"],
    price: 750,
    cta: "Book The Double Cheek",
    bookOnline: true,
  },
  {
    slug: "full-moon",
    tier: "Give me it all",
    name: "The Full Moon",
    description: "Everything above, plus:",
    includes: [
      "Hair and makeup",
      "Wardrobe",
      "Styling",
      "Two outfits",
      "Three sets",
      "12 edited photos",
      "Printed calendar",
    ],
    price: 1250,
    cta: "Book The Full Moon",
    badge: "Best value",
    bookOnline: true,
  },
  {
    slug: "opium-bed-elopement",
    name: "Opium Bed Elopements",
    includes: [
      "Bespoke ceremony",
      "Photoshoot",
      "12 edited photos",
      "Commemorative calendar",
      "Framed copy of run-of-ceremony",
    ],
    price: 1500,
    cta: "Plan your elopement",
    bookOnline: false,
    contactTopic: "elopement",
  },
  {
    slug: "bespoke",
    name: "Bespoke Requests",
    description:
      "Don’t see your fantasy above? Bring us a half-baked mood board—or nothing at all—and we’ll help you build a set, concept, shot list, story, and more.",
    includes: [],
    price: null,
    priceNote: "Priced to fit your idea",
    cta: "Tell us what you’re after",
    bookOnline: false,
    contactTopic: "bespoke",
  },
];

/** What the house offers and asks, shown under the packages. */
export const houseFacts = [
  "Historic Savannah duplex",
  "3 distinct shootable bedrooms, curated period sets & private Tiki Garden",
  "Full glam/prep area",
  "4 off-street parking spaces for crew & gear",
];
/** Shown with the rules, before booking, and once a booking is made. */
export const insuranceNote =
  "Commercial shoots require a Certificate of Insurance (COI) with 1M/2M liability & Additional Insured endorsement. We’ll email you to collect it after you book.";
export const houseRules = [
  "Private occupied residence",
  "Daytime production bookings only (no overnight stays or public walk-ins)",
  insuranceNote,
];

export function findPackage(slug: string | null | undefined) {
  return packages.find((p) => p.slug === slug);
}

/** Where a package's button goes. */
export function packageHref(pkg: ShootPackage) {
  if (pkg.bookOnline) return `/book?package=${pkg.slug}`;
  return pkg.contactTopic ? `/contact?about=${pkg.contactTopic}` : "/contact";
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

/** e.g. "$500 · 2 hrs" */
export function formatRate(pkg: ShootPackage) {
  if (pkg.price === null) return pkg.priceNote ?? "Pricing soon";
  return `${formatPrice(pkg.price)} · ${bookingConfig.blockHours} hrs`;
}

/** What booking this package costs, in cents, or null if it has no price yet. */
export function bookingPriceCents(pkg: ShootPackage) {
  return pkg.price ? Math.round(pkg.price * 100) : null;
}
