import type { Language } from "@/lib/language/language";

export function publicStudentDirectoryHref(page = 1) {
  return page > 1 ? `/studenti?pagina=${page}` : "/studenti";
}

function quantityLabel(count: number, singular: string, plural: string) {
  if (count === 1) return "1 " + singular;
  const remainder = count % 100;
  const separator = remainder >= 20 || (count >= 100 && remainder === 0) ? " de " : " ";
  return count + separator + plural;
}

export function completedAppointmentCountLabel(count: number, language: Language = "ro") {
  if (language === "en") return `${count} completed appointment${count === 1 ? "" : "s"}`;
  if (language === "fr") return `${count} rendez-vous terminé${count === 1 ? "" : "s"}`;
  return quantityLabel(count, "programare finalizată", "programări finalizate");
}
