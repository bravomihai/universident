import type { Metadata } from "next";
import type { ComponentProps } from "react";
import { DentalToothIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import { CodeXml, Compass, HeartHandshake, Lightbulb, Users } from "lucide-react";

import { BackLink } from "@/components/ui/back-link";
import { Card, CardContent } from "@/components/ui/card";
import { translator } from "@/lib/language/language";
import { getLanguage, getTranslations } from "@/lib/language/server";
import styles from "./team.module.css";

const teamTitle = ["Echipa", "Team", "L’équipe"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t(...teamTitle),
    description: t(
      "Cunoaște-i pe Irina Nemeș și Nemeș Mihail și descoperă povestea din spatele UniversiDent.",
      "Meet Irina Nemeș and Nemeș Mihail and discover the story behind UniversiDent.",
      "Faites connaissance avec Irina Nemeș et Nemeș Mihail et découvrez l’histoire d’UniversiDent.",
    ),
    robots: { index: false, follow: true },
  };
}

function ToothIcon(props: Omit<ComponentProps<typeof HugeiconsIcon>, "icon">) {
  return <HugeiconsIcon icon={DentalToothIcon} {...props} />;
}

const teamMembers = [
  {
    name: "Irina Nemeș",
    studies: { ro: "Studentă la UMF Cluj", en: "Student at UMF Cluj", fr: "Étudiante à l’UMF de Cluj" },
    image: "/team/irina-nemes.jpg",
    icon: ToothIcon,
  },
  {
    name: "Nemeș Mihail",
    studies: { ro: "Student la UTCN", en: "Student at UTCN", fr: "Étudiant à l’UTCN" },
    image: "/team/mihail-nemes.jpg",
    icon: CodeXml,
  },
];

function getStorySections(t: ReturnType<typeof translator>) {
  return [
    {
      id: "inceput",
      title: t("Cum a început UniversiDent", "How UniversiDent began", "Les débuts d’UniversiDent"),
      icon: Users,
      paragraphs: [
        t(
          "UniversiDent a pornit dintr-o combinație simplă: experiența directă din medicina dentară și perspectiva tehnică asupra modului în care tehnologia poate face lucrurile mai ușoare.",
          "UniversiDent grew out of two things: hands-on experience in dentistry and an understanding of how technology can make things easier.",
          "UniversiDent est né de la rencontre entre une expérience directe de la médecine dentaire et une réflexion sur la façon dont la technologie peut simplifier les choses.",
        ),
      ],
    },
    {
      id: "ideea",
      title: t("De unde a pornit ideea", "Where the idea came from", "D’où vient l’idée"),
      icon: Lightbulb,
      paragraphs: [
        t(
          "În facultate, am observat cât de fragmentat poate fi procesul prin care studenții își găsesc pacienți pentru practica clinică. Am început să ne întrebăm dacă nu există o modalitate mai simplă de a face această conexiune.",
          "At university, we saw how fragmented the process of finding patients for clinical placements can be. We started wondering whether there was a simpler way to bring students and patients together.",
          "À la faculté, nous avons constaté que les démarches pour trouver des patients pour les stages cliniques étaient souvent dispersées. Nous nous sommes demandé s’il existait un moyen plus simple de mettre en relation les étudiants et les patients.",
        ),
        t(
          "Așa a apărut ideea UniversiDent: o platformă care să aducă într-un singur loc studenții la Medicină Dentară și pacienții care caută opțiuni de tratament accesibile.",
          "That’s how the idea for UniversiDent came about: a platform that brings together dental students and patients looking for affordable treatment options.",
          "C’est ainsi qu’est née l’idée d’UniversiDent, une plateforme qui réunit les étudiants en médecine dentaire et les patients à la recherche de soins abordables.",
        ),
      ],
    },
    {
      id: "perspective",
      title: t("Două perspective. O singură direcție.", "Two perspectives. One shared goal.", "Deux perspectives. Un objectif commun."),
      icon: Compass,
      paragraphs: [
        t(
          "Medicina dentară ne-a arătat problema din interior. Tehnologia ne-a oferit instrumentele prin care puteam construi o soluție.",
          "Dentistry gave us a firsthand view of the problem. Technology gave us the tools to build a solution.",
          "La médecine dentaire nous a permis de comprendre le problème de l’intérieur. La technologie nous a donné les outils pour y apporter une solution.",
        ),
        t(
          "Am pornit de la primele idei și schițe și am ajuns, pas cu pas, la platforma pe care o dezvoltăm astăzi. UniversiDent este construit la intersecția dintre educație medicală, tehnologie și nevoile reale ale oamenilor.",
          "Our first ideas and sketches led, step by step, to the platform we’re building today. UniversiDent brings together medical education, technology, and the practical needs of patients and students.",
          "Des premières idées et esquisses, nous sommes arrivés, étape par étape, à la plateforme que nous développons aujourd’hui. UniversiDent associe la formation médicale et la technologie aux besoins concrets des patients et des étudiants.",
        ),
      ],
    },
    {
      id: "misiune",
      title: t("Ce ne propunem", "What we aim to do", "Notre objectif"),
      icon: HeartHandshake,
      paragraphs: [
        t(
          "Nu încercăm să schimbăm modul în care se învață medicina dentară. Încercăm să facem un anumit proces din jurul ei mai simplu, mai organizat și mai ușor de accesat.",
          "Our goal is to make it simpler for dental students and patients to find one another, with a more organized and accessible process.",
          "Notre objectif est de faciliter la mise en relation entre les étudiants en médecine dentaire et les patients en simplifiant les démarches et en les rendant plus claires et plus accessibles.",
        ),
        t("De aici începe UniversiDent.", "That’s where UniversiDent begins.", "C’est là que commence UniversiDent."),
      ],
      tagline: t("Unde învățarea devine grijă.", "Where learning becomes care.", "Là où l’apprentissage devient soin."),
    },
  ];
}

