import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/site/PageHero";
import { ShopCatalog, ShopCatalogFromUrl } from "@/components/site/ShopCatalog";
import { getShop, toSummary } from "@/lib/products";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  alternates: { canonical: "/shop" },
  title: "Shop",
  description: "Calendars, prints and merch from the House of Butts in Savannah, Georgia.",
};

// Products, categories and wording all come from the admin dashboard.
export default async function ShopPage() {
  const { products, categories, settings } = await getShop();
  const catalog = { products: products.map(toSummary), categories };

  return (
    <>
      <PageHero photo="shop-banner" title={settings.heading} accent={settings.headingAccent} tone="oxblood">
        {settings.intro && <p>{settings.intro}</p>}
      </PageHero>

      <section className={styles.section}>
        <div className={styles.container}>
          {/* The category comes from ?category=…, which is only known at request time. */}
          <Suspense fallback={<ShopCatalog {...catalog} />}>
            <ShopCatalogFromUrl {...catalog} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
