"use client";

import { useLanguage } from "@/components/layout/language-provider";
import Link from "@/components/navigation/app-link";
import { useNavigationEntry } from "@/components/navigation/navigation-provider";
import type { Language } from "@/lib/language/language";
import { contextualBackLink } from "@/lib/navigation/return-navigation";
import { NavigationLink } from "@/components/ui/navigation-link";

type BackLinkProps = {
  className?: string;
  language?: Language;
  variant?: "button" | "text";
};

export function BackLink({ className, language, variant = "button" }: BackLinkProps) {
  const selectedLanguage = useLanguage();
  const back = contextualBackLink(useNavigationEntry(), language ?? selectedLanguage);
  if (variant === "text") {
    return <Link href={back.href} navigation="back" className={className}><span aria-hidden="true">&lt; </span>{back.label}</Link>;
  }
  return (
    <NavigationLink href={back.href} navigation="back" direction="back" className={className}>
      {back.label}
    </NavigationLink>
  );
}
