"use server";

import { refresh, updateTag } from "next/cache";
import { isSpotId, photoSpots } from "@/config/photo-spots";
import { requireAdmin } from "@/lib/auth";
import { createPhotoUpload, type PhotoUpload } from "@/lib/photo-storage";
import { readPhotos, SITE_PHOTO_BUCKET, type SavedPhoto } from "@/lib/site-photo-types";
import { restoreSpotPhotos, saveSpotPhotos, SITE_PHOTOS_TAG } from "@/lib/site-photos";

export type SaveResult = { ok: true } | { ok: false; error: string };

const TRY_AGAIN: SaveResult = { ok: false, error: "Something went wrong. Nothing was saved. Please try again." };

/** Shows the change on the website straight away, and in the dashboard. */
function photosChanged() {
  updateTag(SITE_PHOTOS_TAG);
  refresh();
}

export async function startPhotoUpload(contentType: string): Promise<PhotoUpload> {
  return createPhotoUpload(SITE_PHOTO_BUCKET, String(contentType));
}

export async function savePhotos(
  spotId: string,
  photos: SavedPhoto[],
  expectedUpdatedAt: string | null,
): Promise<SaveResult> {
  // Outside the try: it sends people who aren't admins away by throwing.
  await requireAdmin();
  if (!isSpotId(spotId)) return TRY_AGAIN;

  const { min, max } = photoSpots[spotId];
  const usable = readPhotos(spotId, photos);
  if (!Array.isArray(photos) || usable.length !== photos.length) return TRY_AGAIN;
  if (usable.length < min) return { ok: false, error: `This needs at least ${min} ${min === 1 ? "photo" : "photos"}.` };
  if (usable.length > max) return { ok: false, error: `This can have ${max} ${max === 1 ? "photo" : "photos"} at most.` };

  try {
    const saved = await saveSpotPhotos(spotId, usable, expectedUpdatedAt ? String(expectedUpdatedAt) : null);
    if (!saved) {
      return {
        ok: false,
        error: "Someone else changed these photos while you were editing. Reload the page to get the latest version.",
      };
    }
  } catch (err) {
    console.error("Failed to save website photos", spotId, err);
    return TRY_AGAIN;
  }
  photosChanged();
  return { ok: true };
}

export async function restorePhotos(spotId: string): Promise<SaveResult> {
  await requireAdmin();
  if (!isSpotId(spotId)) return TRY_AGAIN;
  try {
    await restoreSpotPhotos(spotId);
  } catch (err) {
    console.error("Failed to restore website photos", spotId, err);
    return TRY_AGAIN;
  }
  photosChanged();
  return { ok: true };
}
