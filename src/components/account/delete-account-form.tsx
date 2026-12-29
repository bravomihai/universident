"use client";

import { useAuthValidation } from "@/components/auth/use-auth-validation";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { type SubmitEvent, useState } from "react";

import { SecurityFormField } from "@/components/account/security-form-field";
import { Button } from "@/components/ui/button";

export function DeleteAccountForm() {
  const validation = useAuthValidation();
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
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
        <Button
          type="submit"
          variant="destructive"
          size="lg"
          className="whitespace-normal lg:min-w-64"
          disabled={pending}
        >
          {pending ? ui("Se trimite...") : ui("Trimite linkul de ștergere")}
        </Button>
      </div>
      {validation.feedback("currentPassword")}
      {error ? <p role="alert" className="text-sm text-destructive">{localizeFeedback(error)}</p> : null}
      {sent ? <p role="status" className="text-sm text-muted-foreground">{ui("Am trimis un link la adresa ta de email. Contul rămâne activ până confirmi ștergerea.")}</p> : null}
    </form>
  );
}
