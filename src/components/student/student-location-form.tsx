"use client";

import { useFormValidation } from "@/components/ui/use-form-validation";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { type FormEvent } from "react";
import { AutosizeTextarea } from "@/components/ui/autosize-textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type StudentLocationCityOption = { id: string; name: string };
export type StudentLocationFormValues = { cityId: string; name: string; address: string; details: string };
export type StudentLocationFormInitialValues = { cityId: string; name: string; address: string; details: string | null };

export function StudentLocationForm({ cities, initialValues, isPending, isDisabled = false, errorMessage, onClearError, onCancel, onSubmit }: {
  cities: StudentLocationCityOption[]; initialValues?: StudentLocationFormInitialValues; isPending: boolean; isDisabled?: boolean; errorMessage: string | null;
  onClearError: () => void; onCancel: () => void; onSubmit: (values: StudentLocationFormValues) => void;
}) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const validation = useFormValidation(onClearError);
  const disabled = isPending || isDisabled;
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const data = new FormData(event.currentTarget); onSubmit({ cityId: String(data.get("cityId") ?? ""), name: String(data.get("name") ?? ""), address: String(data.get("address") ?? ""), details: String(data.get("details") ?? "") }); }
  return <Card><CardContent><form {...validation.formProps} className="space-y-5" onSubmit={submit}>
    <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="location-name">{ui("Numele locației")}</Label><Input id="location-name" {...validation.field("name")} minLength={2} maxLength={160} defaultValue={initialValues?.name} disabled={disabled} required /></div><div className="space-y-2"><Label htmlFor="location-city">{ui("Oraș")}</Label><Select name="cityId" defaultValue={initialValues?.cityId ?? cities[0]?.id} disabled={disabled || !cities.length} required><SelectTrigger id="location-city" {...validation.attributes("cityId")} className="w-full"><SelectValue placeholder={ui("Selectează orașul")} /></SelectTrigger><SelectContent>{cities.map((city) => <SelectItem key={city.id} value={city.id}>{city.name}</SelectItem>)}</SelectContent></Select></div></div>
    <div className="space-y-2"><Label htmlFor="location-address">{ui("Adresă")}</Label><Input id="location-address" {...validation.field("address")} minLength={5} maxLength={240} defaultValue={initialValues?.address} disabled={disabled} required /></div>
    <div className="space-y-2"><Label htmlFor="location-details">{ui("Detalii (opțional)")}</Label><AutosizeTextarea id="location-details" name="details" maxLength={1000} defaultValue={initialValues?.details ?? ""} disabled={disabled} /></div>
    {validation.feedback(errorMessage && localizeFeedback(errorMessage))}
    <div className="flex gap-2"><Button type="submit" disabled={disabled || !cities.length}>{isPending ? ui("Se salvează…") : ui("Salvează")}</Button><Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>{ui("Anulează")}</Button></div>
  </form></CardContent></Card>;
}
