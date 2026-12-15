// Website photos, shared by the website and the admin dashboard, on the server
// and in the browser. The spots are in src/config/photo-spots.ts; saved
// changes are read and written in src/lib/site-photos.ts.

import type { StaticImageData } from "next/image";
import { photoSpots, type Focus, type OriginalPhoto, type Spot, type SpotId } from "@/config/photo-spots";

/** A photo as the website shows it. */
export type SitePhoto = {
  /** Unique within its spot. */
  id: string;
  src: StaticImageData;
  alt: string;
  /** CSS object-position, to keep the subject in frame wherever it's cropped. */
  focus?: string;
};

/** A photo as it's saved, and edited in the dashboard. */
export type SavedPhoto = {
  /** File name in storage, or "original:<key>" for one that's part of the website. */
  photo: string;
  width: number;
  height: number;
  alt: string;
  focus: Focus | null;
};

export const SITE_PHOTO_BUCKET = "site-photos";
export const MAX_ALT = 300;
/** Stands in until an admin describes the photo. */
const NO_DESCRIPTION = "A photo from the House of Butts";

const ORIGINAL = "original:";
const FILE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export const isUpload = (photo: string) => !photo.startsWith(ORIGINAL);

const findOriginal = (spot: Spot, photo: string) =>
  spot.originals.find((original) => ORIGINAL + original.key === photo);

const toSaved = (original: OriginalPhoto): SavedPhoto => ({
  photo: ORIGINAL + original.key,
  width: original.src.width,
  height: original.src.height,
  alt: original.alt ?? "",
  focus: original.focus ?? null,
});

export const originalPhotos = (id: SpotId) => photoSpots[id].originals.map(toSaved);

/**
 * Reads one saved photo without trusting its shape, since a Server Action can
 * be sent anything. Null if it isn't a photo this spot can show.
 */
function readPhoto(spot: Spot, raw: unknown): SavedPhoto | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { photo, width, height, alt, focus } = raw as Record<string, unknown>;
  if (typeof photo !== "string") return null;

  const isSize = (value: unknown): value is number =>
    Number.isInteger(value) && (value as number) > 0 && (value as number) <= 10_000;
  const isPercent = (value: unknown) => typeof value === "number" && value >= 0 && value <= 100;

  const original = findOriginal(spot, photo);
  const size = original ? original.src : { width, height };
  if (!original && !FILE.test(photo)) return null;
  if (!isSize(size.width) || !isSize(size.height)) return null;

  return {
    photo,
    width: size.width,
    height: size.height,
    alt: typeof alt === "string" ? alt.replace(/\s+/g, " ").trim().slice(0, MAX_ALT) : "",
    focus: Array.isArray(focus) && focus.length === 2 && focus.every(isPercent) ? [focus[0], focus[1]] : null,
  };
}

/** The photos that can be shown out of a saved list, without repeats. */
export function readPhotos(id: SpotId, raw: unknown): SavedPhoto[] {
  const photos = (Array.isArray(raw) ? raw : [])
    .map((item) => readPhoto(photoSpots[id], item))
    .filter((photo) => photo !== null);
  return photos.filter((photo, i) => photos.findIndex((other) => other.photo === photo.photo) === i);
}

export function toSitePhoto(id: SpotId, saved: SavedPhoto): SitePhoto {
  const spot = photoSpots[id];
  return {
    id: saved.photo,
    src: findOriginal(spot, saved.photo)?.src ?? {
      src: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${SITE_PHOTO_BUCKET}/${saved.photo}`,
      width: saved.width,
      height: saved.height,
    },
    alt: spot.backdrop ? "" : saved.alt || NO_DESCRIPTION,
    focus: saved.focus ? `${saved.focus[0]}% ${saved.focus[1]}%` : undefined,
  };
}

export const isWide = ({ width, height }: { width: number; height: number }) => width > height;

/** The shapes a photo is shown in, as width ÷ height. */
export function framesFor(spot: Spot, photo: SavedPhoto, index: number): { label: string; ratio: number }[] {
  const whole = photo.width / photo.height;
  if (spot.crop === "whole") return [{ label: "On the website", ratio: whole }];
  if (spot.crop === "carousel") return [{ label: "In the carousel", ratio: isWide(photo) ? 4 / 3 : 2 / 3 }];
  if (spot.crop === "gallery") {
    const large = { label: index === 0 ? "Large photo" : "When it's clicked", ratio: 4 / 5 };
    return index === 0 ? [large] : [{ label: "Small photo", ratio: whole }, large];
  }
  return spot.crop;
}

/** Whether a photo has too few pixels to look sharp in its spot. */
export function isBlurry(spot: Spot, photo: SavedPhoto, index: number) {
  // Only the part that's left after cropping counts.
  const shown = Math.min(photo.width, photo.height * framesFor(spot, photo, index)[0].ratio);
  return shown < spot.sharpWidth;
}
