import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

// Keeps search engines out of the dashboard and checkout steps. This isn't
// what protects them; signing in does.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/auth/", "/book/confirmed", "/book/release"] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
