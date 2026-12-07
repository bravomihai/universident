import { languageLocale, type Language } from "@/lib/language/language";
import { treatmentName } from "@/lib/language/treatments";
import { uiMessages } from "@/lib/language/ui-messages";
import { canonicalUrl } from "./config";
import { platformDescription } from "./public-answers";
import { parseStudentsQuery, type StudentsQuery } from "./student-search";
import { publicStudentSearchHref } from "@/lib/public-students/public-student-search-pagination";

export type StructuredData = Record<string, unknown>;
const websiteId = canonicalUrl("/#website");

export function serializeJsonLd(data: StructuredData) {
  // Names may contain HTML. JSON.stringify alone does not escape </script>.
  const escaped: Record<string, string> = {
    "<": "\\u003c", ">": "\\u003e", "&": "\\u0026", "\u2028": "\\u2028", "\u2029": "\\u2029",
  };
  return JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (character) => escaped[character]);
}

export function homeStructuredData(language: Language = "ro"): StructuredData {
  const ui = uiMessages(language);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite", "@id": websiteId, url: canonicalUrl("/"),
        name: "Universident", inLanguage: languageLocale[language], description: ui(platformDescription),
      },
      {
        "@type": "WebPage", "@id": canonicalUrl("/#webpage"), url: canonicalUrl("/"),
        name: ui("Universident — tratamente dentare cu studenți, sub supervizare"),
        inLanguage: languageLocale[language], description: ui(platformDescription), isPartOf: { "@id": websiteId },
      },
    ],
  };
}

// Only the narrow, publicly eligible SEO projection is passed by the page.
// No patient reviews, account identifiers or appointment data are serialized.
export function studentProfileStructuredData(profile: {
  publicSlug: string | null;
  university: string;
  studyYear: number;
  user: { name: string };
} | null, language: Language = "ro"): StructuredData | null {
  const ui = uiMessages(language);
  if (!profile?.publicSlug) return null;
  const url = canonicalUrl(`/studenti/${encodeURIComponent(profile.publicSlug)}`);
  return {
    "@context": "https://schema.org", "@type": "ProfilePage", "@id": `${url}#profile`,
    url, name: profile.user.name, inLanguage: languageLocale[language], isPartOf: { "@id": websiteId },
    mainEntity: {
      "@type": "Person", "@id": `${url}#student`, url, name: profile.user.name,
      description: ui("Student la medicină dentară, anul {0} la {1}.", profile.studyYear, profile.university),
    },
  };
}

export function studentSearchStructuredData({ params, treatment, city, results, pageSize, language = "ro" }: {
  params: StudentsQuery;
  treatment?: { name: string; slug: string };
  city?: { name: string; slug: string };
  results: { publicSlug: string; name: string }[];
  pageSize: number;
  language?: Language;
}): StructuredData | null {
  const query = parseStudentsQuery(params);
  if (!query.valid || (!query.hasFilters && params.sortare !== undefined)) return null;
  const isDirectory = !query.hasFilters && query.page === 1;
  if (!isDirectory && (!treatment || !city || !results.length)) return null;
  const ui = uiMessages(language);
  const title = treatment && city ? ui("{0} în {1}", treatmentName(treatment, language), city.name) : "";
  const path = isDirectory ? "/studenti" : publicStudentSearchHref(treatment!.slug, city!.slug, query.page);
  const url = canonicalUrl(path);
  return {
    "@context": "https://schema.org", "@type": "CollectionPage", "@id": `${url}#page`,
    url, inLanguage: languageLocale[language], isPartOf: { "@id": websiteId },
    name: isDirectory ? ui("Studenți înscriși") : query.page > 1 ? `${title} — ${ui("pagina {0}", query.page)}` : title,
    ...(!isDirectory ? { mainEntity: {
      "@type": "ItemList",
      itemListElement: results.map((student, index) => ({
        "@type": "ListItem", position: (query.page - 1) * pageSize + index + 1,
        name: student.name, url: canonicalUrl(`/studenti/${encodeURIComponent(student.publicSlug)}`),
      })),
    } } : {}),
  };
}
