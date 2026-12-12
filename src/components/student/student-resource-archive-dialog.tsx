"use client";

import { Info } from "lucide-react";
import { useState } from "react";

import { useUiMessages } from "@/components/layout/language-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

const archiveExplanationPreference = "universident-hide-archive-explanation";

export function StudentResourceArchiveDialog({
  resource,
  onCancel,
  onConfirm,
}: {
  resource: "treatment" | "location";
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ui = useUiMessages();
  const [hiddenOnOpen] = useState(() => {
    try {
      return window.localStorage.getItem(archiveExplanationPreference) === "true";
    } catch {
      return false;
    }
  });
  const [hideExplanation, setHideExplanation] = useState(hiddenOnOpen);
  const isTreatment = resource === "treatment";
  const showExplanation = !hiddenOnOpen || !hideExplanation;

  const description = isTreatment
    ? ui("Tratamentul nu va mai apărea în lista obișnuită și nu va mai putea fi selectat în calendar. Îl poți restaura din Tratamente > Arhiva tratamentelor.")
    : ui("Locația nu va mai apărea în lista obișnuită și nu va mai putea fi selectată în calendar. O poți restaura din Locații > Arhiva locațiilor.");

  function confirm() {
    try {
      window.localStorage.setItem(archiveExplanationPreference, String(hideExplanation));
    } catch {
      // Archiving is available even when browser storage is disabled.
    }
    onConfirm();
  }

  return (
    <ConfirmationDialog
      open
      title={ui("Arhivare")}
      icon={Info}
      compactHeader
      description={showExplanation ? (
        <>
          <p>{description}</p>
          {!isTreatment ? (
            <p>{ui("Intervalele viitoare care folosesc locația trebuie eliminate înainte de arhivare.")}</p>
          ) : null}
        </>
      ) : undefined}
      footerStart={(
        <label className="flex min-w-0 cursor-pointer items-start gap-2.5 text-sm text-muted-foreground">
          <Checkbox
            checked={hideExplanation}
            onChange={(event) => setHideExplanation(event.target.checked)}
            className="mt-0.5"
          />
          {ui("Nu mai afișa explicația")}
        </label>
      )}
      confirmLabel={ui(isTreatment ? "Arhivează tratamentul" : "Arhivează locația")}
      onCancel={onCancel}
      onConfirm={confirm}
    />
  );
}
