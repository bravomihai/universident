"use client";

import { useFormValidation } from "@/components/ui/use-form-validation";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { type SubmitEvent, useState } from "react";

import { SecurityFormField } from "@/components/account/security-form-field";
import { Button } from "@/components/ui/button";

export function DeleteAccountForm() {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validation = useFormValidation(() => {
    setError(null);
    setSent(false);
  });

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const currentPassword = new FormData(form).get("currentPassword");
    setPending(true);
    setSent(false);
    setError(null);
    try {
      const response = await fetch("/api/account/stergere", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword }),
      });
      if (!response.ok) {
        const body: { error?: string } | null = await response.json().catch(() => null);
        setError(body?.error ?? "Linkul nu a putut fi trimis. Încearcă din nou.");
        return;
      }
      form.reset();
      setSent(true);
    } catch {
      setError("A apărut o eroare de conexiune. Încearcă din nou.");
    } finally {
      setPending(false);
    }
  }

  const feedback = validation.feedback(error && localizeFeedback(error));
  return (
    <form
      {...validation.formProps}
      className={feedback ? "grid gap-3" : "grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]"}
      onSubmit={submit}
    >
      <SecurityFormField
        id="deletion-password"
        label={ui("Parola actuală")}
        {...validation.field("currentPassword")}
        autoComplete="current-password"
        maxLength={128}
        disabled={pending}
        password
        required
      />
      {feedback}
      <Button
        type="submit"
        variant="destructive"
        size="lg"
        className="whitespace-normal lg:min-w-64"
        disabled={pending}
      >
        {pending ? ui("Se trimite...") : ui("Trimite linkul de ștergere")}
      </Button>
      {sent ? <p role="status" className="col-span-full text-sm text-muted-foreground">{ui("Am trimis un link la adresa ta de email. Contul rămâne activ până confirmi ștergerea.")}</p> : null}
    </form>
  );
}
