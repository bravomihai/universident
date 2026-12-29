import type { Prisma } from "@/generated/prisma/client";
import { AppointmentReviewAuthorRole, UserRole } from "@/generated/prisma/enums";
import { patientProfileAccessWhere } from "@/lib/patient/patient-profile-access";

type ReviewAvatarViewer = {
  id: string;
  role: UserRole;
  emailVerified: boolean;
};

export function reviewAvatarAccessWhere(
  reviewId: string,
  viewer?: ReviewAvatarViewer,
): Prisma.AppointmentReviewWhereInput | null {
  if (!viewer?.emailVerified || !viewer.id ||
      (viewer.role !== UserRole.PATIENT && viewer.role !== UserRole.STUDENT)) return null;

  // Only private patient profiles display photos of student reviewers.
  return {
    id: reviewId,
    publishedAt: { not: null },
    authorRole: AppointmentReviewAuthorRole.STUDENT,
    target: { patientProfile: patientProfileAccessWhere(viewer) },
  };
}
