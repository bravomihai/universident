"use client";

import { FormNotice } from "@/components/ui/form-notice";
import { languageLocale } from "@/lib/language/language";
import { useUiMessages, useUiFeedback, useLanguage } from "@/components/layout/language-provider";
import { Ban, CalendarX2, Star } from "lucide-react";
import { useRouter } from "@/components/navigation/use-app-router";
import { useState } from "react";

import {
  AppointmentReasonDialog,
  type AppointmentReasonAction,
} from "@/components/appointments/appointment-reason-dialog";
import { AutosizeTextarea } from "@/components/ui/autosize-textarea";
import { Button } from "@/components/ui/button";
import { appointmentActionAvailability, type AppointmentActionMode } from "@/lib/appointments/appointment-action-availability";
import { parseOptionalAppointmentExplanation } from "@/lib/appointments/appointment-input";
import { cn } from "@/lib/utils";

type Action = "CONFIRM" | "REJECT" | "CANCEL" | "COMPLETE" | "NO_SHOW" | "REVIEW";

export function AppointmentActions({
  appointmentSlug,
  version,
  status,
  role,
  startsAt,
  endsAt,
  reviewedByActor,
  mode = "all",
  onSuccess,
}: {
  appointmentSlug: string;
  version: number;
  status: string;
  role: "PATIENT" | "STUDENT";
  startsAt: string;
  endsAt: string;
  reviewedByActor: boolean;
  mode?: AppointmentActionMode;
  onSuccess?: () => void;
}) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const numberFormat = new Intl.NumberFormat(languageLocale[useLanguage()]);
  const router = useRouter();
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [reasonAction, setReasonAction] = useState<AppointmentReasonAction | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const isRejecting = reasonAction === "REJECT";
  const commentLength = comment.trim().length;
  const { patientCanCancel, studentPending, studentCanCancel, studentCanFinish, reviewNeeded } =
    appointmentActionAvailability({ status, role, startsAt, endsAt, reviewedByActor, mode });

  function openReasonDialog(action: AppointmentReasonAction) {
    setError(null);
    setReasonError(null);
    setReason("");
    setReasonAction(action);
  }

  function closeReasonDialog() {
    if (pending !== null) return;
    setReasonAction(null);
    setReason("");
    setReasonError(null);
  }

  async function act(action: Action, reasonInput: string | null = null) {
    let actionReason: string | null = null;
    if (action === "REJECT" || action === "CANCEL") {
      const result = parseOptionalAppointmentExplanation(reasonInput);
      if (!result.ok) {
        setReasonError(result.error);
        return;
      }
      actionReason = result.data;
    }
    if ((action === "COMPLETE" || action === "NO_SHOW" || action === "REVIEW") && rating === null) {
      setError("Alege un rating între 1 și 5 stele.");
      return;
    }
    const trimmedComment = comment.trim();
    if (
      (action === "COMPLETE" || action === "NO_SHOW" || action === "REVIEW") &&
      trimmedComment.length > 0 &&
      trimmedComment.length < 10
    ) {
      setError("Comentariul trebuie să aibă minimum 10 caractere sau să rămână gol.");
      return;
    }

    setPending(action);
    setError(null);
    setReasonError(null);
    try {
      const reviewOnly = action === "REVIEW";
      const response = await fetch(
        reviewOnly
          ? `/api/programari/${encodeURIComponent(appointmentSlug)}/recenzie`
          : `/api/programari/${encodeURIComponent(appointmentSlug)}/actiuni`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            reviewOnly
              ? { rating, comment: trimmedComment }
              : {
                  action,
                  expectedVersion: version,
                  reason: actionReason,
                  ...(action === "COMPLETE" || action === "NO_SHOW"
                    ? { rating, comment: trimmedComment }
                    : {}),
                },
          ),
        },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Programarea nu a putut fi actualizată.");
      setRating(null);
      setComment("");
      setReasonAction(null);
      setReason("");
      onSuccess?.();
      router.refresh();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : ui("Programarea nu a putut fi actualizată.");
      if (action === "REJECT" || action === "CANCEL") setReasonError(message);
      else setError(message);
    } finally {
      setPending(null);
    }
  }

  const reviewFields = studentCanFinish || reviewNeeded ? (
    <div className="space-y-3 rounded-xl border border-orange-400/60 bg-orange-500/10 px-2.5 py-3 sm:px-3">
      <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-1">
        <h2 data-slot="card-title" className="font-heading">{ui("Recenzie")}</h2>
        <fieldset className="min-w-0 shrink-0">
          <legend className="sr-only">{ui("Rating de la 1 la 5 stele")}</legend>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-label={ui(value === 1 ? "{0} stea" : "{0} stele", value)}
                aria-pressed={rating === value}
                className="grid size-7 place-items-center rounded-md text-orange-500 min-[360px]:size-8 outline-none transition hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                onClick={() => { setRating(value); setError(null); }}
              >
                <Star className={cn("size-[18px]", rating !== null && value <= rating && "fill-current")} />
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="space-y-1">
        <AutosizeTextarea
          value={comment}
          minLength={10}
          maxLength={1000}
          onChange={(event) => { setComment(event.target.value); setError(null); }}
          aria-label={ui("Comentariu opțional")}
          placeholder={ui("Comentariu opțional")}
        />
        {commentLength >= 10 ? (
          <span className="block text-xs text-muted-foreground" aria-live="polite">
            {ui("{0}/{1} caractere", commentLength, numberFormat.format(1000))}
          </span>
        ) : null}
      </div>
    </div>
  ) : null;

  if (!patientCanCancel && !studentPending && !studentCanCancel && !studentCanFinish && !reviewNeeded) return null;
  return (
    <div className="space-y-3">
      {reviewFields}
      {error ? (
        <FormNotice>{localizeFeedback(error)}</FormNotice>
      ) : reviewFields && commentLength > 0 && commentLength < 10 ? (
        <FormNotice tone="warning">
          {10 - commentLength === 1 ? ui("Mai scrie un caracter.") : ui("Mai scrie {0} caractere.", 10 - commentLength)}
        </FormNotice>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {studentPending ? <Button disabled={pending !== null} onClick={() => void act("CONFIRM")}>{ui("Confirmă")}</Button> : null}
        {studentPending ? <Button variant="destructive" disabled={pending !== null} onClick={() => openReasonDialog("REJECT")}>{ui("Respinge")}</Button> : null}
        {patientCanCancel || studentCanCancel ? <Button variant="destructive" disabled={pending !== null} onClick={() => openReasonDialog("CANCEL")}>{ui("Anulează")}</Button> : null}
        {studentCanFinish ? <Button disabled={pending !== null} onClick={() => void act("COMPLETE")}>{ui("Pacientul a venit")}</Button> : null}
        {studentCanFinish ? <Button variant="outline" disabled={pending !== null} onClick={() => void act("NO_SHOW")}>{ui("Nu s-a prezentat")}</Button> : null}
        {reviewNeeded ? <Button disabled={pending !== null} onClick={() => void act("REVIEW")}>{ui("Trimite recenzia")}</Button> : null}
      </div>
      <AppointmentReasonDialog
        open={reasonAction !== null}
        title={ui(isRejecting ? "Respinge cererea de programare" : status === "PENDING" ? "Retrage cererea de programare" : "Anulează programarea")}
        icon={isRejecting ? Ban : CalendarX2}
        confirmLabel={ui(isRejecting ? "Respinge cererea" : "Confirmă anularea")}
        value={reason}
        error={reasonError}
        pending={reasonAction !== null && pending === reasonAction}
        onValueChange={(value) => { setReason(value); if (reasonError) setReasonError(null); }}
        onCancel={closeReasonDialog}
        onConfirm={() => { if (reasonAction) void act(reasonAction, reason); }}
      />
    </div>
  );
}
