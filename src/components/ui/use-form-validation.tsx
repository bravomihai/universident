"use client";

import { useId, useState, type InvalidEvent } from "react";

import { useUiMessages } from "@/components/layout/language-provider";
import { FormNotice } from "@/components/ui/form-notice";
import type { UiMessages } from "@/lib/language/ui-messages";

type Warning = { name: string; message: Parameters<UiMessages>[0]; label?: string };
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function validationMessage(input: Control): Warning["message"] {
  if (input.type === "checkbox") return "Bifează această căsuță pentru a continua.";
  if (input.validity.valueMissing) return "Completează acest câmp.";
  if (input.type === "email") return "Introdu o adresă de email validă.";
  if (input.validity.tooShort) return "Valoarea introdusă este prea scurtă.";
  return "Verifică valoarea introdusă.";
}

export function useFormValidation(
  clearFeedback?: () => void,
  invalidMessages: Record<string, Warning["message"]> = {},
) {
  const ui = useUiMessages();
  const id = useId();
  const [warning, setWarning] = useState<Warning | null>(null);

  function clear() {
    setWarning(null);
    clearFeedback?.();
  }

  function onInvalid(event: InvalidEvent<HTMLFormElement>) {
    // The browser blocks submission. Report only the first invalid control.
    event.preventDefault();
    const input = event.target;
    if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement || input instanceof HTMLTextAreaElement)) return;
    if (input !== event.currentTarget.querySelector("input:invalid, select:invalid, textarea:invalid")) return;

    // Radix validates a hidden select. Focus its visible trigger instead.
    const trigger = input instanceof HTMLSelectElement
      ? input.parentElement?.querySelector<HTMLButtonElement>('[data-slot="select-trigger"]')
      : null;
    clearFeedback?.();
    const name = input.name || trigger?.id || input.id;
    const message = invalidMessages[name] ?? validationMessage(input);
    const label = input.getAttribute("aria-label") ?? (trigger ?? input).labels?.[0]?.textContent?.trim();
    setWarning({ name, message, label: message === "Completează acest câmp." ? label : undefined });
    (trigger ?? input).focus();
  }

  function attributes(name: string) {
    const invalid = warning?.name === name;
    return {
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? id : undefined,
    };
  }

  function feedback(error?: string | null) {
    const message = warning?.label
      ? ui("Completează câmpul „{0}”.", warning.label)
      : warning ? ui(warning.message) : error;
    return message ? <FormNotice id={id}>{message}</FormNotice> : null;
  }

  return {
    formProps: { onChange: clear, onInvalid, onSubmitCapture: clear },
    field: (name: string) => ({ name, ...attributes(name) }),
    attributes,
    feedback,
    clear,
    setWarning,
  };
}
