"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import Link from "@/components/navigation/app-link";

import { useTranslations, useUiMessages } from "@/components/layout/language-provider";
import { headerControlFocusClassName, headerControlGeometryClassName } from "@/components/layout/header-action-styles";
import { brandAssets } from "@/lib/branding/brand-assets";
import { cn } from "@/lib/utils";

const pageTitles = [
  ["/echipa", "Echipa"],
  ["/studenti", "Studenți"],
  ["/cont", "Cont"],
  ["/cont/securitate", "Securitate"],
] as const;

const accountSectionTitles = [
  ["/cont/mesaje", "Mesaje"],
  ["/cont/calendar", "Calendar"],
  ["/cont/tratamente", "Tratamente"],
  ["/cont/locatii", "Locații"],
  ["/cont/resurse-arhivate", "Arhiva"],
  ["/cont/programari/arhivate", "Arhiva"],
  ["/cont/programari", "Programări"],
] as const;

export function SiteBrand() {
  const t = useTranslations();
  const ui = useUiMessages();
  const pathname = usePathname();
  const isBookingCalendar = /^\/studenti\/[^/]+\/programare\/[^/]+\/[^/]+\/?$/.test(pathname ?? "");
  const sectionTitle = pageTitles.find(([route]) => pathname === route)?.[1]
    ?? accountSectionTitles.find(([route]) => pathname === route || pathname?.startsWith(`${route}/`))?.[1]
    ?? (isBookingCalendar ? "Calendar" : undefined);
  const title = sectionTitle ? ui(sectionTitle) : null;
  const linkName = title ?? "Universident";
  const homeLabel = t(`${linkName} — pagina principală`, `${linkName} — home page`, `${linkName} — accueil`);
  // The left edge of the wide header asset contains the mark before the wordmark.
  const imageFit = sectionTitle ? "object-cover object-left" : "object-contain";

  return (
    <div className="@container min-w-0 flex-1">
      <div className="site-brand flex items-center">
        <Link
          href="/"
          aria-label={homeLabel}
          className={cn(
            headerControlGeometryClassName,
            headerControlFocusClassName,
            "-ml-2 inline-flex min-w-0 items-center pl-2 pr-(--brand-link-end-padding)",
          )}
        >
          <span className={cn("relative block shrink-0", sectionTitle
            ? "site-brand-mark aspect-[23/20] overflow-hidden"
            : "aspect-[5/1] w-(--brand-image-width)")}>
            <Image
              src={brandAssets.light.header}
              alt=""
              aria-hidden="true"
              fill
              sizes="(min-width: 640px) 208px, 176px"
              loading="eager"
              className={cn(imageFit, "dark:hidden")}
            />
            <Image
              src={brandAssets.dark.header}
              alt=""
              aria-hidden="true"
              fill
              sizes="(min-width: 640px) 208px, 176px"
              loading="eager"
              className={cn(imageFit, "hidden dark:block")}
            />
          </span>
          {title ? (
            <span className="site-brand-title min-w-0 font-semibold [overflow-wrap:anywhere]">
              {title}
            </span>
          ) : null}
        </Link>
      </div>
    </div>
  );
}
