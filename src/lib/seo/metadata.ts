import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";
import type { Metadata } from "next";
import { canonicalUrl, isPublicDeployment, PUBLIC_SITE_ORIGIN } from "./config";

export const privateRobots = { index: false, follow: false } as const;

const shareImage = {
  url: canonicalUrl("/branding/universident-share.jpg"),
  width: 2172,
  height: 724,
  type: "image/jpeg",
  alt: "Universident",
};

export function socialMetadata(language: Language, title: string, description: string, url?: string) {
  const preview = { title, description, images: [shareImage] };
  return {
    openGraph: {
      ...preview,
      type: "website",
      siteName: "Universident",
      locale: { ro: "ro_RO", en: "en_GB", fr: "fr_FR" }[language],
      url,
    },
    twitter: { ...preview, card: "summary_large_image" },
  } satisfies Metadata;
}

export function publicPageMetadata({ language, title, description, path, indexable = true }: {
  language: Language;
  title: string;
  description: string;
  path?: string;
  indexable?: boolean;
}): Metadata {
  const canonical = path ? canonicalUrl(path) : undefined;
  return {
    metadataBase: new URL(PUBLIC_SITE_ORIGIN),
    title,
    description,
    ...socialMetadata(language, `Universident — ${title}`, description, canonical),
    ...(canonical ? { alternates: { canonical } } : {}),
    robots: { index: isPublicDeployment() && indexable, follow: true },
  };
}

export function homeMetadata(language: Language = "ro") {
  const ui = uiMessages(language);
  return publicPageMetadata({
    language,
    title: ui("Tratamente dentare cu studenți, sub supervizare"),
    description: ui("Găsește studenți la medicină dentară în orașul tău. Consultă profilurile, tratamentele sub supervizare și orele disponibile pe Universident."),
    path: "/",
  });
}

export function studentProfileMetadata(profile: {
  publicSlug: string | null;
  university: string;
  studyYear: number;
  user: { name: string };
} | null, language: Language = "ro", previewName?: string): Metadata {
  const ui = uiMessages(language);
  const name = profile?.publicSlug ? profile.user.name : previewName;
  const title = name ? ui("{0} — student la medicină dentară", name) : ui("Profil indisponibil");
  if (!profile?.publicSlug) return { title, robots: privateRobots };
  return publicPageMetadata({
    language,
    title,
    description: ui("{0}, student în anul {1} la {2}. Consultă profilul și tratamentele disponibile sub supervizare pe Universident.", profile.user.name, profile.studyYear, profile.university),
    path: `/studenti/${encodeURIComponent(profile.publicSlug)}`,
  });
}
