import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";

export function formatLateCancellationReputation(count: number, language: Language = "ro") {
  const ui = uiMessages(language);
  return count === 1
    ? ui("o anulare târzie în ultimele 10 programări")
    : ui("{0} anulări târzii în ultimele 10 programări", count);
}
