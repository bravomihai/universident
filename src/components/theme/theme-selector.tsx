"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { headerIconControlClassName } from "@/components/layout/header-action-styles";
import { useTranslations } from "@/components/layout/language-provider";
import { useHeaderMenuFocus } from "@/components/layout/use-header-menu-focus";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function ThemeMenuOptions() {
    const t = useTranslations();
    const { theme, setTheme } = useTheme();

    return (
        <DropdownMenuRadioGroup
            aria-label={t("Temă", "Theme", "Thème")}
            value={theme ?? "system"}
            onValueChange={setTheme}
        >
            <DropdownMenuRadioItem value="system">
                <Monitor />
                {t("Sistem", "System", "Système")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light">
                <Sun />
                {t("Luminos", "Light", "Clair")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
                <Moon />
                {t("Întunecat", "Dark", "Sombre")}
            </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
    );
}

export function ThemeSelector() {
    const t = useTranslations();
    const { triggerRef, ...focusHandlers } = useHeaderMenuFocus();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    ref={triggerRef}
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={cn(headerIconControlClassName, "relative hidden shrink-0 min-[420px]:inline-flex")}
                    aria-label={t("Schimbă tema", "Change theme", "Changer le thème")}
                >
                    <Sun className="size-5 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
                    <Moon className="absolute size-5 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />

                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="hidden min-[420px]:block" {...focusHandlers}>
                <ThemeMenuOptions />
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
