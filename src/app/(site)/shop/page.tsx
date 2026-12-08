import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/site/PageHero";
import { ShopCatalog, ShopCatalogFromUrl } from "@/components/site/ShopCatalog";
import styles from "../inner.module.css";

export const metadata: Metadata = {
  title: "Shop",
  description: "Calendars, prints and merch from the House of Butts in Savannah, Georgia.",
};

export default function ShopPage() {
  return (
    <>
      <PageHero title="Take a little cheek" accent="home with you.">
        <p>
          Calendars, prints and merch from the house. The shop is still getting dressed: online
          checkout opens soon.
        </p>
      </PageHero>

      <section className={styles.section}>
        <div className={styles.container}>
          {/* The category comes from ?category=…, which is only known at request time. */}
          <Suspense fallback={<ShopCatalog />}>
            <ShopCatalogFromUrl />
          </Suspense>
        </div>
      </section>
    </>
  );
}
