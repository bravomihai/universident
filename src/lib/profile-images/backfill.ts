import type { PrismaClient } from "@/generated/prisma/client";
import { sanitizationVersion, sanitizeProfileImage } from "./sanitize";

export async function backfillProfileImages(db: PrismaClient, apply: boolean) {
  const totals = { scanned: 0, updated: 0, invalid: 0, changed: 0 };
  for (const kind of ["patient", "student"] as const) {
    let afterId = "";
    for (;;) {
      const query = {
        where: { id: { gt: afterId }, sanitizationVersion: { lt: sanitizationVersion } },
        orderBy: { id: "asc" },
        take: 8,
        select: { id: true, data: true, updatedAt: true, sanitizationVersion: true },
      } as const;
      const rows = kind === "patient"
        ? await db.patientProfileImage.findMany(query)
        : await db.studentProfileImage.findMany(query);
      if (!rows.length) break;

      for (const row of rows) {
        afterId = row.id;
        totals.scanned++;
        const result = await sanitizeProfileImage(row.data);
        if (!result.ok) {
          totals.invalid++;
          continue;
        }
        if (!apply) continue;

        // Another upload or backfill can finish during decoding. Never replace its result.
        const update = {
          where: { id: row.id, updatedAt: row.updatedAt, sanitizationVersion: row.sanitizationVersion },
          data: result.image,
        };
        const written = kind === "patient"
          ? await db.patientProfileImage.updateMany(update)
          : await db.studentProfileImage.updateMany(update);
        if (written.count) totals.updated++;
        else totals.changed++;
      }
    }
  }
  return totals;
}
