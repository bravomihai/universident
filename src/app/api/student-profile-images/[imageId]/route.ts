import { UserRole } from "@/generated/prisma/enums";
import { authorizeAccountRequest } from "@/lib/api/account-request";
import { prisma } from "@/lib/prisma";
import { photoNotFound, photoResponse } from "@/lib/profile-images/response";
import { sanitizationVersion } from "@/lib/profile-images/sanitize";
import { publiclyEligibleStudentProfileWhere } from "@/lib/student-publication/student-publication-readiness";

type Props = { params: Promise<{ imageId: string }> };

export async function GET(request: Request, { params }: Props) {
  const { imageId } = await params;
  if (!/^[a-z0-9_-]{10,64}$/i.test(imageId)) return photoNotFound();

  const small = new URL(request.url).searchParams.get("thumbnail") === "1";
  const where = { id: imageId, sanitizationVersion };
  const select = { data: !small, thumbnail: small, updatedAt: true } as const;
  let image = await prisma.studentProfileImage.findFirst({
    where: { ...where, studentProfile: publiclyEligibleStudentProfileWhere() },
    select,
  });
  const isPublic = !!image;
  if (!image) {
    const viewer = await authorizeAccountRequest(request, { roles: [UserRole.STUDENT] });
    if (!viewer.ok) return photoNotFound();
    image = await prisma.studentProfileImage.findFirst({
      where: { ...where, studentProfile: { userId: viewer.user.id } },
      select,
    });
  }
  if (!image) return photoNotFound();

  return photoResponse(small ? image.thumbnail : image.data, {
    request, id: imageId, updatedAt: image.updatedAt, small, isPublic,
  });
}
