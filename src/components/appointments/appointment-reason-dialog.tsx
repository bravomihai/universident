"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import type { LucideIcon } from "lucide-react";

import { AutosizeTextarea } from "@/components/ui/autosize-textarea";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

export type AppointmentReasonAction = "REJECT" | "CANCEL";

export function AppointmentReasonDialog({
  open,
  title,
  icon,
  confirmLabel,
  showExplanation = true,
  value,
  error,
  pending,
  onValueChange,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  icon: LucideIcon;
  confirmLabel: string;
  showExplanation?: boolean;
  value: string;
  error: string | null;
  pending: boolean;
  onValueChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const explanationLabel = ui("Explicație (opțional)");

  return (
    <ConfirmationDialog
      open={open}
      title={title}
      icon={icon}
      confirmLabel={confirmLabel}
      pending={pending}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {showExplanation || error ? (
        <>
          {showExplanation ? (
            <AutosizeTextarea
              value={value}
              maxLength={500}
              disabled={pending}
              aria-label={explanationLabel}
              placeholder={explanationLabel}
              onChange={(event) => onValueChange(event.target.value)}
            />
          ) : null}
          {error ? <FormNotice>{localizeFeedback(error)}</FormNotice> : null}
        </>
      ) : null}
    </ConfirmationDialog>
  );
}
