import { Archive, Check, CheckCheck, CircleHelp, Clock3, Star, TimerOff, X } from "lucide-react";

import { appointmentStatusLabels } from "@/components/appointments/appointment-status";
import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";
import { cn } from "@/lib/utils";

const closed = { icon: X, color: "text-red-700 dark:text-red-300", surface: "border-red-500/40 bg-red-500/10" };
const confirmed = { color: "text-emerald-700 dark:text-emerald-300", surface: "border-emerald-500/40 bg-emerald-500/10" };
const neutral = { color: "text-muted-foreground", surface: "border-border bg-muted/40" };
const appearances = {
  PENDING: { icon: Clock3, color: "text-sky-700 dark:text-sky-300", surface: "border-sky-500/40 bg-sky-500/10" },
  CONFIRMED: { icon: Check, ...confirmed },
  REJECTED: closed,
  SUPERSEDED: closed,
  EXPIRED: { icon: TimerOff, ...neutral },
  CANCELLED_BY_PATIENT: closed,
  CANCELLED_BY_STUDENT: closed,
  COMPLETED: { icon: CheckCheck, ...confirmed },
  NO_SHOW: closed,
  CLOSED_ACCOUNT_DELETED: { icon: Archive, ...neutral },
} satisfies Record<keyof typeof appointmentStatusLabels, typeof closed>;

const reviewAppearance = { icon: Star, color: "text-orange-700 dark:text-orange-300", surface: "border-orange-500/40 bg-orange-500/10" };

export function AppointmentStatusBadge({
  status,
  needsAttention = false,
  compact = false,
  language = "ro",
}: {
  status: string;
  needsAttention?: boolean;
  compact?: boolean;
  language?: Language;
}) {
  const ui = uiMessages(language);
  const key = status as keyof typeof appointmentStatusLabels;
  const known = Object.hasOwn(appointmentStatusLabels, key);
  const label = needsAttention ? ui("Recenzie necesară") : known ? ui(appointmentStatusLabels[key]) : status;
  const { icon: Icon, color, surface } = needsAttention
    ? reviewAppearance
    : known ? appearances[key] : { icon: CircleHelp, ...neutral };

  if (compact) {
    return (
      <span className="inline-flex shrink-0" title={label}>
        <Icon className={cn("size-[18px]", color)} aria-hidden="true" />
        <span className="sr-only">{label}</span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-xs font-medium leading-4", color, surface)}>
      {label}
    </span>
  );
}
