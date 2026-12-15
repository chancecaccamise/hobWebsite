import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isSpotId, photoSpots, type SpotId } from "@/config/photo-spots";
import { requireAdmin } from "@/lib/auth";
import {
  isUpload,
  originalPhotos,
  readPhotos,
  SITE_PHOTO_BUCKET,
  toSitePhoto,
  type SavedPhoto,
  type SitePhoto,
} from "@/lib/site-photo-types";
import { toError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

/** Cache tag for the website's photos. Admin changes expire it. */
export const SITE_PHOTOS_TAG = "site-photos";

/** The site photos migration hasn't been run yet. */
const MISSING_TABLE = ["PGRST205", "42P01"];
const UNIQUE_VIOLATION = "23505";

type Changes = Partial<Record<SpotId, SavedPhoto[]>>;

// A change that can't be shown (too few usable photos) is left out, which
// leaves the spot with its original photos.
function toChanges(rows: { spot: string; photos: unknown }[]): Changes {
  const changes: Changes = {};
  for (const { spot, photos } of rows) {
    if (!isSpotId(spot)) continue;
    const usable = readPhotos(spot, photos).slice(0, photoSpots[spot].max);
    if (usable.length >= photoSpots[spot].min) changes[spot] = usable;
  }
  return changes;
}

// Website

/** Every spot an admin has changed. Cached until an admin changes something. */
async function getChanges(): Promise<Changes> {
  "use cache";
  cacheTag(SITE_PHOTOS_TAG);

  // Pages should never break over a photo: without the database, they show
  // the originals and try again shortly.
  try {
    const { data, error } = await createServiceClient().from("site_photos").select("spot, photos");
    if (error) throw toError(error);
    cacheLife("days");
    return toChanges(data);
  } catch (err) {
    console.error("Couldn't load the website's photos; showing the originals. See README → Photos.", err);
    cacheLife("minutes");
    return {};
  }
}

/** The photos to show on a page: `photos.one("home-hero")`, `photos.all("home-carousel")`. */
export async function getSitePhotos() {
  const changes = await getChanges();
  const all = (id: SpotId): SitePhoto[] =>
    (changes[id] ?? originalPhotos(id)).map((photo) => toSitePhoto(id, photo));
  return {
    all,
    /** The first photo. Only spots that can be empty (min 0) may not have one. */
    one: (id: SpotId) => all(id)[0],
  };
}

// Admin. Uses the admin's own session, so row-level security applies.

/** Each changed spot's photos, or null if the migration hasn't been run. */
export async function listChanges(): Promise<Changes | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_photos").select("spot, photos");
  if (error && MISSING_TABLE.includes(error.code)) return null;
  if (error) throw toError(error);
  return toChanges(data);
}

export type SpotPhotos = {
  photos: SavedPhoto[];
  /** Null while the spot shows its original photos. */
  updatedAt: string | null;
};

/** A spot's photos, or null if the migration hasn't been run. */
export async function getSpotPhotos(id: SpotId): Promise<SpotPhotos | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_photos")
    .select("spot, photos, updated_at")
    .eq("spot", id)
    .maybeSingle();
  if (error && MISSING_TABLE.includes(error.code)) return null;
  if (error) throw toError(error);
  return {
    photos: (data && toChanges([data])[id]) ?? originalPhotos(id),
    updatedAt: data?.updated_at ?? null,
  };
}

/**
 * Saves a spot's photos. `expectedUpdatedAt` is the version the admin started
 * editing from; returns false if someone else has changed the spot since.
 */
export async function saveSpotPhotos(id: SpotId, photos: SavedPhoto[], expectedUpdatedAt: string | null) {
  await requireAdmin();
  const before = await getSpotPhotos(id);
  const row = { spot: id, photos, updated_at: new Date().toISOString() };

  const supabase = await createClient();
  if (expectedUpdatedAt === null) {
    const { error } = await supabase.from("site_photos").insert(row);
    if (error?.code === UNIQUE_VIOLATION) return false;
    if (error) throw toError(error);
  } else {
    const { data, error } = await supabase
      .from("site_photos")
      .update(row)
      .eq("spot", id)
      .eq("updated_at", expectedUpdatedAt)
      .select("spot");
    if (error) throw toError(error);
    if (data.length === 0) return false;
  }

  if (before) await deleteUnusedFiles(before.photos);
  return true;
}

/** Brings a spot's original photos back. */
export async function restoreSpotPhotos(id: SpotId) {
  await requireAdmin();
  const before = await getSpotPhotos(id);
  const supabase = await createClient();
  const { error } = await supabase.from("site_photos").delete().eq("spot", id);
  if (error) throw toError(error);
  if (before) await deleteUnusedFiles(before.photos);
}

// Deletes uploaded photos that no spot shows any more. Failing only leaves a
// stray file.
async function deleteUnusedFiles(photos: SavedPhoto[]) {
  const uploads = photos.map(({ photo }) => photo).filter(isUpload);
  if (uploads.length === 0) return;
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_photos").select("photos");
  if (error) return console.error("Failed to check for unused website photos", error);
  const used = JSON.stringify(data);
  const unused = uploads.filter((photo) => !used.includes(photo));
  if (unused.length === 0) return;
  const { error: removeError } = await supabase.storage.from(SITE_PHOTO_BUCKET).remove(unused);
  if (removeError) console.error("Failed to delete unused website photos", unused, removeError);
}
