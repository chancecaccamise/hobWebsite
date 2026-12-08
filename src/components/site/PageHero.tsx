import type { ReactNode } from "react";
import styles from "./PageHero.module.css";

type Props = {
  eyebrow: string;
  title: ReactNode;
  accent?: ReactNode;
  children?: ReactNode;
  tone?: "teak" | "oxblood" | "navy";
  /** Extra room at the bottom for a card that overlaps the band. */
  overlap?: boolean;
};

// Dark title band at the top of inner pages; the fixed header sits over it.
export function PageHero({ eyebrow, title, accent, children, tone = "teak", overlap }: Props) {
  return (
    <section className={styles.hero} data-tone={tone} data-overlap={overlap || undefined}>
      <div className={styles.inner}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.title}>
          {title}
          {accent && <span className={styles.accent}>{accent}</span>}
        </h1>
        {children && <div className={styles.body}>{children}</div>}
      </div>
    </section>
  );
}
