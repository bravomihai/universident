"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useLanguage, useTranslations } from "@/components/layout/language-provider";
import { treatmentName } from "@/lib/language/treatments";
import Link from "@/components/navigation/app-link";
import { Search } from "lucide-react";
import type { FormEvent, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTransientMessage } from "@/components/ui/use-transient-message";
import { cn } from "@/lib/utils";
import type { PublicCatalogOption } from "@/lib/public-students/public-student-service";

type PublicStudentSearchFormProps = {
  treatments: PublicCatalogOption[];
  cities: PublicCatalogOption[];
  selectedTreatmentSlug?: string;
  selectedCitySlug?: string;
  className?: string;
  trailingAction?: ReactNode;
};

export function PublicStudentSearchForm({
  treatments,
  cities,
  selectedTreatmentSlug = "",
  selectedCitySlug = "",
  className,
  trailingAction,
}: PublicStudentSearchFormProps) {
  const t = useTranslations();
  const language = useLanguage();
  const hasSelection = selectedTreatmentSlug || selectedCitySlug;
  const [invalidFilter, setInvalidFilter] = useTransientMessage(10_000);

  function handleInvalid(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (!(field instanceof HTMLSelectElement)) return;
    event.preventDefault();

    if (field !== event.currentTarget.querySelector("select:invalid")) return;
    setInvalidFilter(field.name);
    field.parentElement?.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')?.focus();
  }

  return (
    <form
      action="/studenti"
      method="get"
      aria-label={t("Caută studenți", "Search for students", "Rechercher des étudiants")}
      onInvalid={handleInvalid}
      className={cn("public-search-form grid gap-4 rounded-2xl border bg-card p-5 shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center", className)}
    >
      <div>
        <Label className="sr-only" htmlFor="student-search-treatment">{t("Tratament", "Treatment", "Soin")}</Label>
        <Select
          name="tratament"
          required
          defaultValue={selectedTreatmentSlug}
          onValueChange={() => {
            if (invalidFilter === "tratament") setInvalidFilter(null);
          }}
        >
          <SelectTrigger
            id="student-search-treatment"
            aria-invalid={invalidFilter === "tratament" || undefined}
            aria-describedby={invalidFilter === "tratament" ? "student-search-error" : undefined}
            className="w-full"
          >
            <SelectValue placeholder={t("Alege tratamentul", "Choose a treatment", "Choisissez un soin")} />
          </SelectTrigger>
          <SelectContent>
            {treatments.map((treatment) => (
              <SelectItem key={treatment.slug} value={treatment.slug}>
                {treatmentName(treatment, language)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="sr-only" htmlFor="student-search-city">{t("Oraș", "City", "Ville")}</Label>
        <Select
          name="oras"
          required
          defaultValue={selectedCitySlug}
          onValueChange={() => {
            if (invalidFilter === "oras") setInvalidFilter(null);
          }}
        >
          <SelectTrigger
            id="student-search-city"
            aria-invalid={invalidFilter === "oras" || undefined}
            aria-describedby={invalidFilter === "oras" ? "student-search-error" : undefined}
            className="w-full"
          >
            <SelectValue placeholder={t("Alege orașul", "Choose a city", "Choisissez une ville")} />
          </SelectTrigger>
          <SelectContent>
            {cities.map((city) => (
              <SelectItem key={city.slug} value={city.slug}>
                {city.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {invalidFilter ? (
        <FormNotice id="student-search-error" className="md:col-span-full md:row-start-1">
          {invalidFilter === "tratament" ? t("Alege tratamentul.", "Choose a treatment.", "Choisissez un soin.") : t("Alege orașul.", "Choose a city.", "Choisissez une ville.")}
        </FormNotice>
      ) : null}
      <div className={cn("flex flex-wrap gap-2", trailingAction && "heading-actions justify-between md:justify-start")}>
        <Button
          type="submit"
          className={cn("min-w-28", trailingAction && "max-[381px]:min-w-0")}
        >
          <span className="inline-flex items-center gap-1.5">
            <Search aria-hidden="true" className="max-[381px]:hidden" />
            <span>{t("Caută", "Search", "Rechercher")}</span>
          </span>
        </Button>
        {hasSelection ? (
          <Button asChild variant="outline">
            <Link href="/studenti">{t("Resetează", "Reset", "Réinitialiser")}</Link>
          </Button>
        ) : null}
        {trailingAction}
      </div>
    </form>
  );
}
