"use client";

import { useFormValidation } from "@/components/ui/use-form-validation";
import { checkNewPassword } from "@/lib/auth/password-policy";

export function useAuthValidation(clearFeedback: () => void) {
  const validation = useFormValidation(clearFeedback);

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
      validation.setWarning({ name: field.name, message: problem?.message ?? "Parolele nu coincid." });
      field.focus();
      return false;
    }

    return true;
  }

  return { ...validation, validatePassword };
}
