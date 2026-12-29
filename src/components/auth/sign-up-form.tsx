"use client";

import { checkNewPassword, passwordErrorMessages } from "@/lib/auth/password-policy";

import { useTranslations, useUiMessages } from "@/components/layout/language-provider";
import { useRouter } from "@/components/navigation/use-app-router";
import { type SubmitEvent, useState } from "react";

import { AccountTypeSwitcher } from "@/components/auth/account-type-switcher";
import { AuthFormCard } from "@/components/auth/auth-form-card";
import { PendingSubmitButton } from "@/components/auth/pending-submit-button";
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
  const t = useTranslations();
  const ui = useUiMessages();
  const router = useRouter();

  const [isPending, setIsPending] = useState(false);
  const [passwordMatch, setPasswordMatch] = useState(true);
  const [passwordWarning, setPasswordWarning] = useState<string | null>(null);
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
    const confirmPassword = String(
      formData.get("confirmPassword") ?? "",
    );

    const problem = checkNewPassword(password);
    if (problem) {
      setPasswordMatch(true);
      setErrorMessage(null);
      setPasswordWarning(ui(problem.message));
      return;
    }

    setPasswordWarning(null);
    if (password !== confirmPassword) {
      setPasswordMatch(false);
      setErrorMessage(null);
      return;
    }

    setPasswordMatch(true);
    setIsPending(true);
    setErrorMessage(null);

    try {
      const { error } = await authClient.signUp.email(
        {
          name,
          email,
          password,
          callbackURL: "/verifica-email?verificat=1",
        },
        {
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
          setPasswordWarning(ui(passwordErrorMessages[error.code as keyof typeof passwordErrorMessages]));
          return;
        }
        setErrorMessage(
          t("Contul nu a putut fi creat. Verifică datele și încearcă din nou.", "Your account could not be created. Check your details and try again.", "Impossible de créer votre compte. Vérifiez vos informations et réessayez."),
        );
        return;
      }

      try {
        window.sessionStorage.setItem(
          "universident-verification-email",
          email.trim(),
        );
      } catch {
        // Formularul de retrimitere rămâne utilizabil manual.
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
          onChange={setSelectedAccountType}
        />

        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            placeholder={nameLabel}
            aria-label={nameLabel}
            required
          />

          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder={emailLabel}
            aria-label={emailLabel}
            required
          />

          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder={passwordLabel}
            aria-label={passwordLabel}
            aria-invalid={!!passwordWarning}
            aria-describedby={passwordWarning ? "password-warning" : undefined}
            onChange={() => setPasswordWarning(null)}
            maxLength={128}
            required
          />

          <PasswordInput
            id="confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder={confirmPasswordLabel}
            aria-label={confirmPasswordLabel}
            maxLength={128}
            aria-describedby={passwordMatch ? undefined : "confirm-password-error"}
            aria-invalid={!passwordMatch}
            required
          />

          {isStudent ? (
            <label className="flex cursor-pointer items-start gap-2 rounded-xl border bg-muted/20 p-3 text-sm">
              <Checkbox name="confirmedDeclaration" value={declaration.version} required className="mt-0.5" />
              <span>{ui(declaration.text)}</span>
            </label>
          ) : null}

          <div className="grid gap-2 rounded-xl border bg-muted/20 p-3 text-sm">
            <Link href={termsPath} target="_blank" className="w-fit font-medium underline underline-offset-4">
              {ui(terms.title)}
            </Link>
            <label className="flex cursor-pointer items-start gap-2">
              <Checkbox name="confirmedTerms" value={terms.version} required className="mt-0.5" />
              <span>{ui(terms.text)}</span>
            </label>
          </div>

          <div key={privacyPolicy.version} className="grid gap-2 rounded-xl border bg-muted/20 p-3 text-sm">
            <Link href={privacyNoticePath} target="_blank" className="w-fit font-medium underline underline-offset-4">
              {ui("Citește informarea despre datele personale")}
            </Link>
            <label className="flex cursor-pointer items-start gap-2">
              <Checkbox name="confirmedPrivacy" value={privacyPolicy.version} required className="mt-0.5" />
              <span>{t("Confirm că am citit informarea.", "I confirm that I have read the notice.", "Je confirme avoir lu la notice.")}</span>
            </label>
          </div>

          {passwordWarning ? (
            <p id="password-warning" role="alert" className="text-sm text-destructive">
              {passwordWarning}
            </p>
          ) : null}

          {!passwordMatch ? (
            <p
              id="confirm-password-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {t("Parolele nu coincid.", "The passwords do not match.", "Les mots de passe ne correspondent pas.")}
            </p>
          ) : null}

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
