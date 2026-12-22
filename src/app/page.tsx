import { countPageRequest } from "@/lib/analytics/count";
import { Suspense } from "react";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { UserRole } from "@/generated/prisma/enums";
import { auth } from "@/lib/auth";
import { CalendarDays, CircleHelp, ClipboardCheck, GraduationCap, Search, ShieldCheck, UserRound } from "lucide-react";
import { ToothHero } from "@/components/home/tooth-hero";
import { HowItWorksCard } from "@/components/home/how-it-works-card";
import { StudentJoinLink } from "@/components/home/student-join-link";
import { RecentStudents, RecentStudentsLoading } from "@/components/home/recent-students";
import { PublicStudentSearchForm } from "@/components/public-students/public-student-search-form";
import { getPublicStudentCatalog } from "@/lib/public-students/public-student-service";
import { HomeSectionLink } from "@/components/layout/home-section-link";
import { Button } from "@/components/ui/button";
import { NavigationLink } from "@/components/ui/navigation-link";
import { homeMetadata } from "@/lib/seo/metadata";
import { PublicQuestions } from "@/components/home/public-questions";
import { StructuredData } from "@/components/seo/structured-data";
import { homeStructuredData } from "@/lib/seo/structured-data";
import { getLanguage, getTranslations } from "@/lib/language/server";
import "@/components/home/home.css";

export async function generateMetadata() {
  return homeMetadata(await getLanguage());
}

async function HomeStudentSearch() {
  const t = await getTranslations();
  let catalog;
  try {
    catalog = await getPublicStudentCatalog();
  } catch (error) {
    unstable_rethrow(error);
    return <p className="text-sm text-muted-foreground">{t("Căutarea este momentan indisponibilă.", "Search is temporarily unavailable.", "La recherche est momentanément indisponible.")}</p>;
  }
  return (
    <PublicStudentSearchForm
      treatments={catalog.treatments}
      cities={catalog.cities}
      trailingAction={
        <Button asChild variant="outline" size="sm" className="h-(--control-height)! md:hidden">
          <HomeSectionLink sectionId="cum-functioneaza">
            <CircleHelp aria-hidden="true" className="max-[381px]:hidden" />
            {t("Cum funcționează", "How it works", "Comment ça marche")}
          </HomeSectionLink>
        </Button>
      }
    />
  );
}

