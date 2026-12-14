// The full house rules and legal wording, shown at the bottom of every page.
// The short version on the packages and booking pages is in packages.ts.

export const legalNotice = (year: number) =>
  `© ${year} House of Butts LLC. All rights reserved. House of Butts™ and Butts Mag™ are trademarks of House of Butts LLC.`;

export const fullRules: { title: string; text: string; note?: string }[] = [
  {
    title: "Private Residence, Daytime Only",
    text: "House of Butts is a private, occupied residence available strictly as a daytime production location. No overnight stays, lodging, events, or public walk-ins are permitted.",
  },
  {
    title: "Production Insurance (COI)",
    text: "All commercial, brand, and film productions must provide a valid Certificate of Insurance (COI) prior to load-in with at least $1,000,000 per occurrence / $2,000,000 aggregate Commercial General Liability, Third-Party Property Damage, and an Additional Insured endorsement naming House of Butts LLC and the property owner(s).",
    note: "Small solo/editorial shoots without a production policy may qualify for a signed liability waiver and refundable security deposit.",
  },
  {
    title: "Savannah Permits & Neighbors",
    text: "All crew, staging, and equipment must stay strictly within the approved property footprint. Street parking, sidewalk gear, or amplified exterior sound requires advance approval and a City of Savannah Film Permit. Productions may also be required to distribute two-block neighbor notifications prior to shoot day.",
  },
  {
    title: "Handle With Care",
    text: "Our sets feature scarce, irreplaceable antiques and archival pieces. Moving furniture or rigging requires prior approval, and clients are liable for any damage beyond normal wear and tear.",
  },
];
