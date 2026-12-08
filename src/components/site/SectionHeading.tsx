import type { ReactNode } from "react";
import styles from "./SectionHeading.module.css";

type Props = {
  eyebrow?: string;
  /** Optional index shown before the eyebrow, e.g. "01". */
  index?: string;
  children: ReactNode;
  /** A second, italic line under the heading. */
  accent?: ReactNode;
  as?: "h1" | "h2" | "h3";
  align?: "start" | "center";
  tone?: "dark" | "light";
  id?: string;
  className?: string;
};

// Editorial two-line heading: small numbered eyebrow, serif title, italic
// accent line and a short rule underneath.
export function SectionHeading({
  eyebrow,
  index,
  children,
  accent,
  as: Tag = "h2",
  align = "start",
  tone = "dark",
  id,
  className,
}: Props) {
  return (
    <header
      className={`${styles.heading} ${className ?? ""}`}
      data-align={align}
      data-tone={tone}
    >
      {eyebrow && (
        <p className={styles.eyebrow}>
          {index && <span className={styles.index}>{index} /</span>}
          {eyebrow}
        </p>
      )}
      <Tag id={id} className={styles.title}>
        {children}
        {accent && <span className={styles.accent}>{accent}</span>}
      </Tag>
      <span className={styles.rule} aria-hidden="true" />
    </header>
  );
}
