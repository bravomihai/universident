"use client";

import { useAuthValidation } from "@/components/auth/use-auth-validation";
import { useTranslations } from "@/components/layout/language-provider";
import Link from "@/components/navigation/app-link";
import { useRouter } from "@/components/navigation/use-app-router";
import { type SubmitEvent, useState } from "react";

import { AuthFormField } from "@/components/auth/auth-form-field";
import { PendingSubmitButton } from "@/components/auth/pending-submit-button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";

export function SignInForm({ returnTo }: { returnTo?: string | null }) {
  const validation = useAuthValidation();
  const t = useTranslations();
  const router = useRouter();

  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsPending(true);
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);

    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    try {
      const { error } = await authClient.signIn.email({
        email,
        password,
      });

      if (error) {
        if (error.code === "EMAIL_NOT_VERIFIED") {
          try {
            window.sessionStorage.setItem(
              "universident-verification-email",
              email.trim(),
            );
          } catch {
            // Formularul de retrimitere rămâne utilizabil manual.
          }

          router.replace(returnTo ? `/verifica-email?next=${encodeURIComponent(returnTo)}` : "/verifica-email");
          return;
        }

        setErrorMessage(t("Emailul sau parola sunt incorecte.", "The email address or password is incorrect.", "L’adresse e-mail ou le mot de passe est incorrect."));
        return;
      }

      router.replace("/confirma-reguli?next=" + encodeURIComponent(returnTo ?? "acasa"));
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
    <form className="space-y-4" onSubmit={handleSubmit}>
      <AuthFormField htmlFor="email" label={t("Adresă de email", "Email address", "Adresse e-mail")}>
        <Input
          id="email"
          {...validation.field("email")}
          type="email"
          autoComplete="email"
          required
        />
        {validation.feedback("email")}
      </AuthFormField>

      <AuthFormField htmlFor="password" label={t("Parolă", "Password", "Mot de passe")}>
        <PasswordInput
          id="password"
          {...validation.field("password")}
          autoComplete="current-password"
          required
        />
        {validation.feedback("password")}
      </AuthFormField>

      {errorMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}

      <PendingSubmitButton
        isPending={isPending}
        pendingText={t("Se autentifică...", "Signing in…", "Connexion en cours…")}
      >
        {t("Autentificare", "Sign in", "Se connecter")}
      </PendingSubmitButton>

      <div
        className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 md:flex-nowrap"
        data-auth-secondary-actions
      >
        <p
          className="shrink-0 text-center text-sm text-muted-foreground"
          data-auth-secondary-action
        >
          {t("Ai uitat parola?", "Forgot your password?", "Mot de passe oublié ?")}{" "}
          <Link
            href="/parola-uitata"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t("Resetează parola", "Reset password", "Réinitialiser le mot de passe")}
          </Link>
        </p>

        <p
          className="shrink-0 text-center text-sm text-muted-foreground"
          data-auth-secondary-action
        >
          {t("Nu ai încă un cont?", "Don’t have an account?", "Vous n’avez pas encore de compte ?")}{" "}
          <Link
            href="/inregistrare"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {t("Creează unul", "Create one", "Créer un compte")}
          </Link>
        </p>
      </div>
    </form>
  );
}
