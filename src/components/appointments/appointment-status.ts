import { languageLocale, type Language } from "@/lib/language/language";

export const appointmentStatusLabels = {
  PENDING: "Cerere în așteptare",
  CONFIRMED: "Confirmată",
  REJECTED: "Respinsă",
  SUPERSEDED: "Înlocuită",
  EXPIRED: "Expirată",
  CANCELLED_BY_PATIENT: "Anulată de pacient",
  CANCELLED_BY_STUDENT: "Anulată de student",
  COMPLETED: "Finalizată",
  NO_SHOW: "Neprezentare",
  CLOSED_ACCOUNT_DELETED: "Închisă după ștergerea contului",
} as const;

export function formatAppointmentInterval(
  startsAt: string | Date,
  endsAt: string | Date,
  language: Language = "ro",
  { compact = false } = {},
) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const date = new Intl.DateTimeFormat(languageLocale[language], {
    timeZone: "Europe/Bucharest",
    weekday: compact ? undefined : "long",
    day: "numeric",
    month: compact ? "short" : "long",
    year: "numeric",
  }).format(start);
  const time = new Intl.DateTimeFormat(languageLocale[language], {
    timeZone: "Europe/Bucharest",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return `${date}, ${time.format(start)}–${time.format(end)}`;
}
