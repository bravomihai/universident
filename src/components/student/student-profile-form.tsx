"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useFormValidation } from "@/components/ui/use-form-validation";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { useRouter } from "@/components/navigation/use-app-router";
import { type SubmitEvent, useState } from "react";

import { AutosizeTextarea } from "@/components/ui/autosize-textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type UniversityOption = {
  slug: string;
  shortName: string;
  fullName: string;
};

type StudentProfileFormProps = {
  initialName: string;
  initialProfile?: {
    universitySlug: string | null;
    studyYear: number;
    bio: string | null;
    showCompletedAppointmentsCount: boolean;
  } | null;
  universities: UniversityOption[];
};

export function StudentProfileForm({
  initialName,
  initialProfile,
  universities,
}: StudentProfileFormProps) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const router = useRouter();

  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const validation = useFormValidation(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
  });

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsPending(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(event.currentTarget);

    const name = String(formData.get("name") ?? "");
    const universitySlug = String(formData.get("universitySlug") ?? "");
    const studyYear = Number(formData.get("studyYear"));
    const bio = String(formData.get("bio") ?? "");

    try {
      const response = await fetch("/api/student-profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          universitySlug,
          studyYear,
          bio,
          showCompletedAppointmentsCount: formData.has("showCompletedAppointmentsCount"),
        }),
      });

      const result = (await response.json()) as {
        error?: string;
      };

      if (!response.ok) {
        setErrorMessage(
          result.error ?? "Profilul nu a putut fi salvat.",
        );
        return;
      }

      setSuccessMessage(ui("Profilul a fost salvat."));
      router.refresh();
    } catch {
      setErrorMessage(
        "A apărut o eroare de conexiune. Încearcă din nou.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form {...validation.formProps} className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:grid-rows-3 md:gap-x-6">
        <div className="flex min-w-0 flex-col gap-2 md:col-start-1 md:self-end">
          <Label htmlFor="student-name">{ui("Nume")}</Label>
          <Input
            id="student-name"
            {...validation.field("name")}
            autoComplete="name"
            defaultValue={initialName}
            minLength={2}
            maxLength={100}
            required
          />
        </div>

        <div className="flex min-w-0 flex-col gap-2 md:col-start-1 md:self-end">
          <Label htmlFor="university">{ui("Universitate")}</Label>
          <Select
            name="universitySlug"
            defaultValue={initialProfile?.universitySlug ?? undefined}
            required
          >
            <SelectTrigger id="university" {...validation.attributes("universitySlug")} className="w-full">
              <SelectValue placeholder={ui("Alege universitatea")} />
            </SelectTrigger>
            <SelectContent>
              {universities.map((university) => (
                <SelectItem
                  key={university.slug}
                  value={university.slug}
                  title={university.fullName}
                >
                  {university.shortName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-2 md:col-start-1 md:row-start-3 md:self-end">
          <Label htmlFor="studyYear">{ui("An de studiu")}</Label>
          <Select
            name="studyYear"
            defaultValue={
              initialProfile?.studyYear
                ? String(initialProfile.studyYear)
                : undefined
            }
            required
          >
            <SelectTrigger id="studyYear" {...validation.attributes("studyYear")} className="w-full">
              <SelectValue placeholder={ui("Alege anul de studiu")} />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 6 }, (_, index) => index + 1).map((year) => (
                <SelectItem key={year} value={String(year)}>
                  {ui("Anul")}{" "}{year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-2 md:col-start-2 md:row-span-2 md:row-start-1">
          <Label htmlFor="bio">{ui("Descriere")}</Label>
          <AutosizeTextarea
            id="bio"
            className="md:min-h-[138px]"
            name="bio"
            defaultValue={initialProfile?.bio ?? ""}
            maxLength={1000}
          />
        </div>
        <label className="flex cursor-pointer items-start gap-3 text-sm font-medium md:col-start-2 md:row-start-3 md:min-h-(--control-height) md:items-center md:self-end">
          <Checkbox
            name="showCompletedAppointmentsCount"
            defaultChecked={initialProfile?.showCompletedAppointmentsCount ?? false}
            className="mt-0.5 md:mt-0"
          />
          {ui("Afișează numărul de programări finalizate")}
        </label>
      </div>

      {successMessage ? (
        <p role="status" className="text-sm text-foreground">
          {successMessage}
        </p>
      ) : null}
      {validation.feedback(errorMessage && localizeFeedback(errorMessage)) ?? (
        !initialProfile && !successMessage && <FormNotice tone="warning">{ui("Alege universitatea și anul de studiu pentru a completa profilul profesional.")}</FormNotice>
      )}
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? ui("Se salvează...") : ui("Salvează")}
      </Button>
    </form>
  );
}
