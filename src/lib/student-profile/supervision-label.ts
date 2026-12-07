import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";

export function treatmentSupervisionLabel(university: string, language: Language = "ro") {
  const name = university.trim();
  const ui = uiMessages(language);
  return name
    ? ui("Tratament supervizat de un cadru didactic {0}", name)
    : ui("Tratament supervizat de un cadru didactic");
}
