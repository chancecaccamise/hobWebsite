import Image from "next/image";
import type { ReactNode } from "react";
import buttWall from "@/assets/butt-wall.jpg";
import styles from "./PageHero.module.css";

type Props = {
  title: ReactNode;
  accent?: ReactNode;
  children?: ReactNode;
  tone?: "teak" | "oxblood" | "navy";
  /** Extra room at the bottom for a card that overlaps the band. */
  overlap?: boolean;
};

// Title band at the top of inner pages: the butt wall under a wash of the tone's
// color. The fixed header sits over it.
export function PageHero({ title, accent, children, tone = "teak", overlap }: Props) {
  return (
    <section className={styles.hero} data-tone={tone} data-overlap={overlap || undefined}>
      <Image
        src={buttWall}
        alt=""
        fill
        preload
        placeholder="blur"
        sizes="100vw"
        className={styles.image}
      />
      <div className={styles.inner}>
        <h1 className={styles.title}>
          {title}
          {accent && <span className={styles.accent}>{accent}</span>}
        </h1>
        {children && <div className={styles.body}>{children}</div>}
      </div>
    </section>
  );
}
