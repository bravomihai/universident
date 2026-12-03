import Link from "@/components/navigation/app-link";
import { headers } from "next/headers";
import { CircleHelp, Users } from "lucide-react";

import {
  HeaderAccount,
  type HeaderUser,
} from "@/components/layout/header-account";
import { auth } from "@/lib/auth";

import { ThemeSelector } from "@/components/theme/theme-selector";
import { headerNeutralControlClassName } from "@/components/layout/header-action-styles";
import { HomeSectionLink } from "@/components/layout/home-section-link";
import { SiteBrand } from "@/components/layout/site-brand";
import { LanguageSelector } from "@/components/layout/language-selector";
import { getTranslations } from "@/lib/language/server";
import { cn } from "@/lib/utils";

export async function SiteHeader() {
  const t = await getTranslations();
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  const initialUser: HeaderUser | null = session?.user.emailVerified
    ? {
        name: session.user.name,
        role: session.user.role,
      }
    : null;

  return (
    <header className="site-header border-b border-border/60">
      <div className="mx-auto flex min-h-18 w-full max-w-6xl items-center gap-2 px-4 min-[340px]:max-[365px]:gap-1 min-[340px]:max-[365px]:px-3 sm:min-h-20 sm:gap-4 sm:px-6">
        <SiteBrand />

        <div className="ml-auto flex min-w-0 items-center justify-end gap-1 max-sm:shrink-0 sm:gap-2">
          <Link
            href="/echipa"
            className={cn(
              headerNeutralControlClassName,
              "hidden shrink-0 items-center gap-2 px-3 text-sm font-medium min-[1150px]:inline-flex",
            )}
          >
            <Users className="size-4" aria-hidden="true" />
            <span>{t("Echipa", "Team", "L’équipe")}</span>
          </Link>
          <HomeSectionLink
            sectionId="cum-functioneaza"
            className={cn(
              headerNeutralControlClassName,
              "hidden shrink-0 items-center gap-2 px-3 text-sm font-medium md:inline-flex",
            )}
          >
            <CircleHelp className="size-4" aria-hidden="true" />
            <span>{t("Cum funcționează", "How it works", "Comment ça marche")}</span>
          </HomeSectionLink>

          <HeaderAccount initialUser={initialUser} />

          <ThemeSelector />
          <LanguageSelector />
        </div>
      </div>
    </header>
  );
}
