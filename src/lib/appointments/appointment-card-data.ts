import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";
import { policyConfirmations } from "@/lib/account/policy-confirmations";
import { patientProfileImageUrl } from "@/lib/patient/patient-profile-image";
import { studentProfileImageUrl } from "@/lib/student-profile/student-profile-image";

type ImageReference = { id: string; updatedAt: Date } | null;
type Rating = { rating: number };

export type AppointmentCardSource = {
  routeSlug: string;
  chatSlug: string;
  version: number;
  status: string;
  participantDeleted?: boolean;
  confirmedAt?: Date | string | null;
  scheduledStartsAt: Date | string;
  scheduledEndsAt: Date | string;
  patientNameSnapshot: string;
  studentNameSnapshot: string;
  patientAgeAtAppointment: number | null;
  treatmentNameSnapshot: string;
  locationNameSnapshot: string;
  locationAddressSnapshot: string;
  studentUniversitySnapshot: string;
  patientNote: string | null;
  statusReason: string | null;
  patientProfile: {
    profileSlug: string;
    profileImage: ImageReference;
    user: { reviewsReceived: Rating[] };
  };
  studentProfile: {
    publicSlug: string | null;
    isPublished: boolean;
    university: string;
    studyYear: number;
    profileImage: ImageReference;
    user: {
      role: string;
      emailVerified: boolean;
      signupPolicyVersion: string | null;
      signupPolicyConfirmedAt: Date | string | null;
      _count: { policyConfirmations: number };
      reviewsReceived: Rating[];
    };
  };
  reviews: Array<{
    authorRole: string;
    rating?: number;
    comment?: string | null;
    publishedAt?: Date | string | null;
  }>;
};

// Only call for appointments already authorized by the private service. This
// is presentation data, not a replacement for profile/image route permissions.
export function appointmentCounterpart(appointment: AppointmentCardSource, role: "PATIENT" | "STUDENT", language: Language = "ro") {
  const ui = uiMessages(language);
  const label = ui(role === "PATIENT" ? "Student" : "Pacient");
  const name = role === "PATIENT" ? appointment.studentNameSnapshot : appointment.patientNameSnapshot;
  if (appointment.participantDeleted) {
    return { label, name: name === "Cont șters" ? ui("Cont șters") : name, subtitle: "", href: null, imageUrl: null, summary: { averageRating: null, reviewCount: 0 } };
  }
  const student = appointment.studentProfile;
  const patient = appointment.patientProfile;
  const declared = student.user._count.policyConfirmations > 0 ||
    (student.user.signupPolicyVersion === policyConfirmations.studentDeclaration.version && Boolean(student.user.signupPolicyConfirmedAt));
  const publicStudent = Boolean(student.publicSlug && student.isPublished && declared && student.university.trim() &&
    student.studyYear >= 1 && student.studyYear <= 6 && student.user.role === "STUDENT" && student.user.emailVerified);
  const ratings = role === "PATIENT" ? student.user.reviewsReceived : patient.user.reviewsReceived;
  return {
    label,
    name,
    subtitle: role === "PATIENT"
      ? [student.university, student.studyYear ? ui("Anul {0}", student.studyYear) : null].filter(Boolean).join(" · ")
      : appointment.patientAgeAtAppointment === null ? "" : ui("{0} ani la programare", appointment.patientAgeAtAppointment),
    href: role === "PATIENT"
      ? publicStudent ? `/studenti/${encodeURIComponent(student.publicSlug!)}` : null
      : `/pacienti/${encodeURIComponent(patient.profileSlug)}`,
    imageUrl: role === "PATIENT"
      ? publicStudent ? studentProfileImageUrl(student.profileImage) : null
      : patientProfileImageUrl(patient.profileImage),
    summary: {
      averageRating: ratings.length ? ratings.reduce((sum, review) => sum + review.rating, 0) / ratings.length : null,
      reviewCount: ratings.length,
    },
  };
}

export type AppointmentCounterpart = ReturnType<typeof appointmentCounterpart>;
