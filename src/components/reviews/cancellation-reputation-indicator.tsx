"use client";

import { Info } from "lucide-react";

import { useLanguage, useTranslations } from "@/components/layout/language-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getCancellationReputationTone } from "@/lib/appointments/cancellation-reputation-tone";
import { formatLateCancellationReputation } from "@/lib/appointments/patient-reputation-label";
import { formatStudentCancellationReputation } from "@/lib/appointments/student-reputation-label";
import { cn } from "@/lib/utils";

const toneStyles = {
  green: "text-emerald-700 dark:text-emerald-300",
  yellow: "text-yellow-800 dark:text-yellow-300",
  red: "text-red-700 dark:text-red-300",
};

export type CancellationReputation = {
  count: number;
  role: "PATIENT" | "STUDENT";
  showDetails?: boolean;
};

export function CancellationReputationIndicator({ count, role, showDetails }: CancellationReputation) {
  const language = useLanguage();
  const t = useTranslations();
  const tone = getCancellationReputationTone(count);
  const icon = <Info className={cn("size-[18px] shrink-0", toneStyles[tone])} aria-hidden="true" />;
  const heading = role === "PATIENT"
    ? t("Anulări târzii", "Late cancellations", "Annulations tardives")
    : t("Anulări", "Cancellations", "Annulations");

  if (!showDetails) {
    const range = {
      green: "0–1",
      yellow: "2–3",
      red: "4+",
    }[tone];
    const label = `${heading} (${range})`;
    return <span role="img" aria-label={label} title={label} className="inline-flex shrink-0">{icon}</span>;
  }

  const description = role === "PATIENT"
    ? formatLateCancellationReputation(count, language)
    : formatStudentCancellationReputation(count, language);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="-m-1.5 inline-flex size-[30px] shrink-0 items-center justify-center rounded-full hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring"
          aria-label={heading}
        >
          {icon}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {icon}
            {heading}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
