import {
  CalendarClock,
  Clock3,
  GraduationCap,
  MapPin,
} from "lucide-react";
import Link from "@/components/navigation/app-link";
import { TranslatableDescription } from "@/components/translations/translatable-description";

import { PublicStudentAvatar } from "@/components/public-students/public-student-avatar";
import { PublicStudentCardFooter } from "@/components/public-students/public-student-card-footer";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  clickableCardClassName,
  clickableCardLinkClassName,
} from "@/components/ui/clickable-card-styles";
import type { PublicStudentSummaryDto } from "@/lib/public-students/public-student-service";
import { publicStudentBookingHref } from "@/lib/public-students/public-student-booking-links";
import { cn } from "@/lib/utils";
import { getLanguage } from "@/lib/language/server";
import { translator } from "@/lib/language/language";
import { catalogDescriptionText, treatmentName } from "@/lib/language/treatments";

import layout from "./public-student-card-layout.module.css";

type PublicStudentResultCardProps = {
  student: PublicStudentSummaryDto;
  treatmentSlug: string;
};

function compactBio(bio: string) {
  const normalized = bio.trim().replace(/\s+/g, " ");
  return normalized.length > 180
    ? `${normalized.slice(0, 177).trimEnd()}...`
    : normalized;
}

export async function PublicStudentResultCard({
  student,
  treatmentSlug,
}: PublicStudentResultCardProps) {
  const language = await getLanguage();
  const t = translator(language);
  const availabilityFormatter = new Intl.DateTimeFormat(language, {
    timeZone: "Europe/Bucharest",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const { locationCount, city, studyYear } = student;
  const profileHref = publicStudentBookingHref(student.publicSlug, treatmentSlug, student.city.slug);

  return (
    <div className={cn(clickableCardLinkClassName, layout.frame, "relative")}>
      <Link href={profileHref}
        aria-label={t(`Alege o programare cu ${student.name}`, `Book with ${student.name}`, `Prendre rendez-vous avec ${student.name}`)}
        className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring" />
      <Card className={cn("public-student-card gap-0", clickableCardClassName, layout.frame)}>
        <div className="flex flex-1 flex-col gap-(--card-spacing)">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <PublicStudentAvatar
                  name={student.name}
                  imageUrl={student.imageUrl}
                />
                <div className="min-w-0 space-y-1">
                  <h2 className="break-words text-lg font-semibold leading-tight">
                    {student.name}
                  </h2>
                  <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
                    <GraduationCap
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {student.university}, {t(`anul ${studyYear}`, `year ${studyYear}`, `année ${studyYear}`)}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            {student.bio ? (
              <div>
                <TranslatableDescription key={language} content={{
                  ...student.bioContent,
                  original: compactBio(student.bioContent?.original ?? student.bio),
                  translation: student.bioContent?.translation ? compactBio(student.bioContent.translation) : null,
                }} className="text-sm text-muted-foreground" toggleClassName="relative z-20 mt-1" />
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="heading-actions flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{treatmentName(student.treatment, language)}</h3>
                <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock3 className="size-4" aria-hidden="true" />
                  {student.treatment.durationMinutes} min
                </span>
              </div>
              <TranslatableDescription key={language}
                content={student.treatment.descriptionContent?.original ? student.treatment.descriptionContent : catalogDescriptionText(student.treatment, language)}
                className="whitespace-pre-line break-words text-sm text-muted-foreground" toggleClassName="relative z-20 mt-1" />
            </div>

            <div className="rounded-xl border bg-muted/15 p-3">
              <p className="flex items-start gap-1.5 font-medium">
                <MapPin
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {locationCount === 1
                    ? t(`O locație disponibilă în ${city.name}`, `One location available in ${city.name}`, `Un lieu disponible à ${city.name}`)
                    : t(`${locationCount} locații disponibile în ${city.name}`, `${locationCount} locations available in ${city.name}`, `${locationCount} lieux disponibles à ${city.name}`)}
                </span>
              </p>
              <p className="mt-2 flex items-start gap-1.5 pl-5 text-sm text-muted-foreground">
                <CalendarClock
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {t("Prima oră liberă:", "First available time:", "Premier créneau disponible :")} {availabilityFormatter.format(student.firstAvailableAt)}
                </span>
              </p>
            </div>
          </CardContent>
        </div>
        <PublicStudentCardFooter
          lead={<p className="text-sm font-semibold text-foreground">{t("Alege o programare", "Book an appointment", "Prendre rendez-vous")}</p>}
          rating={student.rating}
          cancellationsLast10={student.cancellationsLast10}
          completedAppointmentsCount={student.completedAppointmentsCount}
          className={cn("mx-(--card-spacing) border-t pt-4", layout.searchFooter)}
        />
      </Card>
    </div>
  );
}
