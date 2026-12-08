import { Fragment } from "react";
import { Wordmark } from "./Wordmark";
import styles from "./Marquee.module.css";

// A looping band of words. The list is rendered twice so the loop is seamless;
// the copy is hidden from screen readers.
export function Marquee({ items, label }: { items: string[]; label: string }) {
  const row = (hidden: boolean) => (
    <div className={styles.row} aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <Fragment key={item}>
          <span className={styles.item}>{item}</span>
          <Wordmark variant="heart" tone="dark" width={16} alt="" className={styles.sep} />
        </Fragment>
      ))}
    </div>
  );

  return (
    <section className={styles.marquee} aria-label={label}>
      <div className={styles.track}>
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}
