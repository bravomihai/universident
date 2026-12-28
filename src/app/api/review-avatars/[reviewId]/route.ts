import { publiclyEligibleStudentProfileWhere } from "@/lib/student-publication/student-publication-readiness";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { photoNotFound, photoResponse } from "@/lib/profile-images/response";
import { sanitizationVersion } from "@/lib/profile-images/sanitize";
import { reviewAvatarAccessWhere } from "@/lib/reviews/review-avatar-access";

type Props = { params: Promise<{ reviewId: string }> };

export async function GET(request: Request, { params }: Props) {
  const { reviewId } = await params;
  if (!/^[a-z0-9_-]{10,64}$/i.test(reviewId)) return photoNotFound();

  const session = await auth.api.getSession({ headers: request.headers });
  const where = reviewAvatarAccessWhere(reviewId, session?.user);
  if (!where) return photoNotFound();

  const image = await prisma.studentProfileImage.findFirst({
    where: {
      sanitizationVersion,
      studentProfile: {
        AND: [publiclyEligibleStudentProfileWhere(), { user: { reviewsAuthored: { some: where } } }],
      },
    },
    select: { thumbnail: true },
  });
  return photoResponse(image?.thumbnail ?? null);
}
