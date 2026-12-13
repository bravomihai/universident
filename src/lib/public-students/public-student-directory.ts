import "server-only";

import type { Language } from "@/lib/language/language";
import { loadContentTranslations, type LocalizedText } from "@/lib/translations/content";
import type { Prisma } from "@/generated/prisma/client";
import type { RatingSummaryValue } from "@/components/reviews/rating-summary";
import { countStudentCancellations, recentStudentCancellationRecords } from "@/lib/appointments/cancellation-reputation";
import { prisma } from "@/lib/prisma";
import { emptyPublicStudentRating, getPublicStudentRatings } from "@/lib/public-students/public-student-ratings";
import { PUBLIC_STUDENTS_PAGE_SIZE } from "@/lib/public-students/public-student-service";
import { isPublicDeployment } from "@/lib/seo/config";
import { realStudentProfileWhere } from "@/lib/seo/eligible-students";
import { studentProfileImageUrl } from "@/lib/student-profile/student-profile-image";
import { publiclyEligibleStudentProfileWhere } from "@/lib/student-publication/student-publication-readiness";

const profileSelect = {
  id: true,
  publicSlug: true,
  lastRefreshedAt: true,
  university: true,
  studyYear: true,
  showCompletedAppointmentsCount: true,
  user: { select: { id: true, name: true } },
  profileImage: { select: { id: true, updatedAt: true } },
  _count: { select: { appointments: { where: { status: "COMPLETED" } } } },
} satisfies Prisma.StudentProfileSelect;

const orderBy = [
  { lastRefreshedAt: { sort: "desc", nulls: "last" } },
  { publishedAt: { sort: "desc", nulls: "last" } },
  { id: "asc" },
] satisfies Prisma.StudentProfileOrderByWithRelationInput[];

export type PublicStudentDirectoryCardData = {
  publicSlug: string;
  name: string;
  university: string;
  studyYear: number;
  imageUrl: string | null;
  bio: string | null;
  bioContent?: LocalizedText;
  treatments: { name: string; slug: string }[];
  refreshedAt: string | null;
  rating: RatingSummaryValue;
  cancellationsLast10: number;
  completedAppointmentsCount: number | null;
};

export async function listPublicStudentDirectory({
  page, excludedUserId, language,
}: {
  page: number;
  excludedUserId?: string;
  language: Language;
}) {
  const where = {
    ...publiclyEligibleStudentProfileWhere(),
    ...(isPublicDeployment() ? realStudentProfileWhere() : {}),
    ...(excludedUserId ? { userId: { not: excludedUserId } } : {}),
  };

  const { results, ...pagination } = await prisma.$transaction(async (db) => {
    const totalResults = await db.studentProfile.count({ where });
    const totalPages = Math.max(1, Math.ceil(totalResults / PUBLIC_STUDENTS_PAGE_SIZE));
    if (page > totalPages) return { results: [], totalResults, totalPages, page };
    const offset = (page - 1) * PUBLIC_STUDENTS_PAGE_SIZE;

    const profiles = await db.studentProfile.findMany({
      where,
      orderBy,
      select: profileSelect,
      skip: offset,
      take: PUBLIC_STUDENTS_PAGE_SIZE,
    });

    const ratings = profiles.length > 0
      ? await getPublicStudentRatings(db, { targetUserId: { in: profiles.map((profile) => profile.user.id) } })
      : new Map<string, RatingSummaryValue>();

    const details = profiles.length > 0 ? await db.studentProfile.findMany({
      where: { id: { in: profiles.map((profile) => profile.id) } },
      select: {
        id: true,
        bio: true,
        appointments: recentStudentCancellationRecords,
        studentTreatments: {
          where: { deletedAt: null, treatment: { isActive: true } },
          select: { treatment: { select: { name: true, slug: true } } },
        },
      },
    }) : [];
    const detailsById = new Map(details.map((profile) => [profile.id, profile]));

    const results = profiles.flatMap<{ profileId: string; card: PublicStudentDirectoryCardData }>((profile) => {
      const detail = detailsById.get(profile.id);
      if (!profile.publicSlug || !detail) return [];
      return [{
        profileId: profile.id,
        card: {
          publicSlug: profile.publicSlug,
          name: profile.user.name,
          university: profile.university,
          studyYear: profile.studyYear,
          imageUrl: studentProfileImageUrl(profile.profileImage),
          bio: detail.bio,
          treatments: detail.studentTreatments.map(({ treatment }) => treatment).sort((a, b) => a.name.localeCompare(b.name, "ro")),
          refreshedAt: profile.lastRefreshedAt?.toISOString() ?? null,
          rating: ratings.get(profile.user.id) ?? emptyPublicStudentRating,
          cancellationsLast10: countStudentCancellations(detail.appointments),
          completedAppointmentsCount: profile.showCompletedAppointmentsCount ? profile._count.appointments : null,
        },
      }];
    });

    return { results, totalResults, totalPages, page };
  }, { isolationLevel: "RepeatableRead" });
  const bios = await loadContentTranslations(results.map((profile) => ({
    field: "studentProfileId", id: profile.profileId, original: profile.card.bio,
  })), language);
  return {
    ...pagination,
    results: results.map(({ card }, index) => ({
      ...card, bio: bios[index].text?.trim() || null, bioContent: bios[index],
    })),
    translationPending: bios.some((bio) => bio.pending),
  };
}
