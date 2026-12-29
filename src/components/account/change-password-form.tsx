"use client";

import { useAuthValidation } from "@/components/auth/use-auth-validation";
import { passwordBreachHeader, passwordErrorMessages } from "@/lib/auth/password-policy";
import { PasswordBreachWarning } from "@/components/auth/password-breach-warning";

import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { type SubmitEvent, useRef, useState } from "react";

import { SecurityFormField } from "@/components/account/security-form-field";
import { PendingSubmitButton } from "@/components/auth/pending-submit-button";
import { authClient } from "@/lib/auth-client";

const genericErrorMessage =
  "Parola nu a putut fi schimbată. Încearcă din nou.";

const errorMessages: Record<string, string> = {
  ...passwordErrorMessages,
  INVALID_PASSWORD: "Parola actuală este incorectă.",
  PASSWORD_TOO_LONG:
    "Parola nouă poate conține cel mult 128 de caractere.",
  CREDENTIAL_ACCOUNT_NOT_FOUND:
    "Contul nu are o parolă configurată.",
  SESSION_EXPIRED:
    "Sesiunea a expirat. Autentifică-te din nou și reîncearcă.",
  UNAUTHORIZED:
    "Sesiunea a expirat. Autentifică-te din nou și reîncearcă.",
};

export function ChangePasswordForm() {
  const validation = useAuthValidation();
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const submissionInProgress = useRef(false);
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showBreachNotice, setShowBreachNotice] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submissionInProgress.current) {
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const currentPassword = String(
      formData.get("currentPassword") ?? "",
    );
    const newPassword = String(formData.get("newPassword") ?? "");

    if (!validation.validatePassword(event.currentTarget, "newPassword", "confirmNewPassword")) {
      setErrorMessage(null);
      setStatusMessage(null);
      return;
    }

    submissionInProgress.current = true;
    setIsPending(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      }, {
        onSuccess: ({ response }) => {
          setShowBreachNotice(response.headers.get(passwordBreachHeader) === "1");
        },
      });

      if (error) {
        setErrorMessage(
          (error.code && errorMessages[error.code]) ||
            genericErrorMessage,
        );
        return;
      }

      form.reset();
      setStatusMessage(
        "Parola a fost schimbată. Celelalte sesiuni au fost deconectate.",
      );
    } catch {
      setErrorMessage(
        "A apărut o eroare de conexiune. Încearcă din nou.",
      );
    } finally {
      submissionInProgress.current = false;
      setIsPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <SecurityFormField
        id="current-password"
        label={ui("Parola actuală")}
        {...validation.field("currentPassword")}
        autoComplete="current-password"
        minLength={8}
        maxLength={128}
        disabled={isPending}
        password
        required
      />
      {validation.feedback("currentPassword")}

      <SecurityFormField
        id="new-password"
        label={ui("Parola nouă")}
        {...validation.field("newPassword")}
        autoComplete="new-password"
        maxLength={128}
        disabled={isPending}
        password
        required
      />
      {validation.feedback("newPassword")}

      <SecurityFormField
        id="confirm-new-password"
        label={ui("Confirmă parola nouă")}
        {...validation.field("confirmNewPassword")}
        autoComplete="new-password"
        maxLength={128}
        disabled={isPending}
        password
        required
      />
      {validation.feedback("confirmNewPassword")}

      {errorMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {localizeFeedback(errorMessage)}
        </p>
      ) : null}

      {statusMessage ? (
        <p
          role="status"
          aria-live="polite"
          className="text-sm text-muted-foreground"
        >
          {localizeFeedback(statusMessage)}
        </p>
      ) : null}

      {statusMessage && showBreachNotice && <PasswordBreachWarning />}

      <PendingSubmitButton
        isPending={isPending}
        pendingText={ui("Se schimbă...")}
      >
        {ui("Schimbă parola")}
      </PendingSubmitButton>
    </form>
  );
}
