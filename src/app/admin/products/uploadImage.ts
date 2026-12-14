import { startImageUpload } from "./actions";

const MAX_SIDE = 2400;
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Gets a photo ready for the web and uploads it. Shrinking it first keeps
 * phone photos quick to upload, and drops hidden data such as the GPS
 * location. Returns the stored file's name; throws an Error whose message can
 * be shown to the admin.
 */
export async function uploadImage(file: File): Promise<string> {
  const photo = await shrink(file);
  if (photo.size > MAX_BYTES) throw new Error(`${file.name} is too big. Use a photo under 10 MB.`);

  const upload = await startImageUpload(photo.type);
  if ("error" in upload) throw new Error(upload.error);

  let response: Response;
  try {
    response = await fetch(upload.uploadUrl, {
      method: "PUT",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        "content-type": photo.type,
        // File names are never reused, so browsers can keep photos for good.
        "cache-control": "max-age=31536000",
      },
      body: photo,
    });
  } catch {
    throw new Error(`${file.name} didn't upload. Check your connection and try again.`);
  }
  if (!response.ok) {
    console.error("Photo upload failed", response.status, await response.text().catch(() => ""));
    throw new Error(`${file.name} didn't upload. Please try again.`);
  }
  return upload.path;
}

async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`${file.name} can't be opened here. Save it as a JPG or PNG and try again.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // PNG and WebP can have see-through parts, which JPEG would turn black.
  // Browsers that can't write WebP give back a PNG, which is fine too.
  const type = file.type === "image/png" || file.type === "image/webp" ? "image/webp" : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.88));
  if (!blob) throw new Error(`${file.name} couldn't be processed. Try a different photo.`);
  return blob;
}
