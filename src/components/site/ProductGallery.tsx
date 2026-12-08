"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/config/products";
import { Photo } from "./Photo";
import styles from "./Shop.module.css";

// Main product photo with thumbnails underneath to switch between shots.
export function ProductGallery({ product }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const image = product.images[index];

  return (
    <div className={styles.gallery}>
      <Photo
        key={index}
        label={image.label}
        src={image.src}
        alt={image.alt}
        tone={product.tone}
        ratio="4 / 5"
        sizes="(min-width: 56rem) 50vw, 100vw"
        preload={index === 0}
        className={styles.galleryMain}
      />
      {product.images.length > 1 && (
        <ul className={styles.thumbs} aria-label="More photos">
          {product.images.map((img, i) => (
            <li key={img.label}>
              <button
                type="button"
                className={styles.thumb}
                aria-pressed={i === index}
                aria-label={`Show photo ${i + 1}: ${img.label}`}
                onClick={() => setIndex(i)}
                data-tone={product.tone}
              >
                {img.src ? (
                  <Image src={img.src} alt="" fill sizes="96px" className={styles.thumbImage} />
                ) : (
                  <span className={styles.thumbPlaceholder}>{i + 1}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
