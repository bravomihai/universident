"use client";

import { languageLocale } from "@/lib/language/language";
import { useUiMessages, useUiFeedback, useLanguage } from "@/components/layout/language-provider";
import { Star } from "lucide-react";
import { useRouter } from "@/components/navigation/use-app-router";
import { useState } from "react";

import {
  AppointmentReasonDialog,
  type AppointmentReasonAction,
} from "@/components/appointments/appointment-reason-dialog";
import { Button } from "@/components/ui/button";
import { appointmentActionAvailability, type AppointmentActionMode } from "@/lib/appointments/appointment-action-availability";
import { parseStatusReason } from "@/lib/appointments/appointment-input";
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
      const result = parseStatusReason(reasonInput);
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
    <div className="space-y-3 rounded-xl border border-orange-400/60 bg-orange-500/10 p-3">
      <div>
        <p className="font-medium">
          {studentCanFinish ? ui("Închide programarea și evaluează pacientul") : role === "PATIENT" ? ui("Evaluează studentul") : ui("Evaluează pacientul")}
        </p>
        <p className="text-xs text-muted-foreground">
          {ui("Ratingul este obligatoriu. Comentariul este opțional; dacă îl adaugi, scrie minimum 10 caractere. Recenziile devin vizibile după ce răspund amândoi.")}
        </p>
      </div>
      <fieldset>
        <legend className="sr-only">{ui("Rating")}</legend>
        <div className="flex gap-1" aria-label={ui("Rating de la 1 la 5 stele")}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              aria-label={ui(value === 1 ? "{0} stea" : "{0} stele", value)}
              aria-pressed={rating === value}
              className="rounded-md p-1 text-orange-500 outline-none transition hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onClick={() => setRating(value)}
            >
              <Star className={cn("size-6", rating !== null && value <= rating && "fill-current")} />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">{ui("Comentariu opțional")}</span>
        <textarea
          value={comment}
          minLength={10}
          maxLength={1000}
          rows={3}
          onChange={(event) => setComment(event.target.value)}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          placeholder={ui("Scrie pe scurt cum a decurs experiența.")}
        />
        <span
          className={cn(
            "block text-xs",
            commentLength > 0 && commentLength < 10
              ? "text-destructive"
              : "text-muted-foreground",
          )}
          aria-live="polite"
        >
          {commentLength === 0
            ? ui("Comentariul poate rămâne gol.")
            : commentLength < 10
              ? 10 - commentLength === 1 ? ui("Mai scrie un caracter.") : ui("Mai scrie {0} caractere.", 10 - commentLength)
              : ui("{0}/{1} caractere", commentLength, numberFormat.format(1000))}
        </span>
      </label>
      {role === "PATIENT" ? (
        <p className="text-xs text-muted-foreground">
          {ui("Recenzia publicată va apărea cu numele și fotografia ta de profil. Restul profilului tău rămâne privat.")}
        </p>
      ) : null}
    </div>
  ) : null;

  if (!patientCanCancel && !studentPending && !studentCanCancel && !studentCanFinish && !reviewNeeded) return null;
  return (
    <div className="space-y-3">
      {reviewFields}
      <div className="flex flex-wrap gap-2">
        {studentPending ? <Button disabled={pending !== null} onClick={() => void act("CONFIRM")}>{ui("Confirmă")}</Button> : null}
        {studentPending ? <Button variant="destructive" disabled={pending !== null} onClick={() => openReasonDialog("REJECT")}>{ui("Respinge")}</Button> : null}
        {patientCanCancel || studentCanCancel ? <Button variant="destructive" disabled={pending !== null} onClick={() => openReasonDialog("CANCEL")}>{ui("Anulează")}</Button> : null}
        {studentCanFinish ? <Button disabled={pending !== null} onClick={() => void act("COMPLETE")}>{ui("Pacientul a venit")}</Button> : null}
        {studentCanFinish ? <Button variant="outline" disabled={pending !== null} onClick={() => void act("NO_SHOW")}>{ui("Nu s-a prezentat")}</Button> : null}
        {reviewNeeded ? <Button disabled={pending !== null} onClick={() => void act("REVIEW")}>{ui("Trimite recenzia")}</Button> : null}
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{localizeFeedback(error)}</p> : null}
      <AppointmentReasonDialog
        action={reasonAction}
        role={role}
        status={status}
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
