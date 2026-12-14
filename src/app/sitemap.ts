import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getShop } from "@/lib/products";

// The pages Google should list. Products join once they have a photo, so
// unfinished ones don't turn up in search results.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getShop();
  const pages = ["", "/packages", "/book", "/shop", "/magazine", "/contact", "/privacy", "/terms", "/cancellations"];
  return [...pages, ...products.filter((p) => p.image).map((p) => `/shop/${p.slug}`)].map((path) => ({
    url: `${siteConfig.url}${path}`,
  }));
}
