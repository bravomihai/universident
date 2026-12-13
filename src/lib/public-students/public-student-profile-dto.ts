import type { AppointmentStatus } from "@/generated/prisma/enums";
import { countStudentCancellations } from "@/lib/appointments/cancellation-reputation";
import type {
  PublicStudentProfileDto,
  PublicStudentTreatmentDto,
} from "@/lib/public-students/public-student-service";
import type { ProfileReviewData } from "@/lib/reviews/profile-review-service";
import {
  studentProfileImageUrl,
  type StudentProfileImageReference,
} from "@/lib/student-profile/student-profile-image";

type Profile = {
  user: { name: string };
  publicSlug: string | null;
  university: string;
  studyYear: number;
  bio: string | null;
  showCompletedAppointmentsCount: boolean;
  profileImage: StudentProfileImageReference | null;
  // The server query supplies only the ten most recent confirmed appointments.
  appointments: readonly { status: AppointmentStatus }[];
};

export function createPublicStudentProfile(
  profile: Profile,
  treatments: PublicStudentTreatmentDto[],
  reviewData: ProfileReviewData,
  completedAppointmentsCount: number | null = null,
): PublicStudentProfileDto | null {
  if (!profile.publicSlug) return null;

  // Expose only the aggregate, never appointment records or patient details.
  return {
    name: profile.user.name,
    imageUrl: studentProfileImageUrl(profile.profileImage),
    publicSlug: profile.publicSlug,
    university: profile.university,
    studyYear: profile.studyYear,
    bio: profile.bio,
    treatments,
    reviewData,
    completedAppointmentsCount: profile.showCompletedAppointmentsCount ? completedAppointmentsCount : null,
    cancellationsLast10: countStudentCancellations(profile.appointments),
  };
}
