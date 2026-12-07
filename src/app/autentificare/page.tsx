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

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const t = await getTranslations();
  const returnTo = safeChatReturnTo((await searchParams).next);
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
      <SignInForm returnTo={returnTo} />
    </AuthFormCard>
  );
}
