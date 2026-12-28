import sharp from "sharp";
import {
  MAX_PROFILE_IMAGE_BYTES,
  MAX_PROFILE_IMAGE_DIMENSION,
  validateProfileImage,
} from "@/lib/student-profile/profile-image-validation";

export const sanitizationVersion = 1;

export async function sanitizeProfileImage(input: Uint8Array) {
  const validated = validateProfileImage(input);
  if (!validated.ok) return validated;
  const invalid = {
    ok: false, code: "IMAGE_TYPE_INVALID",
    error: "Folosește o imagine JPEG, PNG sau WebP validă.",
  } as const;

  try {
    const source = sharp(input, {
      limitInputPixels: MAX_PROFILE_IMAGE_DIMENSION ** 2,
      failOn: "warning",
    });
    const meta = await source.metadata();
    if (meta.width !== validated.width || meta.height !== validated.height ||
        `image/${meta.format}` !== validated.contentType || (meta.pages ?? 1) !== 1) {
      return invalid;
    }

    // Sharp drops EXIF, XMP, IPTC and color profiles by default. Never copy input metadata.
    const { data, info } = await source.autoOrient()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer({ resolveWithObject: true });
    if (data.length > MAX_PROFILE_IMAGE_BYTES) {
      return { ok: false, code: "IMAGE_TOO_LARGE", error: "Imaginea poate avea cel mult 2 MB." } as const;
    }
    const thumbnail = await sharp(data)
      .resize(160, 160, { fit: "cover", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    return {
      ok: true, width: info.width, height: info.height,
      image: { data, thumbnail, contentType: "image/webp", byteSize: data.length, sanitizationVersion },
    } as const;
  } catch {
    return invalid;
  }
}
