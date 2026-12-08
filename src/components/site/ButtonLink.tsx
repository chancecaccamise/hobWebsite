import Link from "next/link";
import type { ComponentProps } from "react";
import styles from "./ButtonLink.module.css";

type Props = ComponentProps<typeof Link> & {
  variant?: "solid" | "outline" | "text";
  tone?: "dark" | "light";
};

export function ButtonLink({ variant = "solid", tone = "dark", className, children, ...props }: Props) {
  return (
    <Link
      {...props}
      className={`${styles.button} ${className ?? ""}`}
      data-variant={variant}
      data-tone={tone}
    >
      <span>{children}</span>
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
    </Link>
  );
}

/** Same look for a <button>, e.g. form submits. */
export const buttonClass = styles.button;
