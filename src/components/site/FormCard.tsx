import type { ReactNode } from "react";
import { Wordmark } from "./Wordmark";
import styles from "./FormCard.module.css";

type Props = {
  eyebrow: string;
  title: ReactNode;
  accent?: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
};

// A framed paper card for forms, like a calling card: hairline mount, heart
// ornament set into the top edge, and a short serif heading.
export function FormCard({ eyebrow, title, accent, intro, children }: Props) {
  return (
    <div className={styles.card}>
      <span className={styles.ornament} aria-hidden="true">
        <Wordmark variant="heart" tone="dark" width={26} alt="" />
      </span>
      <header className={styles.head}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 className={styles.title}>
          {title}
          {accent && <em> {accent}</em>}
        </h2>
        {intro && <p className={styles.intro}>{intro}</p>}
      </header>
      {children}
    </div>
  );
}
