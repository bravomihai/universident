"use client";

import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { useRouter } from "@/components/navigation/use-app-router";
import { type SubmitEvent, useState } from "react";

import { Button } from "@/components/ui/button";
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
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="student-name">{ui("Nume")}</Label>
        <Input
          id="student-name"
          name="name"
          autoComplete="name"
          defaultValue={initialName}
          minLength={2}
          maxLength={100}
          required
        />
        <p className="text-xs text-muted-foreground">
          {ui("Numele apare pe profilul profesional și în programările viitoare.")}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="university">{ui("Universitate")}</Label>
        <Select
          name="universitySlug"
          defaultValue={initialProfile?.universitySlug ?? undefined}
          required
        >
          <SelectTrigger id="university" className="w-full">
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
        <p className="text-xs text-muted-foreground">
          {ui("Sunt afișate universitățile din România care au program de Medicină Dentară în nomenclatorul curent.")}
        </p>
      </div>

      <div className="space-y-2">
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
          <SelectTrigger id="studyYear" className="w-full">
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

      <div className="space-y-2">
        <Label htmlFor="bio">{ui("Descriere")}</Label>
        <textarea
          id="bio"
          name="bio"
          defaultValue={initialProfile?.bio ?? ""}
          maxLength={1000}
          rows={6}
          className="flex w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <p className="text-xs text-muted-foreground">
          {ui("Maximum 1000 de caractere.")}
        </p>
      </div>

      <label className="flex items-start gap-3 text-sm font-medium">
        <input
          type="checkbox"
          name="showCompletedAppointmentsCount"
          defaultChecked={initialProfile?.showCompletedAppointmentsCount ?? false}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        {ui("Afișează numărul de programări finalizate")}
      </label>

      {errorMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {localizeFeedback(errorMessage)}
        </p>
      ) : null}

      {successMessage ? (
        <p role="status" className="text-sm text-foreground">
          {successMessage}
        </p>
      ) : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? ui("Se salvează...") : ui("Salvează profilul")}
      </Button>
    </form>
  );
}
