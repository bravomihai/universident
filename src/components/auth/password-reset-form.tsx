"use client";

import { useAuthValidation } from "@/components/auth/use-auth-validation";
import { passwordBreachHeader, passwordErrorMessages } from "@/lib/auth/password-policy";
import { PasswordBreachWarning } from "@/components/auth/password-breach-warning";

import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import Link from "@/components/navigation/app-link";
import { type SubmitEvent, useEffect, useRef, useState } from "react";

import { AuthFormField } from "@/components/auth/auth-form-field";
import { PendingSubmitButton } from "@/components/auth/pending-submit-button";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { refreshAuthSession } from "@/lib/auth-client";

const invalidTokenMessage =
  "Linkul de resetare nu este valid sau a expirat. Solicită un link nou.";
const genericErrorMessage =
  "Parola nu a putut fi resetată. Încearcă din nou.";

const errorMessages: Record<string, string> = {
  ...passwordErrorMessages,
  PASSWORD_TOO_LONG:
    "Parola poate conține cel mult 128 de caractere.",
};

type PasswordResetFormProps = {
  token: string;
};

type FormState = "ready" | "invalid" | "success";

function getResponseCode(payload: unknown) {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "code" in payload &&
    typeof payload.code === "string"
  ) {
    return payload.code;
  }

  return null;
}

export function PasswordResetForm({ token }: PasswordResetFormProps) {
  const validation = useAuthValidation();
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const submissionInProgress = useRef(false);
  const [isPending, setIsPending] = useState(false);
  const [showBreachNotice, setShowBreachNotice] = useState(false);
  const [formState, setFormState] =
    useState<FormState>("ready");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    null,
  );

  useEffect(() => {
    window.history.replaceState(
      window.history.state,
      "",
      "/resetare-parola",
    );
  }, []);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submissionInProgress.current || formState !== "ready") {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("newPassword") ?? "");

    if (!validation.validatePassword(event.currentTarget, "newPassword", "confirmPassword")) {
      setErrorMessage(null);
      return;
    }

    submissionInProgress.current = true;
    setIsPending(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/password-reset/confirm", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          newPassword,
          token,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const code = getResponseCode(payload);

        if (code === "INVALID_TOKEN") {
          setFormState("invalid");
          return;
        }

        setErrorMessage(
          (code && errorMessages[code]) || genericErrorMessage,
        );
        return;
      }

      if (
        typeof payload !== "object" ||
        payload === null ||
        !("status" in payload) ||
        payload.status !== true
      ) {
        setErrorMessage(genericErrorMessage);
        return;
      }

      setShowBreachNotice(response.headers.get(passwordBreachHeader) === "1");
      refreshAuthSession();
      setFormState("success");
    } catch {
      setErrorMessage(genericErrorMessage);
    } finally {
      submissionInProgress.current = false;
      setIsPending(false);
    }
  }

  if (formState === "success") {
    return (
      <div className="space-y-4">
        <p
          role="status"
          aria-live="polite"
          className="text-center text-sm text-muted-foreground"
        >
          {ui("Parola a fost resetată. Autentifică-te folosind noua parolă.")}
        </p>
        {showBreachNotice && <PasswordBreachWarning />}

        <Button asChild className="w-full">
          <Link href="/autentificare">
            {ui("Continuă către autentificare")}
          </Link>
        </Button>
      </div>
    );
  }

  if (formState === "invalid") {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-center text-sm text-destructive">
          {invalidTokenMessage}
        </p>

        <Button asChild className="w-full">
          <Link href="/parola-uitata">{ui("Solicită un link nou")}</Link>
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          <Link
            href="/autentificare"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {ui("Continuă către autentificare")}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <AuthFormField
          htmlFor="new-password"
          label={ui("Parolă nouă")}
        >
          <PasswordInput
            id="new-password"
            {...validation.field("newPassword")}
            autoComplete="new-password"
            maxLength={128}
            required
          />
          {validation.feedback("newPassword")}
        </AuthFormField>

        <AuthFormField
          htmlFor="confirm-new-password"
          label={ui("Confirmă parola")}
        >
          <PasswordInput
            id="confirm-new-password"
            {...validation.field("confirmPassword")}
            autoComplete="new-password"
            maxLength={128}
            required
          />
          {validation.feedback("confirmPassword")}
        </AuthFormField>

        <PendingSubmitButton
          isPending={isPending}
          pendingText={ui("Se resetează...")}
        >
          {ui("Resetează parola")}
        </PendingSubmitButton>
      </form>

      {errorMessage ? (
        <p
          role="alert"
          className="text-center text-sm text-destructive"
        >
          {localizeFeedback(errorMessage)}
        </p>
      ) : null}
    </div>
  );
}
