"use client";

import Image from "next/image";
import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { photoSpots, type Focus, type SpotId } from "@/config/photo-spots";
import { framesFor, isBlurry, MAX_ALT, toSitePhoto, type SavedPhoto } from "@/lib/site-photo-types";
import { ImageIcon } from "../_components/icons";
import { PHOTO_TYPES } from "../_components/uploadPhoto";
import styles from "../admin.module.css";
import css from "./photos.module.css";

type Props = {
  id: SpotId;
  photo: SavedPhoto;
  index: number;
  heading: string | null;
  uploading: boolean;
  onChange: (update: Partial<SavedPhoto>) => void;
  onReplace: (files: File[]) => void;
};

/** One photo: what to keep in view, how it'll look, and its description. */
export function PhotoDetails({ id, photo, index, heading, uploading, onChange, onReplace }: Props) {
  const spot = photoSpots[id];
  const input = useRef<HTMLInputElement>(null);
  const { src, focus } = toSitePhoto(id, photo);
  const cropped = spot.crop !== "whole";

  return (
    <>
      <div className={css.detailsHead}>
        {heading && <h2 className={styles.formCardTitle}>{heading}</h2>}
        <button
          type="button"
          className={styles.outlineButton}
          onClick={() => input.current?.click()}
          disabled={uploading}
        >
          <ImageIcon />
          {uploading ? "Uploading…" : "Replace photo"}
        </button>
        <span className={css.hint}>or drop a new one here</span>
        <input
          ref={input}
          type="file"
          accept={PHOTO_TYPES}
          hidden
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            if (files.length > 0) onReplace(files);
            event.target.value = "";
          }}
        />
      </div>

      {isBlurry(spot, photo, index) && (
        <p className={css.warning}>
          This photo is small ({photo.width} × {photo.height} pixels), so it may look blurry here. Use a bigger version if
          you have one.
        </p>
      )}

      <div className={css.details}>
        {cropped && (
          <div className={css.focusSide}>
            <h3 className={css.label}>Click the most important part</h3>
            <FocusPicker photo={photo} src={src} onChange={(value) => onChange({ focus: value })} />
            <p className={css.hint}>The dot stays in view when the website crops the photo. Put it on a face, for example.</p>
          </div>
        )}
        <div className={css.previewSide}>
          <h3 className={css.label}>How it will look</h3>
          <div className={css.previews}>
            {framesFor(spot, photo, index).map(({ label, ratio }) => (
              <figure key={label} style={{ flexGrow: ratio, flexBasis: `${ratio * 11}rem`, maxWidth: `${ratio * 18}rem` }}>
                <div className={css.preview} style={{ aspectRatio: ratio }}>
                  <Image src={src} alt="" fill sizes="30rem" style={{ objectPosition: focus }} />
                  {spot.tint && <span className={css.tint} style={{ background: spot.tint }} />}
                </div>
                <figcaption>{label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>

      {spot.backdrop ? (
        <p className={css.hint}>This photo is only a backdrop, so it doesn&apos;t need a description.</p>
      ) : (
        <label className={`${styles.adminField} ${css.description}`}>
          <span>Describe the photo in a sentence, for blind visitors and Google</span>
          <input
            type="text"
            value={photo.alt}
            maxLength={MAX_ALT}
            placeholder="e.g. Madame Kiki Dy in a red robe lounges on the opium bed"
            onChange={(event) => onChange({ alt: event.target.value })}
          />
        </label>
      )}
    </>
  );
}

const STEPS: Record<string, Focus> = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
const percent = (value: number) => Math.round(Math.min(100, Math.max(0, value)));

function FocusPicker({
  photo,
  src,
  onChange,
}: {
  photo: SavedPhoto;
  src: ReturnType<typeof toSitePhoto>["src"];
  onChange: (focus: Focus) => void;
}) {
  const [x, y] = photo.focus ?? [50, 50];

  const pick = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onChange([
      percent(((event.clientX - box.left) / box.width) * 100),
      percent(((event.clientY - box.top) / box.height) * 100),
    ]);
  };
  const nudge = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    onChange([percent(x + step[0]), percent(y + step[1])]);
  };

  return (
    <button
      type="button"
      className={css.focusPicker}
      // No taller than the screen, whatever the photo's shape.
      style={{ aspectRatio: photo.width / photo.height, maxWidth: `${(photo.width / photo.height) * 26}rem` }}
      aria-label={`Most important part: ${x}% across, ${y}% down. Move it with the arrow keys.`}
      onKeyDown={nudge}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pick(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event);
      }}
    >
      <Image src={src} alt="" fill sizes="(min-width: 64rem) 30rem, 90vw" draggable={false} />
      <span className={css.dot} style={{ left: `${x}%`, top: `${y}%` }} />
    </button>
  );
}
