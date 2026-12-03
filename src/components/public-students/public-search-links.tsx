import { NavigationLink } from "@/components/ui/navigation-link";
import { getSeoSearchCombinations } from "@/lib/seo/public-data";
import { getLanguage } from "@/lib/language/server";
import { translator } from "@/lib/language/language";
import { treatmentName } from "@/lib/language/treatments";

export async function PublicSearchLinks() {
  const language = await getLanguage();
  const t = translator(language);
  const combinations = await getSeoSearchCombinations();
  if (!combinations.length) return null;
  return (
    <nav aria-labelledby="available-searches-title" className="space-y-4">
      <h2 id="available-searches-title" className="card-adjacent text-xl font-semibold">{t("Tratamente disponibile în orașe", "Treatments by city", "Soins disponibles par ville")}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {combinations.map((entry) => (
          <li key={entry.href}>
            <NavigationLink href={entry.href} prefetch={false} className="h-auto w-full justify-between whitespace-normal text-sm">
              {treatmentName(entry.treatment, language)} {t("în", "in", "à")} {entry.city.name}
            </NavigationLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
