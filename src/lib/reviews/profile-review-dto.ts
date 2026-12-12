export type ProfileOwnerRole = "PATIENT" | "STUDENT";

export type PublishedProfileReview = {
  id: string;
  rating: number;
  comment: string | null;
  publishedAt: Date;
  treatmentName: string;
  appointmentDate: Date;
  reviewerLabel: string;
  reviewerImageUrl: string | null;
};

type ReviewImageReference = { updatedAt: Date };

type ProfileReviewSource = {
  id: string;
  rating: number;
  comment: string | null;
  publishedAt: Date | null;
  author: {
    name: string;
    patientProfile: { profileImage: ReviewImageReference | null } | null;
    studentProfile: { profileImage: ReviewImageReference | null } | null;
  };
  appointment: {
    treatmentNameSnapshot: string;
    scheduledStartsAt: Date;
  };
};

export function createPublishedProfileReview(
  review: ProfileReviewSource,
  targetRole: ProfileOwnerRole,
): PublishedProfileReview | null {
  if (!review.publishedAt) return null;

  const image = targetRole === "STUDENT"
    ? review.author.patientProfile?.profileImage
    : review.author.studentProfile?.profileImage;

  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    publishedAt: review.publishedAt,
    treatmentName: review.appointment.treatmentNameSnapshot,
    appointmentDate: review.appointment.scheduledStartsAt,
    reviewerLabel: review.author.name,
    reviewerImageUrl: image
      ? `/api/review-avatars/${encodeURIComponent(review.id)}?v=${image.updatedAt.getTime()}`
      : null,
  };
}
