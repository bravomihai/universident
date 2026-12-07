import enLocale from "@fullcalendar/react/locales/en-gb";
import frLocale from "@fullcalendar/react/locales/fr";
import roLocale from "@fullcalendar/react/locales/ro";

import { languageLocale, type Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";

export const calendarLocale = {
  ro: {
    ...roLocale,
    timedText: "Cu oră",
    eventsHint: "Evenimente",
    closeHint: "Închide",
    navLinkHint: "Mergi la $0",
  },
  en: enLocale,
  fr: {
    ...frLocale,
    timedText: "Avec horaire",
    eventsHint: "Événements",
    closeHint: "Fermer",
    navLinkHint: "Aller au $0",
  },
};

export type VisibleCalendarRange = { start: Date; end: Date; type: string };

export function calendarNavigationLabel(
  range: VisibleCalendarRange,
  daysFromToday: number,
  language: Language,
) {
  const ui = uiMessages(language);
  const dayLabel = new Intl.DateTimeFormat(languageLocale[language], {
    timeZone: "Europe/Bucharest",
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  if (range.type === "timeGridDay") {
    if (daysFromToday === 0) return ui("Azi");
    if (daysFromToday === 1) return ui("Mâine");
    if (daysFromToday === 2) return ui("Poimâine");
    return dayLabel.format(range.start);
  }

  const lastDay = new Date(range.end.getTime() - 86_400_000);
  return `${dayLabel.format(range.start)} – ${dayLabel.format(lastDay)}`;
}
