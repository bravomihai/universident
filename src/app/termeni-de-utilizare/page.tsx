import { OperatorContact } from "@/components/layout/operator-contact";
import Link from "@/components/navigation/app-link";
import { Card, CardContent } from "@/components/ui/card";
import { policyConfirmations, privacyNoticePath } from "@/lib/account/policy-confirmations";
import { getTranslations, getUiMessages } from "@/lib/language/server";

export async function generateMetadata() {
  const ui = await getUiMessages();
  return { title: ui(policyConfirmations.terms.title) };
}

export default async function TermsPage() {
  const t = await getTranslations();
  const ui = await getUiMessages();
  const sections = [
    [
      t("Rolul platformei", "Role of the platform", "Rôle de la plateforme"),
      t("Universident pune în legătură pacienți adulți și studenți la Medicină Dentară care lucrează sub supraveghere. Platforma nu furnizează servicii medicale, diagnostice sau recomandări de tratament. Nu folosi platforma pentru urgențe.",
        "Universident connects adult patients with supervised dental students. The platform does not provide medical services, diagnoses or treatment recommendations. Do not use it for emergencies.",
        "Universident met en relation des patients adultes et des étudiants en médecine dentaire encadrés. La plateforme ne fournit ni soins médicaux, ni diagnostics, ni conseils thérapeutiques. Ne l’utilisez pas en cas d’urgence."),
    ],
    [
      t("Contul tău", "Your account", "Votre compte"),
      t("Folosește propriul cont, păstrează parola confidențială și actualizează datele când se schimbă. Ca pacient, trebuie să ai cel puțin 18 ani pentru a solicita o programare. Ca student, declară corect universitatea și anul de studiu și oferă doar activități permise sub supraveghere.",
        "Use your own account, protect your password and keep your details current. Patients must be at least 18 to request appointments. Students must state their university and year accurately and offer only activities permitted under supervision.",
        "Utilisez votre propre compte, protégez votre mot de passe et actualisez vos données. Les patients doivent avoir au moins 18 ans pour demander un rendez-vous. Les étudiants doivent indiquer leur université et leur année exactes et proposer uniquement des activités autorisées sous supervision."),
    ],
    [
      t("Programări", "Appointments", "Rendez-vous"),
      t("Cererea devine programare confirmată când o acceptă studentul. Anulează din cont cât mai devreme dacă nu mai poți ajunge. Confirmarea rezervă timpul și nu garantează efectuarea unui tratament. Discută procedura și eventualele costuri cu echipa care te primește. Acceptarea acestor termeni nu ține loc de consimțământ medical.",
        "An appointment is confirmed when the student accepts the request. Cancel in your account as early as possible if you cannot attend. Confirmation reserves time and does not guarantee treatment. Discuss procedures and costs with the care team. Accepting these terms does not replace medical consent.",
        "Le rendez-vous est confirmé quand l’étudiant accepte la demande. En cas d’empêchement, annulez dès que possible depuis votre compte. La réservation ne garantit aucun soin. Discutez des actes et des coûts éventuels avec l’équipe soignante. L’acceptation de ces conditions ne remplace pas le consentement médical."),
    ],
    [
      t("Mesaje și recenzii", "Messages and reviews", "Messages et avis"),
      t("Folosește chatul doar pentru organizarea programărilor. Nu solicita și nu trimite date medicale sau documente. Respectă ceilalți participanți și descrie în recenzii doar experiența proprie, fără a divulga informații private.",
        "Use chat only for appointment logistics. Do not request or send medical details or documents. Respect others and review only your own experience without disclosing private information.",
        "Réservez la messagerie à l’organisation des rendez-vous. Ne demandez et ne transmettez ni données médicales ni documents. Respectez les autres et décrivez uniquement votre expérience sans divulguer d’informations privées."),
    ],
    [
      t("Închiderea contului și sesizări", "Account closure and complaints", "Fermeture du compte et réclamations"),
      t("Poți cere ștergerea contului din secțiunea „Securitate”. Pentru întrebări sau sesizări, scrie la adresa de mai jos. Înregistrăm data și versiunea termenilor acceptați.",
        "You can request account deletion under Security. Send questions or complaints to the address below. We record the date and version of the terms accepted.",
        "Vous pouvez demander la suppression de votre compte dans la rubrique Sécurité. Adressez vos questions ou réclamations à l’adresse ci-dessous. Nous enregistrons la date et la version des conditions acceptées."),
    ],
  ];
  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <article className="w-full max-w-3xl space-y-6">
        <h1>{ui(policyConfirmations.terms.title)}</h1>
        <p className="text-sm text-muted-foreground">{policyConfirmations.terms.version} · <OperatorContact /></p>
        <Card>
          <CardContent className="divide-y">
            {sections.map(([title, body]) => (
              <section key={title} className="space-y-2 py-5 first:pt-0 last:pb-0">
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="leading-relaxed text-muted-foreground">{body}</p>
              </section>
            ))}
          </CardContent>
        </Card>
        <Link href={privacyNoticePath} className="underline underline-offset-4">{ui("Citește informarea despre datele personale")} &gt;</Link>
      </article>
    </main>
  );
}
