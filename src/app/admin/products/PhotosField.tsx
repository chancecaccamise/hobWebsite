"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { imageUrl, limits, type AdminImage } from "@/lib/product-types";
import { ArrowLeftIcon, ArrowRightIcon, ImageIcon, TrashIcon } from "../_components/icons";
import { moveItem, useReorder } from "../_components/useReorder";
import { PHOTO_TYPES, uploadPhoto } from "../_components/uploadPhoto";
import { startImageUpload } from "./actions";
import styles from "../admin.module.css";
import shop from "./products.module.css";

type Props = {
  images: AdminImage[];
  /** Takes an updater, since uploads finish while other edits are made. */
  onChange: (update: (images: AdminImage[]) => AdminImage[]) => void;
  uploading: number;
  onUploading: (update: (count: number) => number) => void;
};

export function PhotosField({ images, onChange, uploading, onUploading }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dropping, setDropping] = useState(false);
  const move = (from: number, to: number) => onChange((current) => moveItem(current, from, to));
  const dragProps = useReorder(move);

  const add = async (files: File[]) => {
    const room = limits.images - images.length - uploading;
    const problems: string[] = [];
    if (files.length > room) problems.push(`A product can have ${limits.images} photos. The extra ones weren't added.`);
    setErrors(problems);
    const accepted = files.slice(0, Math.max(0, room));
    onUploading((count) => count + accepted.length);
    // One at a time, so they stay in the order they were picked.
    for (const file of accepted) {
      try {
        const { path } = await uploadPhoto(file, startImageUpload);
        onChange((current) => [...current, { path, alt: "" }]);
      } catch (err) {
        setErrors((current) => [...current, err instanceof Error ? err.message : `${file.name} didn't upload.`]);
      } finally {
        onUploading((count) => count - 1);
      }
    }
  };

  return (
    <div
      className={shop.photos}
      data-dropping={dropping || undefined}
      onDragOver={(e) => {
        // Only files from the computer; moving photos around is handled below.
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDropping(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDropping(false);
        void add([...e.dataTransfer.files]);
      }}
    >
      <ul className={shop.photoGrid}>
        {images.map((image, i) => (
          <li key={image.path} className={shop.photo} {...dragProps(i)}>
            <div className={shop.photoFrame}>
              <Image src={imageUrl(image.path)} alt={image.alt || `Photo ${i + 1}`} fill sizes="200px" draggable={false} />
              {i === 0 && <span className={shop.cover}>Main photo</span>}
            </div>
            <input
              type="text"
              value={image.alt}
              maxLength={limits.alt}
              placeholder="Describe this photo"
              aria-label={`Description of photo ${i + 1}`}
              onChange={(e) => {
                const alt = e.target.value;
                onChange((current) => current.map((img) => (img.path === image.path ? { ...img, alt } : img)));
              }}
            />
            <div className={shop.photoActions}>
              <button
                type="button"
                className={styles.iconButton}
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
                aria-label={`Move photo ${i + 1} earlier`}
              >
                <ArrowLeftIcon />
              </button>
              <button
                type="button"
                className={styles.iconButton}
                disabled={i === images.length - 1}
                onClick={() => move(i, i + 1)}
                aria-label={`Move photo ${i + 1} later`}
              >
                <ArrowRightIcon />
              </button>
              <button
                type="button"
                className={`${styles.iconButton} ${styles.danger}`}
                onClick={() => onChange((current) => current.filter((img) => img.path !== image.path))}
                aria-label={`Remove photo ${i + 1}`}
              >
                <TrashIcon />
              </button>
            </div>
          </li>
        ))}
        <li>
          <button type="button" className={shop.addPhoto} onClick={() => input.current?.click()}>
            <ImageIcon />
            {uploading > 0 ? `Uploading ${uploading}…` : "Add photos"}
            <span>or drop them here</span>
          </button>
        </li>
      </ul>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        multiple
        hidden
        onChange={(e) => {
          void add([...(e.target.files ?? [])]);
          // So picking the same file again still counts as a change.
          e.target.value = "";
        }}
      />
      {errors.map((error) => (
        <p key={error} className={styles.formError} role="alert">
          {error}
        </p>
      ))}
      <p className={shop.hint}>
        The shop crops photos to an upright 4:5 shape. Drag to reorder; the first one is the main photo.
        Descriptions help blind visitors and Google.
      </p>
    </div>
  );
}
