import type { ReactNode } from "react";
import { PageHero } from "./PageHero";
import inner from "@/app/(site)/inner.module.css";
import styles from "./PolicyPage.module.css";

/** Layout for the privacy, terms and cancellation pages. */
export function PolicyPage({
  title,
  accent,
  updated,
  children,
}: {
  title: string;
  accent: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageHero photo="policies-banner" title={title} accent={accent} />
      <section className={inner.section}>
        <div className={`${inner.container} ${styles.policy}`}>
          <p className={styles.updated}>Last updated {updated}</p>
          {children}
        </div>
      </section>
    </>
  );
}
