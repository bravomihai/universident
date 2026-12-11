import { KeyRound, Mail, Trash2 } from "lucide-react";
import Link from "@/components/navigation/app-link";

import { getUiMessages } from "@/lib/language/server";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { DeleteAccountForm } from "@/components/account/delete-account-form";
import { Card, CardContent } from "@/components/ui/card";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { UserRole } from "@/generated/prisma/enums";

export async function generateMetadata() {
  const ui = await getUiMessages();
  return { title: ui("Securitatea contului") };
}

type AccountSecurityPageProps = {
  searchParams: Promise<{
    emailSchimbat?: string | string[];
    error?: string | string[];
  }>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AccountSecurityPage({
  searchParams,
}: AccountSecurityPageProps) {
  const ui = await getUiMessages();
  const [session, params] = await Promise.all([
    requireAccountPageSession(),
    searchParams,
  ]);
  const emailWasChanged = firstValue(params.emailSchimbat) === "1";
  const emailChangeError = firstValue(params.error);

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="w-full max-w-4xl space-y-6">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">
            {ui("Securitatea contului")}
          </h1>
        </header>

        <section className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
                  <Mail className="size-4" aria-hidden="true" />
                </span>

                <h2 className="font-semibold">
                  {ui("Schimbă adresa de email")}
                </h2>
              </div>

              <dl className="w-full space-y-1 rounded-(--control-radius) border border-input bg-muted/45 px-3 py-2">
                <dt className="text-xs leading-4 text-muted-foreground">
                  {ui("Adresa actuală")}
                </dt>
                <dd className="text-base leading-5 font-medium [overflow-wrap:anywhere]">
                  {session.user.email}
                </dd>
              </dl>

              {emailWasChanged && !emailChangeError ? (
                <p
                  role="status"
                  className="text-sm text-muted-foreground"
                >
                  {ui("Adresa de email a fost schimbată.")}
                </p>
              ) : null}

              {emailChangeError ? (
                <p role="alert" className="text-sm text-destructive">
                  {ui("Linkul de verificare nu este valid sau a expirat.")}
                </p>
              ) : null}

              <ChangeEmailForm currentEmail={session.user.email} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
                  <KeyRound className="size-4" aria-hidden="true" />
                </span>

                <h2 className="font-semibold">{ui("Schimbă parola")}</h2>
              </div>

              <ChangePasswordForm />
              <p className="text-center text-sm text-muted-foreground">
                {ui("Ai uitat parola?")}{" "}
                <Link
                  href="/parola-uitata"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {ui("Resetează parola")}
                </Link>
              </p>
            </CardContent>
          </Card>
        </section>
        {session.user.role !== UserRole.ADMIN ? (
          <Card>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
                  <Trash2 className="size-4" aria-hidden="true" />
                </span>
                <h2 className="font-semibold">{ui("Șterge contul")}</h2>
              </div>
              <DeleteAccountForm />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
