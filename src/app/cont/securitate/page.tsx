import { KeyRound, Mail, Trash2 } from "lucide-react";
import Link from "@/components/navigation/app-link";

import { getUiMessages } from "@/lib/language/server";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { DeleteAccountForm } from "@/components/account/delete-account-form";
import { BackLink } from "@/components/ui/back-link";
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
        <BackLink />

        <header className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            {ui("Securitatea contului")}
          </h1>
          <p className="text-muted-foreground">
            {ui("Gestionează adresa de email și parola contului tău.")}
          </p>
        </header>

        <section className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
                  <Mail className="size-4" aria-hidden="true" />
                </span>

                <div className="space-y-1">
                  <h2 className="font-semibold">
                    {ui("Schimbă adresa de email")}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {ui("Noua adresă va deveni activă după ce o confirmi.")}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">
                  {ui("Adresa actuală")}
                </p>
                <p className="break-all text-sm font-medium">
                  {session.user.email}
                </p>
              </div>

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
              <div className="flex items-start gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
                  <KeyRound className="size-4" aria-hidden="true" />
                </span>

                <div className="space-y-1">
                  <h2 className="font-semibold">{ui("Schimbă parola")}</h2>
                  <p className="text-sm text-muted-foreground">
                    {ui("Vei avea nevoie de parola actuală pentru a seta una nouă.")}
                  </p>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                {ui("După schimbare, celelalte sesiuni vor fi deconectate pentru protejarea contului.")}
              </p>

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
          <Card className="gap-4 md:grid md:grid-cols-2 md:items-start">
            <CardContent>
              <div className="flex items-start gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
                  <Trash2 className="size-4" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <h2 className="font-semibold">{ui("Șterge contul")}</h2>
                  <p className="text-sm text-muted-foreground">{ui("Introdu parola actuală. Îți vom trimite pe email un link pentru a confirma ștergerea definitivă.")}</p>
                </div>
              </div>
            </CardContent>
            <CardContent>
              <DeleteAccountForm />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
