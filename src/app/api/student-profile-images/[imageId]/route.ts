import { studentThumbnail } from "@/lib/profile-images/thumbnail";
import { publiclyEligibleStudentProfileWhere } from "@/lib/student-publication/student-publication-readiness";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type StudentProfileImagePageProps = {
  params: Promise<{ imageId: string }>;
};

const imageIdPattern = /^[a-z0-9_-]{10,64}$/i;

function notFoundResponse() {
  return new Response(null, {
    status: 404,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(
  request: Request,
  { params }: StudentProfileImagePageProps,
) {
  const { imageId } = await params;
  if (!imageIdPattern.test(imageId)) return notFoundResponse();

  const small = new URL(request.url).searchParams.get("thumbnail") === "1";
  const image = await prisma.studentProfileImage.findUnique({
    where: { id: imageId },
    select: {
      id: true,
      data: !small,
      thumbnail: small,
      contentType: true,
      updatedAt: true,
      studentProfile: {
        select: {
          userId: true,
          id: true,
        },
      },
    },
  });

  if (!image) return notFoundResponse();

  const isPublic = Boolean(await prisma.studentProfile.findFirst({
    where: { id: image.studentProfile.id, ...publiclyEligibleStudentProfileWhere() },
    select: { id: true },
  }));

  if (!isPublic) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (session?.user.id !== image.studentProfile.userId) {
      return notFoundResponse();
    }
  }

  const etag = `"${image.id}-${image.updatedAt.getTime()}${small ? "-thumb" : ""}"`;
  const headers = new Headers({
    "Cache-Control": isPublic
      ? "public, no-cache, must-revalidate"
      : "private, no-store",
    "Content-Type": small ? "image/webp" : image.contentType,
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  });

  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers });
  }

  let bytes = small ? image.thumbnail : image.data;
  if (!bytes) {
    // Older uploads are converted once. Never overwrite a concurrent replacement.
    const where = { id: image.id, updatedAt: image.updatedAt };
    const original = await prisma.studentProfileImage.findUnique({ where, select: { data: true } });
    if (!original) return notFoundResponse();
    bytes = await studentThumbnail(original.data).catch(() => null);
    if (!bytes) return notFoundResponse();
    await prisma.studentProfileImage.updateMany({
      where: { ...where, thumbnail: null },
      data: { thumbnail: bytes, updatedAt: image.updatedAt },
    });
  }
  headers.set("Content-Length", String(bytes.byteLength));
  const responseData = Uint8Array.from(bytes);
  return new Response(responseData.buffer, { headers });
}
