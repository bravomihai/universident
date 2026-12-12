import Link from "@/components/navigation/app-link";
import { getUiMessages, getLanguage } from "@/lib/language/server";
import { missingAccountPolicy } from "@/lib/account/policy-confirmation-service";
import type { Metadata } from "next";

import { StudentProfileForm } from "@/components/student/student-profile-form";
import { StudentProfileImageForm } from "@/components/student/student-profile-image-form";
import { StudentPublicationControl } from "@/components/student/student-publication-control";
import { ProfileReviewList } from "@/components/reviews/profile-review-list";
import { RatingStars } from "@/components/reviews/rating-summary";
import { CancellationReputationLabel } from "@/components/reviews/cancellation-reputation-label";
import { Card, CardContent } from "@/components/ui/card";
import { UserRole } from "@/generated/prisma/enums";
import { listAppointmentsForUser } from "@/lib/appointments/appointment-service";
import { formatStudentCancellationReputation } from "@/lib/appointments/student-reputation-label";
import { prisma } from "@/lib/prisma";
import { getPublishedProfileReviews } from "@/lib/reviews/profile-review-service";
import { requireStudentPageSession } from "@/lib/student/student-page-session";
import { studentProfileImageUrl } from "@/lib/student-profile/student-profile-image";
import { getStudentPublicationReadiness } from "@/lib/student-publication/student-publication-readiness";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return {
    title: ui("Profil profesional"),
    description: ui("Configurează profilul tău profesional pe Universident."),
};
}

const legacyUniversitySlugs: Record<string, string> = {
    "umf cluj": "umf-iuliu-hatieganu-cluj-napoca",
};

function normalizeUniversityName(value: string) {
    return value.trim().toLocaleLowerCase("ro-RO").replace(/\s+/g, " ");
}

export default async function StudentProfilePage() {
  const ui = await getUiMessages();
  const language = await getLanguage();
    const session = await requireStudentPageSession();

    const [profile, reviewData, universities, appointmentData, publication] = await Promise.all([
        prisma.studentProfile.findUnique({
            where: {
                userId: session.user.id,
            },
            select: {
                university: true,
                studyYear: true,
                bio: true,
                showCompletedAppointmentsCount: true,
                profileImage: {
                    select: { id: true, updatedAt: true },
                },
            },
        }),
        getPublishedProfileReviews(session.user.id, "STUDENT"),
        prisma.university.findMany({
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { shortName: "asc" }],
            select: {
                slug: true,
                shortName: true,
                fullName: true,
            },
        }),
        listAppointmentsForUser(session.user.id, UserRole.STUDENT),
        getStudentPublicationReadiness(session.user.id),
    ]);
    const normalizedProfileUniversity = profile?.university
        ? normalizeUniversityName(profile.university)
        : null;
    const initialUniversitySlug = normalizedProfileUniversity
        ? universities.find(
            (university) =>
                normalizeUniversityName(university.shortName) ===
                normalizedProfileUniversity,
        )?.slug ?? legacyUniversitySlugs[normalizedProfileUniversity] ?? null
        : null;
    const needsDeclaration = await missingAccountPolicy(session.user);
    const initialImageUrl = studentProfileImageUrl(profile?.profileImage);
    const cancellationsLast10 = appointmentData.studentReputation?.cancellationsLast10 ?? 0;

    return (
        <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
            <div className="w-full max-w-6xl space-y-6">
                {needsDeclaration ? (
                    <p className="rounded-xl border bg-muted/20 p-4 text-sm">
                        {ui("După ce ai revizuit profilul,")}{" "}<Link href="/confirma-reguli" className="font-medium underline underline-offset-4">{ui("confirmă corectitudinea informațiilor >")}</Link>
                    </p>
                ) : null}

                <header className="card-adjacent min-w-0 space-y-3">
                    <div className="flex items-center gap-3 sm:gap-4">
                        <StudentProfileImageForm
                            name={session.user.name}
                            hasProfile={Boolean(profile)}
                            initialImageUrl={initialImageUrl}
                        />
                        <h1 className="min-w-0">{session.user.name}</h1>
                    </div>
                    <div>
                        <RatingStars {...reviewData.summary} />
                        <CancellationReputationLabel
                          count={cancellationsLast10}
                          value={formatStudentCancellationReputation(cancellationsLast10, language)}
                        />
                    </div>
                </header>

                <Card id="date-profesionale">
                    <CardContent>
                        <StudentProfileForm
                            initialName={session.user.name}
                            initialProfile={
                                profile
                                    ? {
                                        universitySlug: initialUniversitySlug,
                                        studyYear: profile.studyYear,
                                        bio: profile.bio,
                                        showCompletedAppointmentsCount: profile.showCompletedAppointmentsCount,
                                    }
                                    : null
                            }
                            universities={universities}
                        />
                    </CardContent>
                </Card>

                <Card id="vizibilitate-publica">
                    <CardContent>
                        <StudentPublicationControl
                            initialState={{
                                isPublished: publication.isPublished,
                                isPubliclyVisible: publication.isPubliclyVisible,
                                canPublish: publication.canPublish,
                                publicPath: publication.publicSlug ? `/studenti/${publication.publicSlug}` : null,
                                missingRequirements: publication.missingRequirements,
                            }}
                        />
                    </CardContent>
                </Card>

                <ProfileReviewList data={reviewData} showDescription={false} title={ui("Recenziile tale")} />
            </div>
        </main>
    );
}
