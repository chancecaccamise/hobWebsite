"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/lib/product-types";
import { Photo } from "./Photo";
import styles from "./Shop.module.css";

// Main product photo with thumbnails underneath to switch between shots.
export function ProductGallery({ product }: { product: Pick<Product, "name" | "images" | "tone"> }) {
  const [index, setIndex] = useState(0);
  const { images } = product;
  const image = images[index] ?? images[0];

  return (
    <div className={styles.gallery}>
      <Photo
        key={image?.src}
        label={product.name}
        src={image?.src}
        alt={image?.alt}
        tone={product.tone}
        ratio="4 / 5"
        sizes="(min-width: 56rem) 50vw, 100vw"
        preload={index === 0}
        className={styles.galleryMain}
      />
      {images.length > 1 && (
        <ul className={styles.thumbs} aria-label="More photos">
          {images.map((img, i) => (
            <li key={img.src}>
              <button
                type="button"
                className={styles.thumb}
                aria-pressed={img === image}
                aria-label={`Show photo ${i + 1}`}
                onClick={() => setIndex(i)}
              >
                <Image src={img.src} alt="" fill sizes="96px" className={styles.thumbImage} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
