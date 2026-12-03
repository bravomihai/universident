"use client";

import Link from "@/components/navigation/app-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { HeaderMessages } from "@/components/chat/header-messages";
import { AccountMenu } from "@/components/account/account-menu";
import {
  headerControlGeometryClassName,
  headerNeutralControlClassName,
} from "@/components/layout/header-action-styles";
import { HeaderMobileNavigation } from "@/components/layout/header-mobile-navigation";
import { useTranslations } from "@/components/layout/language-provider";
import { UserRole } from "@/generated/prisma/enums";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export type HeaderUser = {
  name: string;
  role: UserRole;
};

type HeaderAccountProps = {
  initialUser: HeaderUser | null;
};

export function HeaderAccount({ initialUser }: HeaderAccountProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const { data: session, isPending, refetch } =
    authClient.useSession();

  useEffect(() => {
    const pathnameChanged = previousPathname.current !== pathname;
    previousPathname.current = pathname;

    if (pathnameChanged && pathname === "/autentificare") {
      void refetch();
    }
  }, [pathname, refetch]);

  const liveUser = session?.user.emailVerified
    ? {
        name: session.user.name,
        role: session.user.role,
      }
    : null;
  const user =
    pathname === "/autentificare"
      ? null
      : isPending
        ? initialUser
        : liveUser;

  if (user) {
    const roleLabels: Record<UserRole, string> = {
      [UserRole.PATIENT]: t("Pacient", "Patient", "Patient"),
      [UserRole.STUDENT]: t("Student", "Student", "Étudiant"),
      [UserRole.ADMIN]: t("Administrator", "Administrator", "Administrateur"),
    };
    const account = {
      name: user.name,
      roleLabel: roleLabels[user.role],
      showStudentNavigation: user.role === UserRole.STUDENT,
    };

    return (
      <div className="flex min-w-0 items-center gap-1 min-[340px]:max-[365px]:gap-0.5 sm:gap-2">
        {user.role !== UserRole.ADMIN ? <HeaderMessages /> : null}
        <AccountMenu {...account} />
        <HeaderMobileNavigation account={account} />
      </div>
    );
  }

  return (
    <>
      <nav
        aria-label={t("Navigare cont", "Account navigation", "Navigation du compte")}
        className="hidden items-center gap-2 lg:flex"
      >
        <Link
          href="/autentificare"
          className={cn(
            headerNeutralControlClassName,
            "inline-flex items-center px-3 text-sm font-medium",
          )}
        >
          {t("Autentificare", "Sign in", "Connexion")}
        </Link>

        <Link
          href="/inregistrare"
          className={cn(
            headerControlGeometryClassName,
            "inline-flex items-center bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          )}
        >
          {t("Creează cont", "Create account", "Créer un compte")}
        </Link>
      </nav>

      <HeaderMobileNavigation />
    </>
  );
}
