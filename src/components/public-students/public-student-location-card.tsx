import { MapPin, UserRound } from "lucide-react";
import Link from "@/components/navigation/app-link";

import {
  clickableCardClassName,
  clickableCardIndicatorClassName,
  clickableCardLinkClassName,
} from "@/components/ui/clickable-card-styles";
import { publicStudentBookingHref } from "@/lib/public-students/public-student-booking-links";
import type { PublicStudentLocationDto } from "@/lib/public-students/public-student-service";
import { treatmentSupervisionLabel } from "@/lib/student-profile/supervision-label";
import { translator, type Language } from "@/lib/language/language";
import { cn } from "@/lib/utils";

export function PublicStudentLocationCard({
  studentSlug,
  treatmentSlug,
  treatmentName,
  location,
  university,
  language = "ro",
}: {
  studentSlug: string;
  treatmentSlug: string;
  treatmentName: string;
  location: PublicStudentLocationDto;
  university: string;
  language?: Language;
}) {
  const t = translator(language);
  const supervision = t(
    treatmentSupervisionLabel(university),
    `Care supervised by a member of the teaching staff at ${university}`,
    `Soins supervisés par un membre de l’équipe enseignante de ${university}`,
  );
  return (
    <Link
      href={publicStudentBookingHref(studentSlug, treatmentSlug, location.city.slug, location.routeKey)}
      className={clickableCardLinkClassName}
      style={{ borderRadius: "0.75rem" }}
      aria-label={t(
        `Alege o programare pentru ${treatmentName} la ${location.name}, ${location.city.name}. ${supervision}.`,
        `Book ${treatmentName} at ${location.name}, ${location.city.name}. ${supervision}.`,
        `Prendre rendez-vous pour ${treatmentName} à ${location.name}, ${location.city.name}. ${supervision}.`,
      )}
    >
      <div className={cn(clickableCardClassName, "rounded-xl border bg-muted/15 p-4")}>
        <p className="flex items-start gap-1.5 font-medium">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{location.name} · {location.city.name}</span>
        </p>
        <p className="mt-1 pl-5 text-sm text-muted-foreground">{location.address}</p>
        <p className="mt-3 flex items-start gap-1.5 border-t pt-3 text-sm text-muted-foreground">
          <UserRound className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{supervision}</span>
        </p>
        <span className="mt-3 flex items-center justify-between gap-3 text-sm font-semibold text-foreground">
          {t("Alege o programare", "Book an appointment", "Prendre rendez-vous")}
          <span className={clickableCardIndicatorClassName} aria-hidden="true">{">"}</span>
        </span>
      </div>
    </Link>
  );
}
