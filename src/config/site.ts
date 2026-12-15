export const siteConfig = {
  /** The live address, used for Google and shared links. No slash at the end. */
  url: "https://www.houseofbutts.com",
  name: "House of Butts",
  description:
    "Boudoir studio and brain brothel in Savannah, Georgia. Book the House of Butts for your photoshoots, brandshoots, and film.",

  // Time zone for dates shown in the admin dashboard.
  timeZone: "America/New_York",

  // Links with an empty href are hidden.
  social: {
    instagram: "https://www.instagram.com/hausofbutts/",
    tiktok: "https://www.tiktok.com/@hausofbutts",
    facebook: "",
  },

  // Butts Magazine's Substack, e.g. "https://yourname.substack.com". While this
  // is empty the Substack buttons are hidden and the magazine says "Coming soon".
  substack: "https://buttsmagazine.substack.com",
};

// Website navigation and details shown in the header and footer.
export const site = {
  tagline: "Boudoir Studio and Brain Brothel",
  location: "Savannah, Georgia",
  copyrightYear: 2026,

  nav: [
    { href: "/", label: "The House" },
    { href: "/packages", label: "Ass-Ventures" },
    { href: "/shop", label: "Shop" },
    { href: "/magazine", label: "Butts Magazine" },
    { href: "/contact", label: "Tell Us Your Idea" },
  ],
  bookCta: { href: "/book", label: "Book the House" },
} as const;

export type SocialNetwork = keyof typeof siteConfig.social;

/** The picture shown when a link to the site is shared (public/share.jpg). */
export const shareImage = {
  url: "/share.jpg",
  width: 1200,
  height: 630,
  alt: "Madame Kiki Dy and friends at the House of Butts tiki bar",
};
