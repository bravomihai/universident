import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getUiMessages } from "@/lib/language/server";
import { ProfileImageForm } from "@/components/account/profile-image-form";
import { ProfileIncompleteNotice } from "@/components/account/profile-incomplete-notice";
import { PatientProfileForm } from "@/components/patient/patient-profile-form";
import { ProfileReviewList } from "@/components/reviews/profile-review-list";
import { RatingStars } from "@/components/reviews/rating-summary";
import { Card, CardContent } from "@/components/ui/card";
import { UserRole } from "@/generated/prisma/enums";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { listAppointmentsForUser } from "@/lib/appointments/appointment-service";
import { patientProfileImageUrl } from "@/lib/patient/patient-profile-image";
import { prisma } from "@/lib/prisma";
import { getPublishedProfileReviews } from "@/lib/reviews/profile-review-service";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Profil pacient") };
}

export default async function PatientProfilePage() {
  const ui = await getUiMessages();
  const session = await requireAccountPageSession();
  if (session.user.role !== UserRole.PATIENT) redirect("/cont");
  const result = await listAppointmentsForUser(session.user.id, UserRole.PATIENT);
  const reviewData = await getPublishedProfileReviews(session.user.id, "PATIENT");
  const dateOfBirth = result.patientProfile?.dateOfBirth?.toISOString().slice(0, 10) ?? "";
  const bio = result.patientProfile?.bio ?? "";
  const lateCancellationsLast10 = result.reputation?.lateCancellationsLast10 ?? 0;
  const image = await prisma.patientProfileImage.findFirst({
    where: { patientProfile: { userId: session.user.id } },
    select: { id: true, updatedAt: true },
  });
  const imageUrl = patientProfileImageUrl(image);
  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-5xl space-y-6">
        <header className="card-adjacent min-w-0 space-y-3">
          <div className="flex items-center gap-3 sm:gap-4">
            <ProfileImageForm
              name={session.user.name}
              initialImageUrl={imageUrl}
              uploadUrl="/api/profil-pacient/image"
            />
            <h1 className="min-w-0">{session.user.name}</h1>
          </div>
          <div>
            <RatingStars {...reviewData.summary} reputation={{ count: lateCancellationsLast10, role: "PATIENT", showDetails: true }} />
          </div>
        </header>

        <Card>
          <CardContent className="space-y-4">
            {!dateOfBirth ? (
              <ProfileIncompleteNotice>{ui("Adaugă data nașterii ca să poți solicita o programare.")}</ProfileIncompleteNotice>
            ) : null}
            <PatientProfileForm
              initialName={session.user.name}
              initialDateOfBirth={dateOfBirth}
              initialBio={bio}
            />
          </CardContent>
        </Card>

        <ProfileReviewList data={reviewData} showDescription={false} title={ui("Recenziile tale")} />
      </div>
    </main>
  );
}
