"use client";

import { useId, useState, type InvalidEvent } from "react";
import { useUiMessages } from "@/components/layout/language-provider";
import { checkNewPassword } from "@/lib/auth/password-policy";
import type { UiMessages } from "@/lib/language/ui-messages";

type Warning = { name: string; message: Parameters<UiMessages>[0] };

function validationMessage(input: HTMLInputElement): Warning["message"] {
  if (input.type === "checkbox") return "Bifează această căsuță pentru a continua.";
  if (input.validity.valueMissing) return "Completează acest câmp.";
  if (input.type === "email") return "Introdu o adresă de email validă.";
  if (input.validity.tooShort) return "Valoarea introdusă este prea scurtă.";
  return "Verifică valoarea introdusă.";
}

export function useAuthValidation() {
  const ui = useUiMessages();
  const id = useId();
  const [warning, setWarning] = useState<Warning | null>(null);

  function onInvalid(event: InvalidEvent<HTMLInputElement>) {
    // Preserve native submission blocking, but replace the browser's own tooltip.
    event.preventDefault();
    const input = event.currentTarget;
    if (input !== input.form?.querySelector("input:invalid")) return;
    setWarning({ name: input.name, message: validationMessage(input) });
    input.focus();
  }

  function validatePassword(
    form: HTMLFormElement,
    passwordName: "password" | "newPassword",
    confirmationName: "confirmPassword" | "confirmNewPassword",
  ) {
    const password = form.elements.namedItem(passwordName);
    const confirmation = form.elements.namedItem(confirmationName);
    if (!(password instanceof HTMLInputElement) || !(confirmation instanceof HTMLInputElement)) return false;

    const problem = checkNewPassword(password.value);
    if (problem || password.value !== confirmation.value) {
      const field = problem ? password : confirmation;
      setWarning({ name: field.name, message: problem?.message ?? "Parolele nu coincid." });
      field.focus();
      return false;
    }

    setWarning(null);
    return true;
  }

  function field(name: string) {
    const invalid = warning?.name === name;
    return {
      name,
      onInvalid,
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? id : undefined,
      onChange: () => { if (invalid) setWarning(null); },
    };
  }

  function feedback(name: string) {
    return warning?.name === name ? (
      <p id={id} role="alert" className="text-sm text-destructive">{ui(warning.message)}</p>
    ) : null;
  }

  return { field, feedback, setWarning, validatePassword };
}
