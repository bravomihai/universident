import "server-only";

import { cache } from "react";
import type { RatingSummaryValue } from "@/components/reviews/rating-summary";
import { publiclyEligibleStudentProfileWhere } from "@/lib/student-publication/student-publication-readiness";
import { publicBookingWindowEnd } from "@/lib/availability/public-booking-window";
import { ensureActiveSeriesMaterializedThrough, ensureStudentSeriesMaterializedThrough } from "@/lib/availability/materializer";
import { generateSmartBookingSlots } from "@/lib/availability/smart-booking-slots";
import { appointmentConsumesCapacityWhere } from "@/lib/appointments/appointment-service";
import { countStudentCancellations, recentStudentCancellationRecords } from "@/lib/appointments/cancellation-reputation";
import { prisma } from "@/lib/prisma";
import { createPublicStudentProfile } from "@/lib/public-students/public-student-profile-dto";
import { getBookablePublicTreatments } from "@/lib/public-students/public-bookable-treatments";
import { emptyPublicStudentRating, getPublicStudentRatings } from "@/lib/public-students/public-student-ratings";
import { rankUniquePublicStudents } from "@/lib/public-students/public-student-search-ranking";
import { getPublishedProfileReviews, type ProfileReviewData } from "@/lib/reviews/profile-review-service";
import { studentProfileImageUrl } from "@/lib/student-profile/student-profile-image";
import { isPublicDeployment } from "@/lib/seo/config";
import type { Language } from "@/lib/language/language";
import { loadContentTranslations, type LocalizedText } from "@/lib/translations/content";
import { realStudentProfileWhere } from "@/lib/seo/eligible-students";

export const PUBLIC_STUDENTS_PAGE_SIZE = 12;
export type PublicCatalogOption = { name: string; slug: string };
export type PublicStudentLocationDto = {
  routeKey: string;
  name: string;
  address: string;
  city: PublicCatalogOption;
};
export type PublicStudentTreatmentDto = {
  name: string;
  slug: string;
  catalogDescription: string;
  studentDescription: string | null;
  descriptionContent?: LocalizedText;
  durationMinutes: number;
  locations: PublicStudentLocationDto[];
};
export type PublicStudentSummaryDto = {
  name: string;
  imageUrl: string | null;
  publicSlug: string;
  university: string;
  studyYear: number;
  bio: string | null;
  bioContent?: LocalizedText;
  treatment: Omit<PublicStudentTreatmentDto, "locations">;
  city: PublicCatalogOption;
  firstAvailableAt: Date;
  locationCount: number;
  rating: RatingSummaryValue;
  cancellationsLast10: number;
  completedAppointmentsCount: number | null;
};
export type PublicStudentProfileDto = {
  name: string;
  imageUrl: string | null;
  publicSlug: string;
  university: string;
  studyYear: number;
  bio: string | null;
  treatments: PublicStudentTreatmentDto[];
  reviewData: ProfileReviewData;
  cancellationsLast10: number;
  completedAppointmentsCount: number | null;
};

export const getPublicStudentCatalog = cache(async () => {
  const [treatments, cities] = await Promise.all([
    prisma.treatment.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
    prisma.city.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { name: true, slug: true } }),
  ]);
  return { treatments, cities };
});

const publicProfileWhere = publiclyEligibleStudentProfileWhere();

