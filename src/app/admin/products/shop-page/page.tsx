import { Suspense } from "react";
import { getShopSettings } from "@/lib/products";
import { ExternalLinkIcon } from "../../_components/icons";
import { SetupNotice } from "../SetupNotice";
import { ShopPageForm } from "./ShopPageForm";
import styles from "../../admin.module.css";

export default function ShopPageSettings() {
  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Shop page</h1>
          <p className={styles.subtitle}>The wording around your products.</p>
        </div>
        <a href="/shop" target="_blank" rel="noopener" className={styles.outlineButton}>
          <ExternalLinkIcon />
          View shop
        </a>
      </header>
      <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const settings = await getShopSettings();
  if (!settings) return <SetupNotice />;
  return (
    <section className={`${styles.card} ${styles.formCard}`}>
      <ShopPageForm settings={settings} />
    </section>
  );
}
