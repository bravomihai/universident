import { getUiMessages } from "@/lib/language/server";
import { privateRobots } from "@/lib/seo/metadata";
import { KeyRound } from "lucide-react";
import type { Metadata } from "next";

import { AuthFormCard } from "@/components/auth/auth-form-card";
import { PasswordResetRequestForm } from "@/components/auth/password-reset-request-form";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { robots: privateRobots,
  title: ui("Ai uitat parola?"),
  description:
    ui("Solicită un link pentru resetarea parolei contului Universident."),
  referrer: "no-referrer",
};
}

export default async function ForgotPasswordPage() {
  const ui = await getUiMessages();
  return (
    <AuthFormCard
      title={ui("Ai uitat parola?")}
      description={ui("Introdu adresa de email pentru a primi un link de resetare.")}
      icon={<KeyRound className="size-5" aria-hidden="true" />}
    >
      <PasswordResetRequestForm />
    </AuthFormCard>
  );
}
