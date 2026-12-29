"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useFormValidation } from "@/components/ui/use-form-validation";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { useRouter } from "@/components/navigation/use-app-router";
import { useState, type FormEvent } from "react";

import { AutosizeTextarea } from "@/components/ui/autosize-textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PatientProfileForm({
  initialName,
  initialDateOfBirth,
  initialBio,
}: {
  initialName: string;
  initialDateOfBirth: string;
  initialBio: string;
}) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [dateOfBirth, setDateOfBirth] = useState(initialDateOfBirth);
  const [bio, setBio] = useState(initialBio);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const validation = useFormValidation(() => {
    setError(null);
    setSaved(false);
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/profil-pacient", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, dateOfBirth, bio }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Profilul nu a putut fi salvat.");
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Profilul nu a putut fi salvat.");
    } finally {
      setPending(false);
    }
  }

  return <form {...validation.formProps} className="space-y-4" onSubmit={submit}>
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
      <div className="min-w-0 space-y-4">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="patient-name">{ui("Nume")}</Label>
          <Input
            id="patient-name"
            {...validation.field("name")}
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="patient-date-of-birth">{ui("Data nașterii")}</Label>
          <Input
            id="patient-date-of-birth" {...validation.attributes("patient-date-of-birth")}
            type="date"
            required
            value={dateOfBirth}
            onChange={(event) => setDateOfBirth(event.target.value)}
          />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <Label htmlFor="patient-bio">{ui("Descriere")}</Label>
        <AutosizeTextarea
          id="patient-bio"
          className="md:grow"
          maxLength={1000}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
        />
      </div>
    </div>
    {saved ? <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{ui("Profilul a fost salvat.")}</p> : null}
    {validation.feedback(error && localizeFeedback(error)) ?? (
      !dateOfBirth && <FormNotice tone="warning">{ui("Adaugă data nașterii ca să poți solicita o programare.")}</FormNotice>
    )}
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? ui("Se salvează…") : ui("Salvează")}
    </Button>
  </form>;
}
