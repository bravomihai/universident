import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";

export function formatUnreadAppointmentNotifications(count: number, language: Language = "ro") {
  const ui = uiMessages(language);
  if (count === 0) return ui("Nicio notificare nouă");
  if (count === 1) return ui("O notificare nouă");
  return ui("{0} notificări noi", count);
}
