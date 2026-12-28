import assert from "node:assert/strict";
import sharp from "sharp";

export async function taggedPhoto() {
  const synthetic = Array(3).fill("1/1").join(" ");
  const data = await sharp({ create: { width: 800, height: 600, channels: 3, background: "blue" } })
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD3: {
      GPSLatitudeRef: "N", GPSLatitude: synthetic,
      GPSLongitudeRef: "E", GPSLongitude: synthetic,
    } })
    .jpeg().toBuffer();
  const { exif, orientation } = await sharp(data).metadata();
  // TIFF tag 0x8825 points to the GPS directory.
  assert.ok(exif?.includes(Buffer.from([0x25, 0x88, 4, 0])));
  assert.equal(orientation, 6);
  return data;
}

export async function assertCleanPhoto(data: Uint8Array, thumbnail = false) {
  const meta = await sharp(data).metadata();
  assert.equal(meta.format, "webp");
  assert.deepEqual([meta.width, meta.height], thumbnail ? [160, 160] : [600, 800]);
  for (const field of ["exif", "icc", "iptc", "xmp", "orientation"] as const) {
    assert.ok(meta[field] === undefined, `Unexpected ${field}`);
  }
}
