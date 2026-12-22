import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { studentThumbnail } from "./thumbnail";

test("student thumbnails crop, remove metadata and reduce transfers", async () => {
  const original = await sharp({ create: { width: 1200, height: 900, channels: 3, background: "#778899" } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const result = await studentThumbnail(original);
  const meta = await sharp(result).metadata();
  assert.deepEqual([meta.width, meta.height, meta.format, meta.exif], [160, 160, "webp", undefined]);
  assert.ok(result.byteLength < original.byteLength);
});
