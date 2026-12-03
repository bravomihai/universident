import { CalendarPlus, Clock3, GraduationCap, HeartHandshake, UserRoundCheck, type LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { getLanguage } from "@/lib/language/server";
import { translator } from "@/lib/language/language";
import { publicAnswers } from "@/lib/seo/public-answers";

type QuestionId = (typeof publicAnswers)[number]["id"];

const questionIcons: Record<QuestionId, LucideIcon> = {
  "ce-este-universident": HeartHandshake,
  "cine-realizeaza-tratamentele": GraduationCap,
  "cum-solicit-programare": CalendarPlus,
  "cine-se-poate-programa": UserRoundCheck,
  "confirmarea-programarii": Clock3,
};

const translations: Record<QuestionId, { en: [string, string]; fr: [string, string] }> = {
  "ce-este-universident": {
    en: ["What is Universident?", "Universident connects adult patients with dental students who provide care under supervision."],
    fr: ["Qu’est-ce qu’Universident ?", "Universident met en relation des patients adultes avec des étudiants en médecine dentaire qui réalisent des soins sous supervision."],
  },
  "cine-realizeaza-tratamentele": {
    en: ["Who provides the care?", "Dental students provide care under supervision. Their public profile shows their university and year of study."],
    fr: ["Qui réalise les soins ?", "Les étudiants en médecine dentaire réalisent les soins sous supervision. Leur profil public indique leur université et leur année d’études."],
  },
  "cum-solicit-programare": {
    en: ["How do I request an appointment?", "Choose a treatment and city, review the results and select an available time. To send your request, you need a patient account with a verified email address and a date of birth on file."],
    fr: ["Comment demander un rendez-vous ?", "Choisissez un soin et une ville, consultez les résultats, puis sélectionnez un créneau disponible. Pour envoyer la demande, vous devez avoir un compte patient, une adresse e-mail vérifiée et une date de naissance renseignée."],
  },
  "cine-se-poate-programa": {
    en: ["Who can request an appointment?", "Appointments through Universident are for patients aged 18 or over. Enter your date of birth in your private profile before requesting your first appointment."],
    fr: ["Qui peut prendre rendez-vous ?", "Les rendez-vous sur Universident sont réservés aux patients âgés d’au moins 18 ans. Renseignez votre date de naissance dans votre profil privé avant votre première demande."],
  },
  "confirmarea-programarii": {
    en: ["Is my request confirmed automatically?", "The student needs to confirm your request. You can check its status under Appointments in your account."],
    fr: ["Ma demande est-elle confirmée automatiquement ?", "L’étudiant doit confirmer votre demande. Vous pouvez suivre son état dans la rubrique Rendez-vous de votre compte."],
  },
};

export async function PublicQuestions() {
  const language = await getLanguage();
  const t = translator(language);
  return (
    <section id="intrebari-frecvente" className="home-section" aria-labelledby="public-questions-title">
      <div className="home-section-heading">
        <h2 id="public-questions-title">{t("Întrebări despre Universident", "Questions about Universident", "Questions sur Universident")}</h2>
      </div>
      <Card>
        <CardContent>
          <dl className="divide-y">
            {publicAnswers.map((entry) => {
              const Icon = questionIcons[entry.id];
              const [question, answer] = language === "ro" ? [entry.question, entry.answer] : translations[entry.id][language];
              return (
                <div key={entry.id} id={entry.id} className="space-y-2 py-5 first:pt-0 last:pb-0">
                  <dt className="flex items-start gap-3 text-lg font-semibold">
                    <Icon className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.7} aria-hidden="true" />
                    <span className="min-w-0">{question}</span>
                  </dt>
                  <dd className="max-w-3xl pl-8 text-muted-foreground leading-relaxed">{answer}</dd>
                </div>
              );
            })}
          </dl>
        </CardContent>
      </Card>
    </section>
  );
}
