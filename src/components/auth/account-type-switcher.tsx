"use client";

import { useTranslations } from "@/components/layout/language-provider";
import { cn } from "@/lib/utils";

type AccountType = "patient" | "student";

type AccountTypeSwitcherProps = {
  value: AccountType;
  onChange: (value: AccountType) => void;
};

export function AccountTypeSwitcher({
  value,
  onChange,
}: AccountTypeSwitcherProps) {
  const t = useTranslations();
  return (
    <div
      role="group"
      aria-label={t("Alege tipul contului", "Choose an account type", "Choisissez un type de compte")}
      className="grid grid-cols-2 rounded-xl bg-muted p-1"
    >
      <button
        type="button"
        aria-pressed={value === "patient"}
        className={cn(
          "rounded-lg px-4 py-2 text-center text-sm font-medium transition",
          value === "patient"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onChange("patient")}
      >
        {t("Pacient", "Patient", "Patient")}
      </button>

      <button
        type="button"
        aria-pressed={value === "student"}
        className={cn(
          "rounded-lg px-4 py-2 text-center text-sm font-medium transition",
          value === "student"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
        onClick={() => onChange("student")}
      >
        {t("Student", "Student", "Étudiant")}
      </button>
    </div>
  );
}