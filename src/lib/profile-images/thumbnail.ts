import sharp from "sharp";
import { MAX_PROFILE_IMAGE_DIMENSION } from "@/lib/student-profile/profile-image-validation";

export async function studentThumbnail(data: Uint8Array) {
  const bytes = await sharp(data, { limitInputPixels: MAX_PROFILE_IMAGE_DIMENSION ** 2 })
    .autoOrient()
    .resize(160, 160, { fit: "cover", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
  return Uint8Array.from(bytes);
}
