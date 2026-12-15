import Image from "next/image";
import type { ReactNode } from "react";
import type { SpotId } from "@/config/photo-spots";
import { getSitePhotos } from "@/lib/site-photos";
import styles from "./PageHero.module.css";

type Props = {
  /** Which photo goes behind the title. */
  photo: SpotId;
  title: ReactNode;
  accent?: ReactNode;
  children?: ReactNode;
  tone?: "teak" | "oxblood" | "navy";
  /** Extra room at the bottom for a card that overlaps the band. */
  overlap?: boolean;
};

// Title band at the top of inner pages: a photo (the butt wall, unless an admin
// changed it) under a wash of the tone's color. The fixed header sits over it.
export async function PageHero({ photo, title, accent, children, tone = "teak", overlap }: Props) {
  const { src, focus } = (await getSitePhotos()).one(photo);
  return (
    <section className={styles.hero} data-tone={tone} data-overlap={overlap || undefined}>
      <Image
        src={src}
        alt=""
        fill
        preload
        placeholder={src.blurDataURL ? "blur" : "empty"}
        sizes="100vw"
        className={styles.image}
        style={{ objectPosition: focus }}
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
