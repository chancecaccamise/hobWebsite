export const siteConfig = {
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
};

// Website navigation and details shown in the header and footer.
export const site = {
  tagline: "Boudoir Studio and Brain Brothel",
  location: "Savannah, Georgia",
  copyrightYear: 2026,

  nav: [
    { href: "/", label: "The House" },
    { href: "/packages", label: "Butt-Ventures" },
    { href: "/shop", label: "Shop" },
    { href: "/magazine", label: "Butts Magazine" },
    { href: "/contact", label: "Tell Us Your Idea" },
  ],
  bookCta: { href: "/book", label: "Book the House" },
} as const;

export type SocialNetwork = keyof typeof siteConfig.social;
