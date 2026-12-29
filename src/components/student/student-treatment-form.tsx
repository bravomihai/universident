"use client";

import { useFormValidation } from "@/components/ui/use-form-validation";
import { treatmentDescription, treatmentName } from "@/lib/language/treatments";
import { useUiMessages, useLanguage, useUiFeedback } from "@/components/layout/language-provider";
import { type FormEvent } from "react";

import { AutosizeTextarea } from "@/components/ui/autosize-textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type StudentTreatmentCatalogOption = { id: string; name: string; slug: string };
export type StudentTreatmentFormValues = { treatmentId: string; description: string; durationMinutes: number };
export type StudentTreatmentFormInitialValues = {
  treatmentId: string;
  slug: string;
  name: string;
  catalogDescription: string;
  description: string | null;
  durationMinutes: number;
};

export function StudentTreatmentForm({
  catalogTreatments,
  initialValues,
  isPending,
  isDisabled = false,
  errorMessage,
  onClearError,
  onCancel,
  onSubmit,
}: {
  catalogTreatments: StudentTreatmentCatalogOption[];
  initialValues?: StudentTreatmentFormInitialValues;
  isPending: boolean;
  isDisabled?: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onCancel: () => void;
  onSubmit: (values: StudentTreatmentFormValues) => void;
}) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const validation = useFormValidation(onClearError, {
    durationMinutes: "Durata trebuie să fie între 15 și 480 de minute, în pași de 15 minute.",
  });
  const language = useLanguage();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      treatmentId: initialValues?.treatmentId ?? String(form.get("treatmentId") ?? ""),
      description: String(form.get("description") ?? ""),
      durationMinutes: Number(form.get("durationMinutes")),
    });
  }
  const disabled = isPending || isDisabled;
  return (
    <Card>
      <CardContent>
        <form {...validation.formProps} className="space-y-5" onSubmit={submit}>
          {initialValues ? (
            <div className="rounded-xl border bg-muted/20 p-4">
              <p className="font-medium">{treatmentName(initialValues, language)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {treatmentDescription({ ...initialValues, studentDescription: null }, language)}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="treatmentId">{ui("Tratament")}</Label>
              <Select name="treatmentId" disabled={disabled} required>
                <SelectTrigger id="treatmentId" {...validation.attributes("treatmentId")} className="w-full"><SelectValue placeholder={ui("Selectează tratamentul")} /></SelectTrigger>
                <SelectContent>{catalogTreatments.map((item) => <SelectItem key={item.id} value={item.id}>{treatmentName(item, language)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2"><Label htmlFor="durationMinutes">{ui("Durată (minute)")}</Label><Input id="durationMinutes" {...validation.field("durationMinutes")} type="number" min={15} max={480} step={15} required defaultValue={initialValues?.durationMinutes ?? 60} disabled={disabled} /></div>
          <div className="space-y-2"><Label htmlFor="description">{ui("Descriere (opțional)")}</Label><AutosizeTextarea id="description" name="description" maxLength={1000} defaultValue={initialValues?.description ?? ""} disabled={disabled} /></div>
          {validation.feedback(errorMessage && localizeFeedback(errorMessage))}
          <div className="flex gap-2"><Button type="submit" disabled={disabled}>{isPending ? ui("Se salvează…") : ui("Salvează")}</Button><Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>{ui("Anulează")}</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}
