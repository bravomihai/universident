import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";

export function formatStudentCancellationReputation(count: number, language: Language = "ro") {
  const ui = uiMessages(language);
  return count === 1
    ? ui("o anulare în ultimele 10 programări confirmate")
    : ui("{0} anulări în ultimele 10 programări confirmate", count);
}
