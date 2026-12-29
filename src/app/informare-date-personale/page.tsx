import { OperatorContact } from "@/components/layout/operator-contact";
import { CalendarDays, MessageSquare, UserRound, UserRoundX } from "lucide-react";

import Link from "@/components/navigation/app-link";
import { getTranslations, getUiMessages } from "@/lib/language/server";
import { Card, CardContent } from "@/components/ui/card";
import { chatRulesPath, privacyNoticeTitle } from "@/lib/account/policy-confirmations";

export async function generateMetadata() {
  const ui = await getUiMessages();
  return { title: ui(privacyNoticeTitle) };
}

export default async function PrivacyUpdatePage() {
  const ui = await getUiMessages();
  const t = await getTranslations();
  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <article className="w-full max-w-6xl" aria-labelledby="privacy-title">
        <header className="mb-6">
          <h1 id="privacy-title">{ui(privacyNoticeTitle)}</h1>
          <p className="mt-3 text-sm text-muted-foreground"><OperatorContact /></p>
        </header>
        <Card>
          <CardContent className="divide-y">
            <section aria-labelledby="privacy-account" className="space-y-2 pb-5">
              <h2 id="privacy-account" className="flex items-start gap-3 text-lg font-semibold">
                <UserRound className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.7} aria-hidden="true" />
                <span>{ui("Cont și autentificare")}</span>
              </h2>
              <p className="pl-8 text-muted-foreground leading-relaxed">{ui("Universident folosește datele contului pentru autentificare și verificarea adresei de email. Data nașterii este cerută înainte de prima programare, pentru verificarea vârstei și calcularea vârstei la data programării.")}</p>
              <p className="pl-8 text-muted-foreground leading-relaxed">{t(
                "La înregistrare, resetare sau schimbarea parolei, verificăm dacă noua parolă apare în breșe de date. Serverul trimite serviciului Pwned Passwords doar primele cinci caractere ale amprentei criptografice a parolei. Comparația se face pe serverul nostru.",
                "When you register, reset or change your password, we check for known breaches. Our server sends only the first five characters of the password hash to Pwned Passwords and compares the results locally.",
                "À l’inscription, à la réinitialisation ou au changement du mot de passe, nous vérifions les fuites connues. Notre serveur envoie uniquement les cinq premiers caractères de l’empreinte du mot de passe à Pwned Passwords et compare les résultats localement."
              )}</p>
            </section>

            <section className="space-y-2 py-5 pl-8">
              <h2 className="text-lg font-semibold">{t("Cookie-uri și statistici", "Cookies and statistics", "Cookies et statistiques")}</h2>
              <p className="leading-relaxed text-muted-foreground">{t(
                "Folosim cookie-uri pentru autentificare și pentru a reține limba aleasă timp de un an. Browserul poate păstra și tema, preferințele de afișare și, temporar, adresa de email pentru verificarea contului.",
                "We use cookies for authentication and to remember your chosen language for one year. Your browser may also store the theme, display preferences and, temporarily, your email for account verification.",
                "Nous utilisons des cookies pour l’authentification et pour mémoriser la langue choisie pendant un an. Le navigateur peut aussi conserver le thème, les préférences d’affichage et, temporairement, votre adresse e-mail pour vérifier le compte.",
              )}</p>
              <p className="leading-relaxed text-muted-foreground">{t(
                "Numărăm zilnic accesările fără autentificare ale paginii principale, listei de studenți și formularului de înscriere pentru pacienți, precum și conturile de pacient create. Statisticile păstrează doar totaluri, fără cookie-uri de analiză, adrese IP sau identificatori de vizitator.",
                "We count daily signed-out requests for the home page, student directory and patient registration form, and new patient accounts. Statistics store totals only, without analytics cookies, IP addresses or visitor IDs.",
                "Nous comptons chaque jour les accès hors connexion à l’accueil, à la liste des étudiants et au formulaire patient, ainsi que les nouveaux comptes patients. Les statistiques ne conservent que des totaux, sans cookies de mesure, adresses IP ni identifiants de visiteurs.",
              )}</p>
            </section>
            <section aria-labelledby="privacy-appointments" className="space-y-2 py-5">
              <h2 id="privacy-appointments" className="flex items-start gap-3 text-lg font-semibold">
                <CalendarDays className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.7} aria-hidden="true" />
                <span>{ui("Programări și recenzii")}</span>
              </h2>
              <p className="pl-8 text-muted-foreground leading-relaxed">{ui("Studentul cu care ai o programare sau o cerere poate vedea numele tău, fotografia de profil dacă ai adăugat una, vârsta calculată, nota pentru programarea respectivă, descrierea opțională, recenziile publicate despre tine și istoricul programărilor voastre. Profilul pacientului este privat. Dacă publici o recenzie pe profilul unui student, aceasta afișează numele și inițialele tale. Fotografia ta rămâne privată.")}</p>
              <p className="pl-8 text-muted-foreground leading-relaxed">{ui("Universident folosește OpenAI pentru a traduce automat descrierile scrise de utilizatori și comentariile recenziilor publicate. Serviciul primește textul de tradus și limbile de afișare.")}</p>
            </section>

            <section aria-labelledby="privacy-chat" className="space-y-2 py-5">
              <h2 id="privacy-chat" className="flex items-start gap-3 text-lg font-semibold">
                <MessageSquare className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.7} aria-hidden="true" />
                <span>{ui("Chat și istoricul contului")}</span>
              </h2>
              <div className="space-y-3 pl-8 text-muted-foreground leading-relaxed">
                <p>{ui("Chatul este destinat organizării programărilor confirmate. Textul mesajelor este verificat automat prin OpenAI înainte de livrare. Conversațiile sunt păstrate în istoricul privat al programărilor, inclusiv după închiderea trimiterii mesajelor. Aplicația păstrează acest istoric până la o intervenție de ștergere.")}</p>
                <p>{ui("Când un participant cere traducerea, Universident trimite la OpenAI textul acelui mesaj și limba de afișare. Traducerea se păstrează împreună cu mesajul și este accesibilă doar participanților la conversație.")}</p>
                <p>{ui("Conturile existente păstrează profilul și istoricul salvat al programărilor, recenziilor și conversațiilor, acolo unde acestea există. Confirmările pentru noile reguli sunt înregistrate separat, cu data, ora și versiunea textului.")}</p>
                <Link href={chatRulesPath} className="inline-block font-medium text-foreground underline underline-offset-4">{ui("Regulile chatului și verificarea mesajelor >")}</Link>
              </div>
            </section>
            <section className="space-y-3 py-5 pl-8 leading-relaxed text-muted-foreground">
              <h2 className="text-lg font-semibold text-foreground">{t("Ce păstrează OpenAI", "What OpenAI retains", "Conservation par OpenAI")}</h2>
              <p>{t(
                "Textele trimise prin API pentru verificare și traducere pot fi prelucrate în afara Spațiului Economic European, inclusiv în SUA. OpenAI nu folosește implicit datele API pentru antrenarea modelelor. Pentru detalii despre transferuri și o copie a garanțiilor aplicabile, scrie la contact@universident.ro.",
                "Texts sent through the API for checks and translation may be processed outside the European Economic Area, including in the US. By default OpenAI does not train models on API data. For transfer details and a copy of applicable safeguards, contact contact@universident.ro.",
                "Les textes envoyés par API pour vérification et traduction peuvent être traités hors de l’Espace économique européen, y compris aux États-Unis. Par défaut, OpenAI n’utilise pas les données API pour entraîner ses modèles. Pour des précisions sur les transferts et une copie des garanties applicables, écrivez à contact@universident.ro.",
              )}</p>
              <p>{t(
                "OpenAI indică faptul că serviciul Moderations nu păstrează textul. Pentru verificarea contextuală și traduceri folosim și Responses, cu salvarea răspunsurilor dezactivată. Jurnalele de prevenire a abuzurilor pot include textul și răspunsul timp de până la 30 de zile în mod implicit. OpenAI le poate păstra mai mult dacă legea o cere sau dacă este necesar pentru protejarea serviciilor ori a altor persoane.",
                "OpenAI reports no text retention for Moderations. Context checks and translations use Responses with response storage disabled. Abuse monitoring logs may include input and output for up to 30 days by default, or longer if required by law or needed to protect services or others.",
                "OpenAI indique que Moderations ne conserve pas le texte. Les vérifications contextuelles et traductions utilisent Responses sans enregistrement des réponses. Les journaux de prévention des abus peuvent contenir le texte et la réponse pendant 30 jours maximum par défaut, voire plus si la loi ou la protection des services ou de tiers l’exige.",
              )}</p>
              <a className="font-medium text-foreground underline underline-offset-4" href="https://developers.openai.com/api/docs/guides/your-data/">{ui("Politica OpenAI privind prelucrarea datelor >")}</a>
            </section>
            <section className="space-y-3 py-5 pl-8 leading-relaxed text-muted-foreground">
              <h2 className="text-lg font-semibold text-foreground">{t("Păstrarea datelor și drepturile tale", "Retention and your rights", "Conservation et droits")}</h2>
              <p>{t(
                "Păstrăm profilul cât timp ai cont. Istoricul programărilor, conversațiile și recenziile nu expiră automat. După ștergerea contului, istoricul rămas la celălalt participant nu are un termen automat de ștergere. Termenul de 30 de zile de la OpenAI nu se aplică datelor din Universident.",
                "We keep your profile while you have an account. Appointment history, conversations and reviews do not expire automatically. After deletion, the other participant’s remaining history has no automatic deletion deadline. OpenAI’s 30-day period does not apply to Universident data.",
                "Nous conservons votre profil pendant la durée du compte. Rendez-vous, conversations et avis n’expirent pas automatiquement. Après suppression, l’historique restant chez l’autre participant n’a pas de date de suppression automatique. Le délai de 30 jours d’OpenAI ne concerne pas les données d’Universident.",
              )}</p>
              <p>{t(
                "Poți cere acces la date și o copie, rectificarea, ștergerea, restricționarea prelucrării sau portabilitatea și te poți opune prelucrării, în condițiile legii. Dacă prelucrarea se bazează pe consimțământ, îl poți retrage oricând pentru viitor. Pentru solicitări, scrie la",
                "Subject to applicable law, you can request access, a copy, correction, erasure, restriction or portability and object to processing. Where consent applies, you can withdraw it at any time for future processing. Send requests to",
                "Selon les conditions légales, vous pouvez demander l’accès, une copie, la rectification, l’effacement, la limitation ou la portabilité et vous opposer au traitement. Vous pouvez retirer votre consentement à tout moment pour l’avenir lorsque le traitement en dépend. Écrivez à",
              )} <a className="underline" href="mailto:contact@universident.ro">contact@universident.ro</a>. {t("Poți depune o plângere la", "You can lodge a complaint with", "Vous pouvez déposer une plainte auprès de")} <a className="underline" href="https://www.dataprotection.ro/">ANSPDCP</a>.</p>
            </section>
            <section aria-labelledby="privacy-deletion" className="space-y-2 pt-5">
              <h2 id="privacy-deletion" className="flex items-start gap-3 text-lg font-semibold">
                <UserRoundX className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.7} aria-hidden="true" />
                <span>{ui("Ștergerea contului")}</span>
              </h2>
              <div className="space-y-3 pl-8 leading-relaxed text-muted-foreground">
                <p>{ui("Poți solicita ștergerea din „Securitate”. După ce introduci parola actuală, primești pe email un link prin care confirmi cererea. Confirmarea închide toate sesiunile și retrage profilul din aplicație.")}</p>
                <p>{ui("Cererile în așteptare se închid, iar programările confirmate care nu au început se anulează. Ceilalți participanți primesc o notificare în cont. Ei păstrează istoricul programărilor cu numele „Cont șters” în locul identității tale. Mesajele, notițele, recenziile dintre participanți și fotografia ta de profil sunt eliminate din aplicație.")}</p>
              </div>
            </section>
          </CardContent>
        </Card>
      </article>
    </main>
  );
}
