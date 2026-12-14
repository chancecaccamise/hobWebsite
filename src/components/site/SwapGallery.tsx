"use client";

import type { StaticImageData } from "next/image";
import { useState } from "react";
import { Photo } from "./Photo";
import styles from "./SwapGallery.module.css";

export type Shot = {
  src: StaticImageData;
  alt: string;
  /** CSS object-position, to keep the subject in frame wherever it's cropped. */
  focus?: string;
};

// A large photo with smaller ones in a row below. Clicking a small one trades
// places with the large one. The spaces keep the shape of the photos that
// started in them, so nothing on the page moves.
export function SwapGallery({ photos }: { photos: Shot[] }) {
  // Which photo is in each space; the first is the large one.
  const [order, setOrder] = useState(() => photos.map((_, i) => i));
  const main = photos[order[0]];

  const swap = (space: number) =>
    setOrder((current) => {
      const next = [...current];
      [next[0], next[space]] = [next[space], next[0]];
      return next;
    });

  return (
    <div className={styles.gallery}>
      <Photo key={order[0]} label={main.alt} src={main.src} ratio="4 / 5" focus={main.focus} className={styles.photo} />
      {photos.length > 1 && (
        <div className={styles.row}>
          {photos.slice(1).map(({ src: shape }, i) => {
            const space = i + 1;
            const shot = photos[order[space]];
            return (
              <div key={space} className={styles.small} style={{ flexGrow: shape.width / shape.height }}>
                <Photo
                  key={order[space]}
                  label={shot.alt}
                  src={shot.src}
                  ratio={`${shape.width} / ${shape.height}`}
                  focus={shot.focus}
                  sizes="(min-width: 56rem) 25vw, 50vw"
                  className={styles.photo}
                />
                <button
                  type="button"
                  className={styles.swap}
                  onClick={() => swap(space)}
                  aria-label={`Show larger: ${shot.alt}`}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
