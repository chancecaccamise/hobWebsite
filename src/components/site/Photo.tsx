import Image, { type StaticImageData } from "next/image";
import { Wordmark } from "./Wordmark";
import styles from "./Photo.module.css";

export type PhotoTone = "teak" | "mustard" | "oxblood" | "navy" | "tiki" | "pink";

type Props = {
  /**
   * What belongs here, e.g. "Kiki in the opium bed". Shown on the placeholder
   * so it's clear which photo to drop in, and used as alt text otherwise.
   */
  label: string;
  /** The real photo. Leave out to show a placeholder. */
  src?: StaticImageData | string;
  alt?: string;
  tone?: PhotoTone;
  /** CSS aspect-ratio, e.g. "4 / 5". */
  ratio?: string;
  sizes?: string;
  preload?: boolean;
  caption?: string;
  className?: string;
  /** CSS object-position for the crop, e.g. "50% 25%" to keep a face in frame. */
  focus?: string;
};

// A photo slot. Until real photography is in, it renders a styled placeholder
// labelled with the shot that goes there. To swap in a photo, import it from
// src/assets and pass it as `src`.
export function Photo({
  label,
  src,
  alt,
  tone = "teak",
  ratio = "4 / 5",
  sizes = "(min-width: 64rem) 50vw, 100vw",
  preload,
  caption,
  className,
  focus,
}: Props) {
  return (
    <figure className={`${styles.figure} ${className ?? ""}`}>
      <div className={styles.frame} style={{ aspectRatio: ratio }}>
        {src ? (
          <Image
            src={src}
            alt={alt ?? label}
            fill
            sizes={sizes}
            preload={preload}
            placeholder={typeof src === "string" ? "empty" : "blur"}
            className={styles.image}
            style={focus ? { objectPosition: focus } : undefined}
          />
        ) : (
          <div className={styles.placeholder} data-tone={tone} role="img" aria-label={`Photo coming soon: ${label}`}>
            <Wordmark variant="heart" tone="light" width={34} alt="" className={styles.ornament} />
            <span className={styles.placeholderKicker}>Photo to come</span>
            <span className={styles.placeholderLabel}>{label}</span>
          </div>
        )}
      </div>
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
}
