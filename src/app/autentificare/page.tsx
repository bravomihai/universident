import { getUiMessages } from "@/lib/language/server";
import { getTranslations } from "@/lib/language/server";
import { privateRobots } from "@/lib/seo/metadata";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AuthFormCard } from "@/components/auth/auth-form-card";
import { SignInForm } from "@/components/auth/sign-in-form";
import { safeChatReturnTo } from "@/lib/chat/policy";
import { auth } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { robots: privateRobots,
  title: ui("Autentificare"),
  description: ui("Autentifică-te în contul tău Universident."),
};
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; emailSchimbat?: string; error?: string }> }) {
  const t = await getTranslations();
  const params = await searchParams;
  const returnTo = safeChatReturnTo(params.next);
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect(
      session.user.emailVerified ? "/confirma-reguli" + (returnTo ? "?next=" + encodeURIComponent(returnTo) : "") : returnTo ? `/verifica-email?next=${encodeURIComponent(returnTo)}` : "/verifica-email",
    );
  }

  return (
    <AuthFormCard
      title={t("Autentificare", "Sign in", "Connexion")}
      description={t("Introdu datele contului tău Universident.", "Enter your Universident account details.", "Saisissez les identifiants de votre compte Universident.")}
    >
      {params.emailSchimbat === "1" && (
        <p role="status" className="text-sm text-muted-foreground">
          {params.error
            ? t("Linkul de verificare nu este valid sau a expirat.", "The verification link is invalid or expired.", "Le lien de vérification est invalide ou expiré.")
            : t("Adresa de email a fost schimbată. Autentifică-te din nou cu noua adresă.", "Your email has changed. Sign in again with your new address.", "Votre adresse e-mail a changé. Reconnectez-vous avec la nouvelle adresse.")}
        </p>
      )}
      <SignInForm returnTo={returnTo} />
    </AuthFormCard>
  );
}
