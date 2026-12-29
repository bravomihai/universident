"use client";

import { useUiMessages } from "@/components/layout/language-provider";
import { useFormValidation } from "@/components/ui/use-form-validation";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export function PolicyConfirmationForm({ text, version, next }: {
  text: string;
  version: string;
  next: string | null;
}) {
  const ui = useUiMessages();
  const validation = useFormValidation();
  return (
    <form {...validation.formProps} action="/api/confirmari-cont" method="post" className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <label className="flex items-start gap-3 rounded-xl border bg-muted/20 p-4 text-sm leading-relaxed">
        <Checkbox {...validation.field("confirmedPolicy")} value={version} required className="mt-1" />
        <span>{text}</span>
      </label>
      {validation.feedback()}
      <Button type="submit" className="w-full">{ui("Confirmă și continuă")}</Button>
    </form>
  );
}
