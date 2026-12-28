import { UserRole } from "@/generated/prisma/enums";
import { authorizeAccountRequest } from "@/lib/api/account-request";
import { patientProfileAccessWhere } from "@/lib/patient/patient-profile-access";
import { prisma } from "@/lib/prisma";
import { photoNotFound, photoResponse } from "@/lib/profile-images/response";
import { sanitizationVersion } from "@/lib/profile-images/sanitize";

type Props = { params: Promise<{ imageId: string }> };

export async function GET(request: Request, { params }: Props) {
  const authorization = await authorizeAccountRequest(request, {
    roles: [UserRole.PATIENT, UserRole.STUDENT],
  });
  if (!authorization.ok) return photoNotFound();

  const { imageId } = await params;
  if (!/^[a-z0-9_-]{10,64}$/i.test(imageId)) return photoNotFound();

  const small = new URL(request.url).searchParams.get("thumbnail") === "1";
  const image = await prisma.patientProfileImage.findFirst({
    where: {
      id: imageId,
      sanitizationVersion,
      patientProfile: patientProfileAccessWhere(authorization.user),
    },
    select: { data: !small, thumbnail: small },
  });
  if (!image) return photoNotFound();
  return photoResponse(small ? image.thumbnail : image.data);
}