export default async function Home() {
  const language = await getLanguage();
  const t = await getTranslations();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) await countPageRequest("home");
  const excludedUserId = session?.user.role === UserRole.STUDENT ? session.user.id : undefined;
  return (
    <main id="main-content" className="home-page">
      <StructuredData data={homeStructuredData(language)} />
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-inner">
          <div className="home-hero-intro">
            <p className="home-hero-note card-adjacent">
              <ShieldCheck aria-hidden="true" />
              <span>{t("Tratamente realizate sub supervizare.", "Dental care under supervision.", "Soins dentaires sous supervision.")}</span>
            </p>
            <h1 id="home-title">
              {t("Practică pentru studenți.", "Hands-on practice for students.", "De la pratique pour les étudiants.")}
              <span>{t("Îngrijire pentru pacienți.", "Dental care for patients.", "Des soins pour les patients.")}</span>
            </h1>
          </div>
          <ToothHero />
          <div className="home-hero-details">
            <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">{t("Se încarcă filtrele…", "Loading filters…", "Chargement des filtres…")}</p>}>
              <HomeStudentSearch />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="home-section home-recent" aria-labelledby="recent-title">
        <div className="home-section-heading home-heading-row heading-actions">
          <div>
            <h2 id="recent-title">{t("Studenți", "Students", "Étudiants")}</h2>
          </div>
          <NavigationLink className="home-browse-action" href="/studenti">{t("Vezi toți studenții", "Browse all students", "Voir tous les étudiants")}</NavigationLink>
        </div>
        <Suspense fallback={<RecentStudentsLoading />}>
          <RecentStudents excludedUserId={excludedUserId} />
        </Suspense>
      </section>

      <section className="home-section home-how" aria-labelledby="how-title">
        <div className="home-section-heading">
          <h2 id="how-title">{t("Cum funcționează", "How it works", "Comment ça marche")}</h2>
        </div>
        <HowItWorksCard>
          <div className="home-how-guide" aria-labelledby="patient-guide-title">
            <h3 id="patient-guide-title">{t("Pentru pacienți", "For patients", "Pour les patients")}</h3>
            <ol className="home-booking-steps" role="list">
              <li>
                <span className="home-booking-step-icon"><Search aria-hidden="true" /></span>
                <h4>{t("Alege tratamentul și orașul", "Choose a treatment and city", "Choisissez un soin et une ville")}</h4>
                <p>
                  {t("Caută serviciul de care ai nevoie, acolo unde îți este la îndemână.", "Find the care you need in a location that works for you.", "Trouvez les soins dont vous avez besoin dans un lieu qui vous convient.")}
                </p>
              </li>
              <li>
                <span className="home-booking-step-icon"><UserRound aria-hidden="true" /></span>
                <h4>{t("Descoperă profilurile", "Explore student profiles", "Découvrez les profils")}</h4>
                <p>
                  {t("Cunoaște studentul și consultă recenziile de pe profil.", "Learn about the student and read their reviews.", "Faites connaissance avec l’étudiant et consultez les avis sur son profil.")}
                </p>
              </li>
              <li>
                <span className="home-booking-step-icon"><CalendarDays aria-hidden="true" /></span>
                <h4>{t("Alege un interval disponibil", "Choose an available time", "Choisissez un créneau disponible")}</h4>
                <p>
                  {t("Trimite cererea pentru programare și urmărește confirmarea din contul tău.", "Request an appointment and check your account for confirmation.", "Envoyez une demande de rendez-vous et suivez sa confirmation depuis votre compte.")}
                </p>
              </li>
            </ol>
          </div>
          <div className="home-how-guide" aria-labelledby="student-guide-title">
            <h3 id="student-guide-title">{t("Pentru studenți", "For students", "Pour les étudiants")}</h3>
            <ol className="home-booking-steps home-student-steps" role="list">
              <li>
                <span className="home-booking-step-icon"><UserRound aria-hidden="true" /></span>
                <h4>{t("Creează-ți contul", "Create your account", "Créez votre compte")}</h4>
                <p>{t("Înregistrează-te ca student, confirmă adresa de email și completează-ți profilul.", "Sign up as a student, verify your email address and complete your profile.", "Inscrivez-vous en tant qu’étudiant, confirmez votre adresse e-mail et complétez votre profil.")}</p>
              </li>
              <li>
                <span className="home-booking-step-icon"><ClipboardCheck aria-hidden="true" /></span>
                <h4>{t("Adaugă resursele", "Add your treatments and locations", "Ajoutez vos soins et lieux de pratique")}</h4>
                <p>{t("Configurează tratamentele pe care le oferi și locațiile în care lucrezi.", "List the treatments you offer and the locations where you work.", "Indiquez les soins que vous proposez et les lieux où vous exercez.")}</p>
              </li>
              <li>
                <span className="home-booking-step-icon"><CalendarDays aria-hidden="true" /></span>
                <h4>{t("Setează disponibilitatea", "Set your availability", "Indiquez vos disponibilités")}</h4>
                <p>{t("Adaugă intervale în calendar și alege locația și tratamentele pentru fiecare interval.", "Add time slots to the calendar and choose the location and treatments for each one.", "Ajoutez des créneaux au calendrier et choisissez un lieu et des soins pour chacun.")}</p>
              </li>
              <li>
                <span className="home-booking-step-icon"><GraduationCap aria-hidden="true" /></span>
                <h4>{t("Publică-ți profilul", "Publish your profile", "Publiez votre profil")}</h4>
                <p>{t("Fă-ți profilul vizibil pentru ca pacienții să te poată găsi și să solicite programări.", "Make your profile visible so patients can find you and request appointments.", "Rendez votre profil visible pour que les patients puissent vous trouver et demander un rendez-vous.")}</p>
              </li>
            </ol>
          </div>
        </HowItWorksCard>
      </section>

      <PublicQuestions />

      {!session ? <section className="home-section home-community" aria-labelledby="community-title">
        <div className="home-community-panel">
          <div>
            <p className="home-kicker"><GraduationCap aria-hidden="true" />{t("PENTRU VIITORII MEDICI", "FOR FUTURE DENTISTS", "POUR LES FUTURS DENTISTES")}</p>
            <h2 id="community-title">{t("Tu înveți.", "You learn.", "Vous apprenez.")}<br />{t("Cineva zâmbește.", "Someone smiles.", "Quelqu’un sourit.")}</h2>
            <p>{t("Fă loc practicii în programul tău. Prezintă-te pacienților, adaugă tratamentele și organizează-ți disponibilitatea într-un singur loc.", "Make time for clinical practice. Introduce yourself to patients, list your treatments and manage your availability in one place.", "Faites une place à la pratique clinique dans votre emploi du temps. Présentez-vous aux patients, ajoutez vos soins et gérez vos disponibilités au même endroit.")}</p>
            <StudentJoinLink />
          </div>
          <ul className="home-community-list">
            <li><span className="home-community-icon"><UserRound aria-hidden="true" /></span><div><h3>{t("Un profil care te reprezintă", "A profile that reflects your work", "Un profil qui vous ressemble")}</h3><p>{t("Universitatea, experiența și tratamentele tale, ușor de descoperit.", "Help patients find your university, experience and treatments.", "Les patients peuvent découvrir votre université, votre expérience et vos soins.")}</p></div></li>
            <li><span className="home-community-icon"><CalendarDays aria-hidden="true" /></span><div><h3>{t("Un calendar, mai multă claritate", "A clear view of your schedule", "Un calendrier pour mieux vous organiser")}</h3><p>{t("Alegi când și unde poți primi pacienți.", "Choose when and where you can see patients.", "Choisissez quand et où vous pouvez recevoir des patients.")}</p></div></li>
            <li><span className="home-community-icon"><ClipboardCheck aria-hidden="true" /></span><div><h3>{t("Fiecare cerere, la îndemână", "All your requests in one place", "Toutes vos demandes au même endroit")}</h3><p>{t("Gestionezi programările și confirmările din contul tău.", "Manage appointments and confirmations from your account.", "Gérez vos rendez-vous et vos confirmations depuis votre compte.")}</p></div></li>
          </ul>
        </div>
      </section> : null}

    </main>
  );
}