export const searchPublicStudents = cache(async ({ treatmentSlug, citySlug, page, excludedUserId, language = "ro" }: { treatmentSlug: string; citySlug: string; page: number; excludedUserId?: string; language?: Language }) => {
  const now = new Date();
  await ensureActiveSeriesMaterializedThrough(
    publicBookingWindowEnd(now),
    { treatmentSlug, citySlug, excludedUserId },
    now,
  );
  const blocks = await prisma.studentAvailabilitySlot.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ seriesId: null }, { series: { status: "ACTIVE" } }],
      startsAt: { lt: publicBookingWindowEnd(now) },
      endsAt: { gt: now },
      studentProfile: { ...publicProfileWhere, ...(isPublicDeployment() ? realStudentProfileWhere() : {}), ...(excludedUserId ? { userId: { not: excludedUserId } } : {}) },
      studentLocation: { deletedAt: null, city: { slug: citySlug, isActive: true } },
      offerings: { some: { removedAt: null, studentTreatment: { deletedAt: null, treatment: { slug: treatmentSlug, isActive: true } } } },
    },
    include: {
      studentProfile: {
        select: {
          id: true,
          publicSlug: true,
          university: true,
          studyYear: true,
          bio: true,
          lastRefreshedAt: true,
          profileImage: { select: { id: true, updatedAt: true } },
          user: { select: { id: true, name: true } },
        },
      },
      studentLocation: { include: { city: true } },
      offerings: { where: { removedAt: null }, include: { studentTreatment: { include: { treatment: true } } } },
      appointments: { where: appointmentConsumesCapacityWhere(now), select: { scheduledStartsAt: true, scheduledEndsAt: true } },
    },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });

  const candidates = [];
  for (const block of blocks) {
    const offering = block.offerings.find((item) => item.studentTreatment.treatment.slug === treatmentSlug && !item.studentTreatment.deletedAt);
    if (!offering || !block.studentProfile.publicSlug) continue;
    const choices = generateSmartBookingSlots([{
      id: block.id,
      offeringId: offering.id,
      startsAt: block.startsAt,
      endsAt: block.endsAt,
      treatmentDurationMinutes: offering.studentTreatment.durationMinutes,
      offeredDurationsMinutes: block.offerings.filter((item) => !item.studentTreatment.deletedAt).map((item) => item.studentTreatment.durationMinutes),
      occupied: block.appointments.map((item) => ({ startsAt: item.scheduledStartsAt, endsAt: item.scheduledEndsAt })),
    }], now);
    if (choices.length === 0) continue;
    candidates.push({
      studentProfileId: block.studentProfile.id,
      studentName: block.studentProfile.user.name,
      profileRefreshedAt: block.studentProfile.lastRefreshedAt,
      locationKey: block.studentLocationId,
      firstAvailableAt: choices[0].startsAt,
      tieBreaker: `${block.studentLocation.routeKey}:${offering.id}`,
      value: {
        userId: block.studentProfile.user.id,
        profileId: block.studentProfile.id,
        treatmentId: offering.studentTreatment.id,
        student: {
          name: block.studentProfile.user.name,
          imageUrl: studentProfileImageUrl(block.studentProfile.profileImage),
          publicSlug: block.studentProfile.publicSlug,
          university: block.studentProfile.university,
          studyYear: block.studentProfile.studyYear,
          bio: block.studentProfile.bio,
          treatment: {
            name: offering.studentTreatment.treatment.name,
            slug: offering.studentTreatment.treatment.slug,
            catalogDescription: offering.studentTreatment.treatment.description,
            studentDescription: offering.studentTreatment.description,
            durationMinutes: offering.studentTreatment.durationMinutes,
          },
          city: {
            name: block.studentLocation.city.name,
            slug: block.studentLocation.city.slug,
          },
        },
      },
    });
  }
  const ranked = rankUniquePublicStudents(candidates);
  const totalResults = ranked.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PUBLIC_STUDENTS_PAGE_SIZE));
  const pageStudents = ranked.slice((page - 1) * PUBLIC_STUDENTS_PAGE_SIZE, page * PUBLIC_STUDENTS_PAGE_SIZE);
  if (!pageStudents.length) return { results: [], totalResults, totalPages, page, translationPending: false };

  const [ratings, profiles, bios, descriptions] = await Promise.all([
    getPublicStudentRatings(prisma, { targetUserId: { in: pageStudents.map(({ value }) => value.userId) } }),
    prisma.studentProfile.findMany({
      where: {
        id: { in: pageStudents.map(({ value }) => value.profileId) },
      },
      select: {
        id: true,
        appointments: recentStudentCancellationRecords,
        showCompletedAppointmentsCount: true,
        _count: { select: { appointments: { where: { status: "COMPLETED" } } } },
      },
    }),
    loadContentTranslations(pageStudents.map(({ value }) => ({
      field: "studentProfileId", id: value.profileId, original: value.student.bio,
    })), language),
    loadContentTranslations(pageStudents.map(({ value }) => ({
      field: "studentTreatmentId", id: value.treatmentId, original: value.student.treatment.studentDescription,
    })), language),
  ]);
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  const results = pageStudents.map<PublicStudentSummaryDto>(({ value, firstAvailableAt, locationCount }, index) => {
    const { userId, profileId, student } = value;
    const profile = profilesById.get(profileId);
    return {
      ...student,
      bio: bios[index].text,
      bioContent: bios[index],
      treatment: { ...student.treatment, studentDescription: descriptions[index].text, descriptionContent: descriptions[index] },
      firstAvailableAt,
      locationCount,
      rating: ratings.get(userId) ?? emptyPublicStudentRating,
      cancellationsLast10: countStudentCancellations(profile?.appointments ?? []),
      completedAppointmentsCount: profile?.showCompletedAppointmentsCount ? profile._count.appointments : null,
    };
  });
  return { results, totalResults, totalPages, page, translationPending: [...bios, ...descriptions].some((item) => item.pending) };
});

