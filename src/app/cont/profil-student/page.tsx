import Link from "@/components/navigation/app-link";
import { getUiMessages, getLanguage } from "@/lib/language/server";
import { missingAccountPolicy } from "@/lib/account/policy-confirmation-service";
import { GraduationCap } from "lucide-react";
import type { Metadata } from "next";

import { StudentProfileForm } from "@/components/student/student-profile-form";
import { StudentProfileImageForm } from "@/components/student/student-profile-image-form";
import { CancellationReputationLabel } from "@/components/reviews/cancellation-reputation-label";
import { ProfileReviewList } from "@/components/reviews/profile-review-list";
import { RatingSummaryLink } from "@/components/reviews/rating-summary";
import { BackLink } from "@/components/ui/back-link";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { UserRole } from "@/generated/prisma/enums";
import { listAppointmentsForUser } from "@/lib/appointments/appointment-service";
import { formatStudentCancellationReputation } from "@/lib/appointments/student-reputation-label";
import { prisma } from "@/lib/prisma";
import { getPublishedProfileReviews } from "@/lib/reviews/profile-review-service";
import { requireStudentPageSession } from "@/lib/student/student-page-session";
import { studentProfileImageUrl } from "@/lib/student-profile/student-profile-image";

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
  const language = await getLanguage();
  const ui = await getUiMessages();
    const session = await requireStudentPageSession();

    const [profile, reviewData, universities, appointmentData] = await Promise.all([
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
        <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
            <div className="w-full max-w-6xl space-y-6">
                <BackLink />
                {needsDeclaration ? (
                    <p className="rounded-xl border bg-muted/20 p-4 text-sm">
                        {ui("După ce ai revizuit profilul,")}{" "}<Link href="/confirma-reguli" className="font-medium underline underline-offset-4">{ui("confirmă corectitudinea informațiilor >")}</Link>
                    </p>
                ) : null}

                <div className="card-adjacent space-y-2">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex size-10 items-center justify-center rounded-full border bg-card">
                            <GraduationCap className="size-5" aria-hidden="true" />
                        </span>
                        <h1 className="text-3xl font-semibold tracking-tight">
                            {ui("Date generale")}
                        </h1>
                    </div>

                    <p className="text-muted-foreground">
                        {ui("Gestionează informațiile profesionale valabile pentru toate locațiile și tratamentele tale.")}
                    </p>
                    <RatingSummaryLink summary={reviewData.summary} href="#recenzii" />
                    <div>
                        <CancellationReputationLabel
                            count={cancellationsLast10}
                            value={formatStudentCancellationReputation(cancellationsLast10, language)}
                        />
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>{ui("Fotografie de profil")}</CardTitle>
                        <CardDescription>
                            {ui("Fotografia apare în rezultate și pe profilul tău public. Dacă nu adaugi una, vor fi afișate inițialele numelui.")}
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <StudentProfileImageForm
                            name={session.user.name}
                            hasProfile={Boolean(profile)}
                            initialImageUrl={initialImageUrl}
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>{ui("Informații profesionale")}</CardTitle>

                        <CardDescription>
                            {ui("Completează universitatea, anul de studiu și o scurtă descriere profesională.")}
                        </CardDescription>
                    </CardHeader>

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

                <ProfileReviewList data={reviewData} title={ui("Recenziile tale")} />
            </div>
        </main>
    );
}
