"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { Globe } from "lucide-react";
import { useState, useTransition } from "react";

import { headerNeutralControlClassName } from "@/components/layout/header-action-styles";
import { useLanguage, useTranslations } from "@/components/layout/language-provider";
import { useHeaderMenuFocus } from "@/components/layout/use-header-menu-focus";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { changeLanguage } from "@/lib/language/actions";
import { languages } from "@/lib/language/language";
import { cn } from "@/lib/utils";

export function LanguageSelector() {
  const language = useLanguage();
  const t = useTranslations();
  const { triggerRef, ...focusHandlers } = useHeaderMenuFocus();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const label = t("Limba site-ului", "Site language", "Langue du site");

  function selectLanguage(next: string) {
    if (pending || next === language) return;
    setFailed(false);
    startTransition(async () => {
      try {
        await changeLanguage(next);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="relative shrink-0">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            className={cn(headerNeutralControlClassName, "min-w-11 gap-1.5 px-2.5")}
            aria-label={`${label} · ${languages[language]}`}
            aria-busy={pending}
          >
            <Globe className="size-4" aria-hidden="true" />
            <span className="inline-flex h-4 translate-y-px items-center leading-none">{language.toUpperCase()}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" {...focusHandlers}>
          <p className="max-w-48 px-2 py-1.5 text-xs leading-relaxed text-muted-foreground">
            {t("Un cookie va reține limba aleasă timp de un an.", "A cookie will remember your chosen language for one year.", "Un cookie mémorisera la langue choisie pendant un an.")}
          </p>
          <DropdownMenuRadioGroup aria-label={label} value={language} onValueChange={selectLanguage}>
            {Object.entries(languages).map(([code, name]) => (
              <DropdownMenuRadioItem key={code} value={code} disabled={pending} lang={code}>
                {name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {failed ? (
        <div className="absolute right-0 top-full z-50 w-48 rounded-xl bg-popover shadow-lg">
          <FormNotice>
            {t("Limba nu a putut fi schimbată.", "The language could not be changed.", "Impossible de changer la langue.")}
          </FormNotice>
        </div>
      ) : null}
    </div>
  );
}
