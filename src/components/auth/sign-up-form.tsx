"use client";

import { useAuthValidation } from "@/components/auth/use-auth-validation";
import { passwordBreachHeader, passwordErrorMessages } from "@/lib/auth/password-policy";
import { PasswordBreachWarning, signupBreachNoticeKey } from "@/components/auth/password-breach-warning";

import { useTranslations, useUiMessages } from "@/components/layout/language-provider";
import { useRouter } from "@/components/navigation/use-app-router";
import { type SubmitEvent, useState } from "react";

import { AccountTypeSwitcher } from "@/components/auth/account-type-switcher";
import { AuthFormCard } from "@/components/auth/auth-form-card";
import { PendingSubmitButton } from "@/components/auth/pending-submit-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";
import { policyConfirmations, privacyNoticePath, signUpPolicyHeader, signUpPrivacyHeader, signUpTermsHeader, termsPath } from "@/lib/account/policy-confirmations";
import Link from "@/components/navigation/app-link";

type SignUpFormProps = {
  accountType?: "patient" | "student";
};

export function SignUpForm({
  accountType = "patient",
}: SignUpFormProps) {
  const validation = useAuthValidation();
  const t = useTranslations();
  const ui = useUiMessages();
  const router = useRouter();

  const [isPending, setIsPending] = useState(false);
  const [showNoticeBeforeRedirect, setShowNoticeBeforeRedirect] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedAccountType, setSelectedAccountType] = useState<
    "patient" | "student"
  >(accountType);

  const isStudent = selectedAccountType === "student";
  const privacyPolicy = isStudent ? policyConfirmations.studentPrivacy : policyConfirmations.patientPrivacy;
  const terms = policyConfirmations.terms;
  const declaration = policyConfirmations.studentDeclaration;
  const nameLabel = t("Nume", "Name", "Nom");
  const emailLabel = t("Adresă de email", "Email address", "Adresse e-mail");
  const passwordLabel = t("Parolă", "Password", "Mot de passe");
  const confirmPasswordLabel = t("Confirmă parola", "Confirm password", "Confirmez le mot de passe");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    if (formData.get("confirmedTerms") !== terms.version ||
      formData.get("confirmedPrivacy") !== privacyPolicy.version ||
      (isStudent && formData.get("confirmedDeclaration") !== declaration.version)) return;

    const name = String(formData.get("name") ?? "");
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    if (!validation.validatePassword(event.currentTarget, "password", "confirmPassword")) {
      setErrorMessage(null);
      return;
    }

    setIsPending(true);
    setErrorMessage(null);

    try {
      let showBreachNotice = false;
      const { error } = await authClient.signUp.email(
        {
          name,
          email,
          password,
          callbackURL: "/verifica-email?verificat=1",
        },
        {
          onSuccess: ({ response }) => {
            showBreachNotice = response.headers.get(passwordBreachHeader) === "1";
          },
          headers: {
            "x-universident-account-type": selectedAccountType,
            [signUpTermsHeader]: terms.version,
            [signUpPolicyHeader]: isStudent ? declaration.version : privacyPolicy.version,
            ...(isStudent ? { [signUpPrivacyHeader]: privacyPolicy.version } : {}),
          },
        },
      );

      if (error) {
        if (error.code && Object.hasOwn(passwordErrorMessages, error.code)) {
          validation.setWarning({
            name: "password",
            message: passwordErrorMessages[error.code as keyof typeof passwordErrorMessages],
          });
          return;
        }
        setErrorMessage(
          t("Contul nu a putut fi creat. Verifică datele și încearcă din nou.", "Your account could not be created. Check your details and try again.", "Impossible de créer votre compte. Vérifiez vos informations et réessayez."),
        );
        return;
      }

      try {
        window.sessionStorage.removeItem(signupBreachNoticeKey);
        window.sessionStorage.setItem(
          "universident-verification-email",
          email.trim(),
        );
        if (showBreachNotice) window.sessionStorage.setItem(signupBreachNoticeKey, "1");
      } catch {
        // Show the notice here when the browser can't carry it across navigation.
        if (showBreachNotice) {
          setShowNoticeBeforeRedirect(true);
          return;
        }
      }

      router.replace("/verifica-email?trimis=1");
      router.refresh();
    } catch {
      setErrorMessage(
        t("A apărut o eroare de conexiune. Încearcă din nou.", "A connection error occurred. Try again.", "Une erreur de connexion est survenue. Réessayez."),
      );
    } finally {
      setIsPending(false);
    }
  }

  if (showNoticeBeforeRedirect) {
    return (
      <AuthFormCard title={ui("Verifică adresa de email")}>
        <div className="space-y-4">
          <PasswordBreachWarning />
          <Button asChild className="w-full">
            <Link href="/verifica-email?trimis=1">{ui("Verifică adresa de email")}</Link>
          </Button>
        </div>
      </AuthFormCard>
    );
  }

  return (
    <AuthFormCard
      hideHeader
      title={
        isStudent
          ? t("Creează un cont de student", "Create a student account", "Créer un compte étudiant")
          : t("Creează un cont de pacient", "Create a patient account", "Créer un compte patient")
      }
    >
      <div className="space-y-4">
        <AccountTypeSwitcher
          value={selectedAccountType}
          onChange={(type) => {
            validation.setWarning(null);
            setSelectedAccountType(type);
          }}
        />

        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            id="name"
            {...validation.field("name")}
            autoComplete="name"
            placeholder={nameLabel}
            aria-label={nameLabel}
            required
          />
          {validation.feedback("name")}

          <Input
            id="email"
            {...validation.field("email")}
            type="email"
            autoComplete="email"
            placeholder={emailLabel}
            aria-label={emailLabel}
            required
          />
          {validation.feedback("email")}

          <PasswordInput
            id="password"
            {...validation.field("password")}
            autoComplete="new-password"
            placeholder={passwordLabel}
            aria-label={passwordLabel}
            maxLength={128}
            required
          />
          {validation.feedback("password")}

          <PasswordInput
            id="confirm-password"
            {...validation.field("confirmPassword")}
            autoComplete="new-password"
            placeholder={confirmPasswordLabel}
            aria-label={confirmPasswordLabel}
            maxLength={128}
            required
          />
          {validation.feedback("confirmPassword")}

          {isStudent ? (
            <div className="grid gap-2 rounded-xl border bg-muted/20 p-3 text-sm">
              <label className="flex cursor-pointer items-start gap-2">
                <Checkbox {...validation.field("confirmedDeclaration")} value={declaration.version} required className="mt-0.5" />
                <span>{ui(declaration.text)}</span>
              </label>
              {validation.feedback("confirmedDeclaration")}
            </div>
          ) : null}

          <div className="grid gap-2 rounded-xl border bg-muted/20 p-3 text-sm">
            <Link href={termsPath} target="_blank" className="w-fit font-medium underline underline-offset-4">
              {ui(terms.title)}
            </Link>
            <label className="flex cursor-pointer items-start gap-2">
              <Checkbox {...validation.field("confirmedTerms")} value={terms.version} required className="mt-0.5" />
              <span>{ui(terms.text)}</span>
            </label>
            {validation.feedback("confirmedTerms")}
          </div>

          <div key={privacyPolicy.version} className="grid gap-2 rounded-xl border bg-muted/20 p-3 text-sm">
            <Link href={privacyNoticePath} target="_blank" className="w-fit font-medium underline underline-offset-4">
              {ui("Citește informarea despre datele personale")}
            </Link>
            <label className="flex cursor-pointer items-start gap-2">
              <Checkbox {...validation.field("confirmedPrivacy")} value={privacyPolicy.version} required className="mt-0.5" />
              <span>{t("Confirm că am citit informarea.", "I confirm that I have read the notice.", "Je confirme avoir lu la notice.")}</span>
            </label>
            {validation.feedback("confirmedPrivacy")}
          </div>

          {errorMessage ? (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage}
            </p>
          ) : null}

          <PendingSubmitButton
            isPending={isPending}
            pendingText={t("Se creează contul...", "Creating account…", "Création du compte…")}
          >
            {isStudent
              ? t("Creează cont de student", "Create student account", "Créer un compte étudiant")
              : t("Creează cont de pacient", "Create patient account", "Créer un compte patient")}
          </PendingSubmitButton>
          <p className="text-center text-sm text-muted-foreground">
            {t("Ai deja cont?", "Already have an account?", "Vous avez déjà un compte ?")}{" "}
            <Link href="/autentificare" className="font-medium text-foreground">
              {t("Autentifică-te", "Sign in", "Connectez-vous")}
            </Link>.
          </p>
        </form>
      </div>
    </AuthFormCard>
  );
}
