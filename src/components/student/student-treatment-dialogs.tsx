"use client";

import { treatmentSnapshotName } from "@/lib/language/treatments";
import { useUiMessages, useLanguage } from "@/components/layout/language-provider";
import { Archive } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type StudentTreatmentArchiveDialogProps = {
  treatmentName: string | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function StudentTreatmentArchiveDialog({
  treatmentName,
  isPending,
  onCancel,
  onConfirm,
}: StudentTreatmentArchiveDialogProps) {
  const ui = useUiMessages();
  const language = useLanguage();
  return (
    <AlertDialog
      open={treatmentName !== null}
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Archive aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>
            {ui("Arhivezi tratamentul „{0}”?", treatmentSnapshotName(treatmentName ?? "", language))}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {ui("Tratamentul nu va mai apărea în lista obișnuită și nu va mai putea fi selectat în calendar. Îl vei găsi în Cont > Resurse arhivate și îl vei putea restaura ulterior.")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {ui("Anulează")}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={onConfirm}
          >
            {ui("Arhivează tratamentul")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
