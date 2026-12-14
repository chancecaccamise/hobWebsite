import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { shareImage, site, siteConfig } from "@/config/site";
import "./globals.css";

const serifFont = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const bodyFont = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  // What shows when a link is shared. Pages fill in their own title.
  openGraph: { siteName: siteConfig.name, type: "website", locale: "en_US", images: [shareImage] },
  twitter: { card: "summary_large_image" },
  title: {
    default: `${siteConfig.name} — ${site.tagline}`,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: "#1c140d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${serifFont.variable} ${bodyFont.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