export const getPublicStudentProfile = cache(async (publicSlug: string, language?: Language) => {
  const now = new Date();
  const through = publicBookingWindowEnd(now);
  const profile = await prisma.studentProfile.findFirst({
    where: { ...publicProfileWhere, publicSlug },
    include: {
      user: { select: { id: true, name: true } },
      profileImage: { select: { id: true, updatedAt: true } },
      appointments: recentStudentCancellationRecords,
    },
  });
  if (!profile?.publicSlug) return null;
  await ensureStudentSeriesMaterializedThrough(profile.id, through, now);
  const [blocks, reviewData, completedAppointmentsCount] = await Promise.all([
    prisma.studentAvailabilitySlot.findMany({
      where: {
        studentProfileId: profile.id,
        status: "ACTIVE",
        startsAt: { lt: through },
        endsAt: { gt: now },
        studentLocation: { deletedAt: null, city: { isActive: true } },
        OR: [{ seriesId: null }, { series: { status: "ACTIVE" } }],
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      include: {
        studentLocation: { include: { city: true } },
        offerings: { where: { removedAt: null, studentTreatment: { deletedAt: null } }, include: { studentTreatment: { include: { treatment: true } } } },
        appointments: {
          where: appointmentConsumesCapacityWhere(now),
          select: { scheduledStartsAt: true, scheduledEndsAt: true },
        },
      },
    }),
    getPublishedProfileReviews(profile.user.id, "STUDENT"),
    profile.showCompletedAppointmentsCount
      ? prisma.appointment.count({ where: { studentProfileId: profile.id, status: "COMPLETED" } })
      : null,
  ]);
  const treatments = getBookablePublicTreatments(blocks, now, through);
  const dto = createPublicStudentProfile(profile, treatments, reviewData, completedAppointmentsCount);
  if (!dto) return null;
  if (!language) return { ...dto, bioContent: null, translationPending: false };

  const treatmentIds = new Map(blocks.flatMap((block) =>
    block.offerings.map(({ studentTreatment }) => [studentTreatment.treatment.slug, studentTreatment.id] as const),
  ));
  const [bio, ...descriptions] = await loadContentTranslations([
    { field: "studentProfileId", id: profile.id, original: profile.bio },
    ...treatments.map((treatment) => ({
      field: "studentTreatmentId" as const,
      id: treatmentIds.get(treatment.slug)!,
      original: treatment.studentDescription,
    })),
  ], language);
  return {
    ...dto,
    bio: bio.text,
    bioContent: bio,
    treatments: dto.treatments.map((treatment, index) => ({
      ...treatment, studentDescription: descriptions[index].text, descriptionContent: descriptions[index],
    })),
    translationPending: bio.pending || descriptions.some((item) => item.pending),
  };
});
