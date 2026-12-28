import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { sanitizeProfileImage } from "./sanitize";

test("large images are bounded and oriented before creating thumbnails", async () => {
  const original = await sharp({ create: { width: 2400, height: 1800, channels: 3, background: "#778899" } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const result = await sanitizeProfileImage(original);
  assert.ok(result.ok);
  assert.deepEqual([result.width, result.height], [1200, 1600]);
  const meta = await sharp(result.image.thumbnail).metadata();
  assert.deepEqual([meta.width, meta.height, meta.format, meta.exif], [160, 160, "webp", undefined]);
  assert.ok(result.image.thumbnail.byteLength < original.byteLength);
});
