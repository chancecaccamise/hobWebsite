import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type PhotoUpload = { path: string; uploadUrl: string } | { error: string };

/**
 * A one-time link the admin's browser uploads a photo to. Uploading straight
 * to storage avoids the size limit on requests to our own server. An error is
 * worded for the admin.
 */
export async function createPhotoUpload(bucket: string, contentType: string): Promise<PhotoUpload> {
  await requireAdmin();
  const extension = EXTENSIONS[contentType];
  if (!extension) return { error: "Photos have to be JPG, PNG or WebP." };

  const path = `${crypto.randomUUID()}.${extension}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(path);
  if (error) {
    console.error("Failed to start photo upload", bucket, error);
    return { error: "The upload couldn't start. Please try again." };
  }
  return { path, uploadUrl: data.signedUrl };
}
