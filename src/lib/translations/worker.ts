import "server-only";

import { randomUUID } from "node:crypto";
import { publiclyEligibleStudentProfileWhere } from "@/lib/student-publication/student-publication-readiness";
import { prisma } from "@/lib/prisma";
import { contentSourceHash, completeTranslation } from "./content";
import { requestTranslation, translationLanguages } from "./provider";

export async function processContentTranslations() {
  if (!process.env.OPENAI_API_KEY?.trim()) return { translated: 0, failed: 0 };

  const leaseToken = randomUUID();
  const jobs = await prisma.$queryRaw<{ id: string }[]>`
    WITH due AS (
      SELECT "id" FROM "content_translation"
      WHERE "chatMessageId" IS NULL AND "result" IS NULL
        AND "dueAt" <= CURRENT_TIMESTAMP
        AND ("leaseUntil" IS NULL OR "leaseUntil" <= CURRENT_TIMESTAMP)
      ORDER BY "dueAt", "id"
      LIMIT 4
      FOR UPDATE SKIP LOCKED
    )
    UPDATE "content_translation" AS job
    SET "leaseToken" = ${leaseToken}, "leaseUntil" = CURRENT_TIMESTAMP + INTERVAL '30 seconds'
    FROM due WHERE due."id" = job."id" RETURNING job."id"
  `;
  const outcomes = await Promise.all(jobs.map(async ({ id }) => {
    const job = await prisma.contentTranslation.findFirst({
      where: {
        id, leaseToken,
        OR: [
          { studentProfile: publiclyEligibleStudentProfileWhere() },
          { studentTreatment: { studentProfile: publiclyEligibleStudentProfileWhere() } },
          { studentProfileId: null, studentTreatmentId: null },
        ],
      },
      select: {
        sourceHash: true,
        attempts: true,
        studentProfile: { select: { bio: true, isPublished: true } },
        patientProfile: { select: { bio: true } },
        studentTreatment: { select: { description: true, deletedAt: true, studentProfile: { select: { isPublished: true } } } },
        review: { select: { comment: true, publishedAt: true } },
      },
    });
    if (!job) {
      await prisma.contentTranslation.deleteMany({ where: { id, leaseToken } });
      return "removed";
    }

    const { studentProfile, patientProfile, studentTreatment, review } = job;
    const original = (studentProfile?.isPublished ? studentProfile.bio : null)
      ?? patientProfile?.bio
      ?? (studentTreatment?.studentProfile.isPublished && !studentTreatment.deletedAt ? studentTreatment.description : null)
      ?? (review?.publishedAt ? review.comment : null);
    if (!original?.trim() || contentSourceHash(original) !== job.sourceHash) {
      await prisma.contentTranslation.deleteMany({ where: { id, leaseToken } });
      return "removed";
    }

    try {
      const result = await requestTranslation(original, translationLanguages);
      const completed = await completeTranslation(id, leaseToken, result);
      return completed.count ? "translated" : "removed";
    } catch {
      const backoffMs = Math.min(60 * 60_000, 30_000 * 2 ** Math.min(job.attempts, 7));
      await prisma.contentTranslation.updateMany({
        where: { id, leaseToken },
        data: { attempts: { increment: 1 }, dueAt: new Date(Date.now() + backoffMs), leaseToken: null, leaseUntil: null },
      });
      return "failed";
    }
  }));
  return {
    translated: outcomes.filter((outcome) => outcome === "translated").length,
    failed: outcomes.filter((outcome) => outcome === "failed").length,
  };
}
