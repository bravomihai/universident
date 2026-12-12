import { GraduationCap } from "lucide-react";

import Link from "@/components/navigation/app-link";
import { TranslatableDescription, type DescriptionText } from "@/components/translations/translatable-description";
import { PublicStudentCardFooter } from "@/components/public-students/public-student-card-footer";
import type { RatingSummaryValue } from "@/components/reviews/rating-summary";
import { Card } from "@/components/ui/card";
import { clickableCardClassName, clickableCardLinkClassName } from "@/components/ui/clickable-card-styles";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { publicStudentProfileHref } from "@/lib/public-students/public-student-profile-navigation";
import { getLanguage } from "@/lib/language/server";
import { translator } from "@/lib/language/language";
import { treatmentName } from "@/lib/language/treatments";
import { cn } from "@/lib/utils";
import layout from "./public-student-card-layout.module.css";
import styles from "./public-student-profile-card.module.css";

type ProfileCardStudent = {
  publicSlug: string;
  name: string;
  university: string;
  studyYear: number;
  imageUrl: string | null;
  bio?: string | null;
  bioContent?: DescriptionText;
  treatments: { name: string; slug: string }[];
  refreshedAt: string | null;
  rating?: RatingSummaryValue;
  cancellationsLast10: number;
  completedAppointmentsCount?: number | null;
};

export async function PublicStudentProfileCard({
  student,
  directory = false,
  heading: Heading = directory ? "h2" : "h3",
}: {
  student: ProfileCardStudent;
  directory?: boolean;
  heading?: "h2" | "h3";
}) {
  const language = await getLanguage();
  const t = translator(language);
  const refreshedDate = new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Bucharest",
  });

  return (
    <div className={cn(clickableCardLinkClassName, layout.frame, "relative")}>
      <Link href={publicStudentProfileHref(student.publicSlug)} prefetch={directory ? false : undefined}
        aria-label={t(`Vezi profilul: ${student.name}`, `View profile: ${student.name}`, `Voir le profil de ${student.name}`)}
        className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring" />
      <Card className={cn(clickableCardClassName, layout.frame, styles.card, directory && styles.compact)}>
        <div>
          <div className={styles.top}>
            <ProfileAvatar name={student.name} imageUrl={student.imageUrl} className={styles.avatar} />
          </div>
          <Heading className={styles.name}>{student.name}</Heading>
          <p className={styles.meta}>
            <GraduationCap aria-hidden="true" />
            <span>{student.university}, {t(`anul ${student.studyYear}`, `year ${student.studyYear}`, `année ${student.studyYear}`)}</span>
          </p>
          {student.bio ? <TranslatableDescription key={language} content={student.bioContent ?? { original: student.bio }}
            className={cn(styles.bio, "line-clamp-3")} toggleClassName="relative z-20 mt-1" /> : null}
          {student.treatments.length > 0 ? (
            <ul className={styles.treatments}>
              {student.treatments.map((treatment) => <li key={treatment.slug}>{treatmentName(treatment, language)}</li>)}
            </ul>
          ) : null}
        </div>
        <PublicStudentCardFooter
          lead={student.refreshedAt ? (
            <span>{t("Actualizat", "Updated", "Mis à jour le")} <time dateTime={student.refreshedAt}>{refreshedDate.format(new Date(student.refreshedAt))}</time></span>
          ) : null}
          rating={student.rating}
          cancellationsLast10={student.cancellationsLast10}
          completedAppointmentsCount={student.completedAppointmentsCount}
          className={styles.bottom}
        />
      </Card>
    </div>
  );
}
