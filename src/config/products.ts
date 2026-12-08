import type { StaticImageData } from "next/image";
import type { PhotoTone } from "@/components/site/Photo";

// Merch shown in the shop (/shop). These are PLACEHOLDERS: names, prices and
// copy are stand-ins for the design until the real products are pulled in
// from Stripe. Keep the shape: each product will map to a Stripe Product (by
// `slug`, stored in the Stripe product's metadata) and its options to Prices.
//
// Prices are whole US dollars; null shows "Price soon". Products without real
// photos show a labelled placeholder (see Photo).

export type ProductCategory = "calendars" | "apparel" | "prints" | "accessories";

export const categories: { value: ProductCategory; label: string }[] = [
  { value: "calendars", label: "Calendars" },
  { value: "apparel", label: "Apparel" },
  { value: "prints", label: "Prints" },
  { value: "accessories", label: "Accessories" },
];

export type ProductImage = {
  /** What the shot is, shown on the placeholder and used as alt text. */
  label: string;
  src?: StaticImageData;
  alt?: string;
};

export type Product = {
  /** Stable id used in the URL (/shop/<slug>) and to match the Stripe product. */
  slug: string;
  name: string;
  category: ProductCategory;
  price: number | null;
  /** One line under the name. */
  tagline: string;
  description: string[];
  details: string[];
  /** e.g. sizes. Each value will map to its own Stripe Price. */
  option?: { name: string; values: string[] };
  badge?: "New" | "Limited" | "Bestseller";
  soldOut?: boolean;
  /** Placeholder colour until there are photos. */
  tone: PhotoTone;
  images: ProductImage[];
};

export const products: Product[] = [
  {
    slug: "2027-house-of-butts-calendar",
    name: "The 2027 House of Butts Calendar",
    category: "calendars",
    price: 35,
    tagline: "Twelve months of cheek.",
    description: [
      "A full year of the house at its most deranged: the opium bed, the tiki bar, the pink Frigidaire and the people brave enough to pose with them.",
      "Hang it in the office. Watch the meetings get shorter.",
    ],
    details: ["11 × 17 in, wall-hanging", "Heavyweight matte paper", "Printed in the USA", "Ships flat in a rigid mailer"],
    badge: "New",
    tone: "mustard",
    images: [
      { label: "Calendar cover" },
      { label: "Calendar spread: January" },
      { label: "Calendar on the wall" },
    ],
  },
  {
    slug: "renovation-calendar",
    name: "The Renovation Calendar",
    category: "calendars",
    price: 30,
    tagline: "Mid-reno chaos, month by month.",
    description: [
      "Shot while the walls were still coming down. Drop cloths, ladders and absolutely no shame.",
      "A limited run to celebrate the house before it's finished.",
    ],
    details: ["11 × 17 in, wall-hanging", "Limited run", "Printed in the USA"],
    badge: "Limited",
    tone: "oxblood",
    images: [{ label: "Renovation calendar cover" }, { label: "Renovation calendar spread" }],
  },
  {
    slug: "desk-calendar",
    name: "The Pocket Cheek Desk Calendar",
    category: "calendars",
    price: 20,
    tagline: "A little cheek for your desk.",
    description: ["All twelve months on an easel stand, sized for the corner of your desk and the edge of HR's patience."],
    details: ["5 × 7 in easel stand", "Spiral bound", "Printed in the USA"],
    tone: "navy",
    images: [{ label: "Desk calendar on a desk" }],
  },
  {
    slug: "house-of-butts-crewneck",
    name: "House of Butts Crewneck",
    category: "apparel",
    price: 55,
    tagline: "The lettering, embroidered.",
    description: ["A heavyweight crewneck with the House of Butts lettering embroidered across the chest. Cosy enough for the opium bed."],
    details: ["Heavyweight cotton fleece", "Embroidered lettering", "Unisex fit", "Machine wash cold"],
    option: { name: "Size", values: ["S", "M", "L", "XL", "XXL"] },
    badge: "Bestseller",
    tone: "teak",
    images: [{ label: "Crewneck, front" }, { label: "Crewneck, detail" }],
  },
  {
    slug: "brain-brothel-tee",
    name: "Brain Brothel Tee",
    category: "apparel",
    price: 35,
    tagline: "For the thinkers and the drinkers.",
    description: ["A soft, boxy tee for card-carrying members of the Brain Brothel."],
    details: ["100% cotton", "Screen printed", "Boxy unisex fit"],
    option: { name: "Size", values: ["S", "M", "L", "XL", "XXL"] },
    tone: "pink",
    images: [{ label: "Tee, front" }, { label: "Tee, back" }],
  },
  {
    slug: "opium-bed-art-print",
    name: "Opium Bed Art Print",
    category: "prints",
    price: 40,
    tagline: "The bed, for your wall.",
    description: ["A giclée print of the only opium bed in the US you can shoot on. Every carved dragon, every tassel."],
    details: ["Archival giclée print", "Unframed, ships rolled", "Signed on the back"],
    option: { name: "Size", values: ["8 × 10 in", "11 × 14 in", "18 × 24 in"] },
    tone: "mustard",
    images: [{ label: "Opium bed print" }, { label: "Print, framed on a wall" }],
  },
  {
    slug: "tiki-bar-print",
    name: "Shipwrecked Tiki Bar Print",
    category: "prints",
    price: 40,
    tagline: "Pink Frigidaire not included.",
    description: ["The Shipwrecked Tiki Bar & Garden in all its glory, printed to hang anywhere that needs a cocktail."],
    details: ["Archival giclée print", "Unframed, ships rolled"],
    option: { name: "Size", values: ["8 × 10 in", "11 × 14 in", "18 × 24 in"] },
    tone: "tiki",
    images: [{ label: "Tiki bar print" }],
  },
  {
    slug: "heart-tote",
    name: "Heart Logo Tote",
    category: "accessories",
    price: 25,
    tagline: "Carry your cheek with pride.",
    description: ["A sturdy canvas tote with the House of Butts heart. Fits a calendar, a bottle and a change of look."],
    details: ["Heavy cotton canvas", "15 × 16 in with gusset", "Screen printed"],
    tone: "oxblood",
    images: [{ label: "Tote bag" }],
  },
  {
    slug: "enamel-pin",
    name: "Cheeky Enamel Pin",
    category: "accessories",
    price: 12,
    tagline: "Small, gold, and a little rude.",
    description: ["A hard enamel pin of the heart logo in gold. Pin it to your crewneck and start conversations."],
    details: ["1.25 in hard enamel", "Gold plating", "Double rubber clutch"],
    tone: "navy",
    images: [{ label: "Enamel pin" }],
  },
  {
    slug: "tiki-coasters",
    name: "Tiki Bar Coaster Set",
    category: "accessories",
    price: 18,
    tagline: "Four coasters from the Shipwrecked Tiki Bar.",
    description: ["Set of four cork-backed coasters with art from around the tiki bar."],
    details: ["Set of 4", "Cork backed", "4 in square"],
    soldOut: true,
    tone: "tiki",
    images: [{ label: "Coaster set" }],
  },
];

export function findProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function categoryLabel(category: ProductCategory) {
  return categories.find((c) => c.value === category)?.label ?? category;
}

/**
 * Other products to suggest on a product page: the same category first, then
 * the rest, skipping anything sold out.
 */
export function relatedProducts(product: Product, count = 4) {
  const others = products.filter((p) => p.slug !== product.slug && !p.soldOut);
  const same = others.filter((p) => p.category === product.category);
  const rest = others.filter((p) => p.category !== product.category);
  return [...same, ...rest].slice(0, count);
}
