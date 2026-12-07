import type { Language } from "./language";
import { treatmentSnapshotName } from "./treatments";
import { hasUiMessage, translateUiMessage, uiMessages } from "./ui-messages";

export function feedbackMessage(language: Language, message: string) {
  if (language === "ro") return message;

  if (hasUiMessage(message)) return translateUiMessage(language, message);

  const ui = uiMessages(language);
  const duration = /^Tratamentul „(.+)” durează (\d+) de minute și nu încape în intervalul de (\d+) de minute\.$/.exec(message);
  if (duration) {
    return ui("Tratamentul „{0}” durează {1} de minute și nu încape în intervalul de {2} de minute.",
      treatmentSnapshotName(duration[1], language), duration[2], duration[3]);
  }

  const seriesLimit = /^Poți avea cel mult (\d+) de serii active\.$/.exec(message);
  if (seriesLimit) return ui("Poți avea cel mult {0} de serii active.", seriesLimit[1]);

  return ui("A apărut o eroare. Încearcă din nou.");
}
