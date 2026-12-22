import { redirect } from "next/navigation";
import { getUiMessages } from "@/lib/language/server";
import { AuthFormCard } from "@/components/auth/auth-form-card";
import { PolicyConfirmationForm } from "@/components/auth/policy-confirmation-form";
import Link from "@/components/navigation/app-link";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { hasConfirmedPolicy, missingAccountPolicy } from "@/lib/account/policy-confirmation-service";
import { chatPolicyForRole, chatRulesPath, policyConfirmations, privacyNoticePath, termsPath } from "@/lib/account/policy-confirmations";
import { safeChatReturnTo } from "@/lib/chat/policy";
import { prisma } from "@/lib/prisma";
import { privateRobots } from "@/lib/seo/metadata";

export async function generateMetadata() {
  const ui = await getUiMessages();
  return { title: ui("Confirmări pentru cont"), robots: privateRobots };
}

export default async function AccountConfirmationsPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const ui = await getUiMessages();
  const query = await searchParams;
  const chatDestination = safeChatReturnTo(query.next);
  const next = chatDestination ?? (query.next === "acasa" ? "acasa" : null);
  const session = await requireAccountPageSession(chatDestination ?? undefined);
  const accountPolicy = await missingAccountPolicy(session.user);
  const chatPolicy = chatDestination ? chatPolicyForRole(session.user.role) : null;
  const policy = accountPolicy ?? (chatPolicy && !await hasConfirmedPolicy(session.user.id, chatPolicy) ? chatPolicy : null);

  if (!policy) redirect(chatDestination ?? (next === "acasa" ? "/" : "/cont"));

  const privacy = policy === "patientPrivacy" || policy === "studentPrivacy";
  const confirmation = policyConfirmations[policy];
  const profile = policy === "studentDeclaration"
    ? await prisma.studentProfile.findUnique({
        where: { userId: session.user.id },
        select: { university: true, studyYear: true },
      })
    : null;

  return (
    <AuthFormCard title={ui(confirmation.title)} description={ui("Citește și confirmă înainte de a continua.")}>
      <div className="space-y-4">
        {policy === "studentDeclaration" ? (
          <div className="space-y-2 text-sm">
            <p>{ui("Revizuiește informațiile din profilul profesional înainte de a le confirma.")}</p>
            {profile ? <p>{session.user.name} · {profile.university}{" "}{ui("· Anul")}{" "}{profile.studyYear}</p> : null}
            <Link href="/cont/profil-student" className="font-medium underline underline-offset-4">{ui("Deschide profilul profesional >")}</Link>
          </div>
        ) : (
          <Link
            href={policy === "terms" ? termsPath : privacy ? privacyNoticePath : chatRulesPath}
            target="_blank"
            className="text-sm font-medium underline underline-offset-4"
          >
            {policy === "terms" ? ui(confirmation.title) : privacy ? ui("Citește informarea despre datele personale") : ui("Citește regulile și află cum sunt verificate mesajele")}
          </Link>
        )}
        <PolicyConfirmationForm key={confirmation.version} version={confirmation.version} text={ui(confirmation.text)} next={next} />
      </div>
    </AuthFormCard>
  );
}
