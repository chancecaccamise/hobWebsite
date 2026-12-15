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

/**
 * A wide photo in an upright frame is drawn wider than the frame, with the
 * sides cut off. Asks the browser for a photo that size, so it stays sharp.
 */
function croppedSizes(sizes: string, { width, height }: StaticImageData, ratio: string) {
  const [w, h] = ratio.split("/").map(Number);
  const scale = width / height / (w / h);
  if (!(scale > 1.1)) return sizes;
  return sizes.replace(/([\d.]+)(vw|rem)(?=\s*(?:,|$))/g, (_, size, unit) => `${Math.round(size * scale)}${unit}`);
}

// A photo slot. Until real photography is in, it renders a styled placeholder
// labelled with the shot that goes there. Photos that admins can change are in
// src/config/photo-spots.ts.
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
            sizes={typeof src === "string" ? sizes : croppedSizes(sizes, src, ratio)}
            preload={preload}
            placeholder={typeof src !== "string" && src.blurDataURL ? "blur" : "empty"}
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