export default async function TeamPage() {
  const language = await getLanguage();
  const t = translator(language);
  const storySections = getStorySections(t);

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <article className="w-full max-w-6xl" aria-labelledby="team-title">
        <header className="mb-8 flex items-center justify-between gap-3 sm:mb-10">
          <h1 id="team-title" className="shrink-0">{t(...teamTitle)}</h1>
          <BackLink language={language} className="h-auto! min-w-0 shrink whitespace-normal break-words py-2 text-left max-sm:px-3! max-sm:text-sm!" />
        </header>

        <div className={styles.teamGrid}>
          {teamMembers.map((member) => {
            const Icon = member.icon;
            return (
              <Card key={member.name} className="min-w-0 gap-0 pt-0 pb-4 sm:pb-6">
                <figure>
                  <div className={styles.portraitFrame}>
                    <Image
                      src={member.image}
                      alt={t(`Portret ${member.name}`, `Portrait of ${member.name}`, `Portrait de ${member.name}`)}
                      width={1066}
                      height={1600}
                      sizes="(max-width: 639px) calc((100vw - 44px) / 2), (max-width: 1199px) calc((100vw - 72px) / 2), 564px"
                      className={styles.portrait}
                    />
                  </div>
                  <figcaption className="flex flex-col items-start gap-2 px-3 pt-4 sm:flex-row sm:gap-3 sm:px-6 sm:pt-6">
                    <Icon className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.7} aria-hidden="true" />
                    <div className="min-w-0 space-y-2">
                      <h2 className="text-base font-semibold sm:text-lg">{member.name}</h2>
                      <p className="text-muted-foreground leading-relaxed">{member.studies[language]}</p>
                    </div>
                  </figcaption>
                </figure>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardContent>
            <div className="divide-y">
              {storySections.map((section) => {
                const Icon = section.icon;
                return (
                  <section key={section.id} aria-labelledby={`team-${section.id}`} className="space-y-2 py-5 first:pt-0 last:pb-0">
                    <h2 id={`team-${section.id}`} className="flex items-start gap-3 text-lg font-semibold">
                      <Icon className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.7} aria-hidden="true" />
                      <span className="min-w-0">{section.title}</span>
                    </h2>
                    <div className="max-w-3xl space-y-3 pl-8 text-muted-foreground leading-relaxed">
                      {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                      {section.tagline && <p className="font-semibold text-primary">{section.tagline}</p>}
                    </div>
                  </section>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </article>
    </main>
  );
}
