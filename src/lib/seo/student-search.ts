import type { Language } from "@/lib/language/language";
import { treatmentName } from "@/lib/language/treatments";
import { uiMessages } from "@/lib/language/ui-messages";
import type { Metadata } from "next";
import { publicStudentSearchHref } from "@/lib/public-students/public-student-search-pagination";
import { publicPageMetadata } from "./metadata";

export type StudentsQuery = Record<string, string | string[] | undefined>;
type CatalogOption = { name: string; slug: string };

export function parseStudentsQuery(params: StudentsQuery) {
  const single = (value: string | string[] | undefined) => typeof value === "string" ? value.trim() : "";
  const rawPage = params.pagina;
  const number = typeof rawPage === "string" && /^\d+$/.test(rawPage) ? Number(rawPage) : NaN;
  const validPage = rawPage === undefined || (Number.isSafeInteger(number) && number >= 1);
  return {
    treatmentSlug: single(params.tratament),
    citySlug: single(params.oras),
    page: validPage && rawPage !== undefined ? number : 1,
    valid: validPage && !Array.isArray(params.tratament) && !Array.isArray(params.oras),
    hasFilters: params.tratament !== undefined || params.oras !== undefined,
  };
}

export function studentSearchMetadata(
  params: StudentsQuery,
  treatment: CatalogOption | undefined,
  city: CatalogOption | undefined,
  totalResults: number,
  pageSize: number,
  language: Language = "ro",
): Metadata {
  const ui = uiMessages(language);
  const query = parseStudentsQuery(params);
  if (query.valid && treatment && city) {
    const name = treatmentName(treatment, language);
    const title = ui("{0} în {1}", name, city.name);
    const description = ui("{0} în {1}, cu studenți la medicină dentară, sub supervizare. Consultă profilurile și orele disponibile.", name, city.name);
    return publicPageMetadata({
      language,
      title: query.page > 1 ? `${title} — ${ui("pagina {0}", query.page)}` : title,
      description: query.page > 1 ? `${description} ${ui("Pagina {0}.", query.page)}` : description,
      path: publicStudentSearchHref(treatment.slug, city.slug, query.page),
      indexable: totalResults > 0 && query.page <= Math.ceil(totalResults / pageSize),
    });
  }
  const isDirectory = query.valid && !query.hasFilters && query.page === 1 && params.sortare === undefined;
  return publicPageMetadata({
    language,
    title: ui("Studenți înscriși"),
    description: ui("Consultă profilurile publice ale studenților la medicină dentară sau caută ore disponibile după tratament și oraș."),
    path: isDirectory ? "/studenti" : undefined,
    indexable: isDirectory,
  });
}
