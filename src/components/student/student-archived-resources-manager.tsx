"use client";

import { useLanguage, useUiMessages, useUiFeedback } from "@/components/layout/language-provider";
import { treatmentName } from "@/lib/language/treatments";
import Link from "@/components/navigation/app-link";
import { useRouter } from "@/components/navigation/use-app-router";
import { useEffect, useRef, useState } from "react";

import {
  ArchivedStudentLocationCard,
  ArchivedStudentTreatmentCard,
  type ArchivedStudentLocationCardData,
  type ArchivedStudentTreatmentCardData,
} from "@/components/student/student-archived-resource-card";
import {
  ArchivedLocationRestoreDialog,
  ArchivedTreatmentRestoreDialog,
} from "@/components/student/student-archived-resource-dialogs";
import { useCardFeedback } from "@/components/student/use-card-feedback";

type StudentArchivedResourcesManagerProps = {
  archive:
    | { kind: "location"; resources: ArchivedStudentLocationCardData[] }
    | { kind: "treatment"; resources: ArchivedStudentTreatmentCardData[] };
  hasStudentProfile: boolean;
};

type RestoreCandidate =
  | { kind: "location"; resource: ArchivedStudentLocationCardData }
  | { kind: "treatment"; resource: ArchivedStudentTreatmentCardData };

type PendingRestore = {
  kind: RestoreCandidate["kind"];
  resourceId: string;
};

type RestoreApiResponse = {
  error?: string;
  message?: string;
  restoredLocation?: { id: string };
  restoredTreatment?: { id: string };
};

function feedbackKey(kind: RestoreCandidate["kind"], resourceId: string) {
  return `${kind}:${resourceId}`;
}

async function readApiResponse(response: Response): Promise<RestoreApiResponse> {
  try {
    return (await response.json()) as RestoreApiResponse;
  } catch {
    return {};
  }
}

function restoreEndpoint(candidate: RestoreCandidate) {
  const resourceId = encodeURIComponent(candidate.resource.id);
  if (candidate.kind === "location") {
    return `/api/student-locations/${resourceId}/restore`;
  }
  return `/api/student-treatments/${resourceId}/restore`;
}

function genericRestoreError(kind: RestoreCandidate["kind"]) {
  if (kind === "location") return "Locația nu a putut fi restaurată.";
  return "Tratamentul nu a putut fi restaurat.";
}

function genericRestoreSuccess(kind: RestoreCandidate["kind"]) {
  if (kind === "location") return "Locația a fost restaurată.";
  return "Tratamentul a fost restaurat.";
}

export function StudentArchivedResourcesManager({
  archive,
  hasStudentProfile,
}: StudentArchivedResourcesManagerProps) {
  const localizeFeedback = useUiFeedback();
  const language = useLanguage();
  const ui = useUiMessages();
  const router = useRouter();
  const [resources, setResources] = useState<RestoreCandidate[]>(() =>
    archive.kind === "location"
      ? archive.resources.map((resource) => ({ kind: "location", resource }))
      : archive.resources.map((resource) => ({ kind: "treatment", resource })),
  );
  const [restoreCandidate, setRestoreCandidate] =
    useState<RestoreCandidate | null>(null);
  const [pendingRestore, setPendingRestore] =
    useState<PendingRestore | null>(null);
  const [pageMessage, setPageMessage] = useState<string | null>(null);
  const isMounted = useRef(true);
  const { feedbackById, showFeedback, clearFeedback } = useCardFeedback();

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!pageMessage) return;
    const timer = setTimeout(() => {
      if (isMounted.current) setPageMessage(null);
    }, 5_000);
    return () => clearTimeout(timer);
  }, [pageMessage]);

  function openRestoreDialog(candidate: RestoreCandidate) {
    clearFeedback(feedbackKey(candidate.kind, candidate.resource.id));
    setRestoreCandidate(candidate);
  }

  async function restoreResource(candidate: RestoreCandidate) {
    if (pendingRestore) return;

    const resourceId = candidate.resource.id;
    const resourceFeedbackKey = feedbackKey(candidate.kind, resourceId);
    setRestoreCandidate(null);
    setPendingRestore({ kind: candidate.kind, resourceId });
    setPageMessage(null);
    clearFeedback(resourceFeedbackKey);

    try {
      const response = await fetch(restoreEndpoint(candidate), {
        method: "POST",
      });
      const result = await readApiResponse(response);
      if (!isMounted.current) return;

      const restoredId =
        candidate.kind === "location"
          ? result.restoredLocation?.id
          : result.restoredTreatment?.id;

      if (!response.ok || restoredId !== resourceId) {
        showFeedback(resourceFeedbackKey, {
          type: "error",
          message: result.error ?? genericRestoreError(candidate.kind),
        });
        return;
      }

      setResources((current) => current.filter(({ resource }) => resource.id !== resourceId));

      clearFeedback(resourceFeedbackKey);
      setPageMessage(result.message ?? genericRestoreSuccess(candidate.kind));
      router.refresh();
    } catch {
      if (!isMounted.current) return;
      showFeedback(resourceFeedbackKey, {
        type: "error",
        message: "A apărut o eroare de conexiune. Încearcă din nou.",
      });
    } finally {
      if (isMounted.current) setPendingRestore(null);
    }
  }

  return (
    <>
      {pageMessage ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border bg-muted/30 px-4 py-3 text-sm"
        >
          {localizeFeedback(pageMessage)}
        </p>
      ) : null}

      {!hasStudentProfile ? (
        <p className="rounded-2xl border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
          {ui("Completează mai întâi")}{" "}
          <Link
            href="/cont/profil-student"
            className="font-medium text-foreground underline underline-offset-4"
          >
            {ui("profilul profesional")}
          </Link>{" "}
          {ui("pentru a putea administra resurse.")}
        </p>
      ) : null}

      {resources.length ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {resources.map((candidate) => {
            const { kind, resource } = candidate;
            const key = feedbackKey(kind, resource.id);
            const props = {
              isPending: pendingRestore?.kind === kind && pendingRestore.resourceId === resource.id,
              isDisabled: pendingRestore !== null,
              feedback: feedbackById[key] ?? null,
              onRestore: () => openRestoreDialog(candidate),
            };
            return candidate.kind === "location" ? (
              <ArchivedStudentLocationCard key={key} location={candidate.resource} {...props} />
            ) : (
              <ArchivedStudentTreatmentCard key={key} treatment={candidate.resource} {...props} />
            );
          })}
        </div>
      ) : hasStudentProfile ? (
        <p className="rounded-xl border border-dashed bg-muted/10 px-4 py-6 text-sm text-muted-foreground">
          {archive.kind === "location" ? ui("Nu ai locații arhivate.") : ui("Nu ai tratamente arhivate.")}
        </p>
      ) : null}

      <ArchivedLocationRestoreDialog
        locationName={restoreCandidate?.kind === "location" ? restoreCandidate.resource.name : null}
        isPending={pendingRestore !== null}
        onCancel={() => setRestoreCandidate(null)}
        onConfirm={() => {
          if (restoreCandidate?.kind === "location") void restoreResource(restoreCandidate);
        }}
      />
      <ArchivedTreatmentRestoreDialog
        treatmentName={restoreCandidate?.kind === "treatment" ? treatmentName(restoreCandidate.resource.treatment, language) : null}
        isPending={pendingRestore !== null}
        onCancel={() => setRestoreCandidate(null)}
        onConfirm={() => {
          if (restoreCandidate?.kind === "treatment") void restoreResource(restoreCandidate);
        }}
      />
    </>
  );
}
