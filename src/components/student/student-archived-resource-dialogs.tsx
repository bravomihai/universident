"use client";

import { treatmentSnapshotName } from "@/lib/language/treatments";
import { useUiMessages, useLanguage } from "@/components/layout/language-provider";
import { RotateCcw } from "lucide-react";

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

type ArchivedLocationRestoreDialogProps = {
  locationName: string | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ArchivedLocationRestoreDialog({
  locationName,
  isPending,
  onCancel,
  onConfirm,
}: ArchivedLocationRestoreDialogProps) {
  const ui = useUiMessages();
  return (
    <AlertDialog
      open={locationName !== null}
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <RotateCcw aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>
            {ui("Restaurezi locația „{0}”?", locationName ?? "")}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>{ui("Locația va reveni în lista obișnuită.")}</p>
              <p>{ui("O vei putea selecta pentru intervalele noi create în calendar.")}</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {ui("Anulează")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={onConfirm}
          >
            {ui("Restaurează locația")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type ArchivedTreatmentRestoreDialogProps = {
  treatmentName: string | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ArchivedTreatmentRestoreDialog({
  treatmentName,
  isPending,
  onCancel,
  onConfirm,
}: ArchivedTreatmentRestoreDialogProps) {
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
            <RotateCcw aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>
            {ui("Restaurezi tratamentul „{0}”?", treatmentSnapshotName(treatmentName ?? "", language))}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>{ui("Tratamentul va reveni în lista obișnuită.")}</p>
              <p>{ui("Îl vei putea selecta pentru intervalele noi create în calendar.")}</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {ui("Anulează")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={onConfirm}
          >
            {ui("Restaurează tratamentul")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
