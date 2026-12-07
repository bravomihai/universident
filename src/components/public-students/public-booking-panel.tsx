"use client";

import type { Language } from "@/lib/language/language";
import { calendarLocale, calendarNavigationLabel, type VisibleCalendarRange } from "@/components/student-calendar/calendar-locale";
import { treatmentName } from "@/lib/language/treatments";
import { useTranslations, useUiMessages, useLanguage, useUiFeedback } from "@/components/layout/language-provider";
import type { DatesSetInfo, EventClickInfo, EventDisplayInfo, EventInput } from "@fullcalendar/react";
import interactionPlugin from "@fullcalendar/react/interaction";
import FullCalendar, { type CalendarRef } from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { CalendarCheck2, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";
import Link from "@/components/navigation/app-link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { formatAppointmentInterval } from "@/components/appointments/appointment-status";
import { PublicBookingSlotDetails } from "@/components/public-students/public-booking-slot-details";
import { marketplaceCalendarTheme } from "@/components/student-calendar/calendar-theme";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { publicStudentAvailabilityHref } from "@/lib/public-students/public-student-booking-links";

type PublicSlot = {
  id: string;
  availabilitySlotId: string;
  offeringId: string;
  startsAt: string;
  endsAt: string;
  optimized: boolean;
  startOptions: string[];
  treatment: { name: string; slug: string; durationMinutes: number };
  location: { name: string; address: string; routeKey: string; city: { name: string } };
};
type CalendarView = "timeGridDay" | "timeGridWeek";
type PatientState = "loading" | "anonymous" | "student" | "missing-birth-date" | "ready" | "error";

const datePartsFormatter = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit" });
const timePartsFormatter = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Bucharest", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function localKey(date: Date) {
  const parts = datePartsFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function dayDistance(date: Date) {
  const [todayYear, todayMonth, todayDay] = localKey(new Date()).split("-").map(Number);
  const [year, month, day] = localKey(date).split("-").map(Number);
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(todayYear, todayMonth - 1, todayDay)) / 86_400_000);
}

function scrollTimeForInstant(value: string) {
  const parts = timePartsFormatter.formatToParts(new Date(value));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("hour")}:${get("minute")}:00`;
}


function bookingEvent(slot: PublicSlot, selected: boolean, language: Language): EventInput {
  return { id: slot.id, title: treatmentName(slot.treatment, language), start: slot.startsAt, end: slot.endsAt, className: selected ? "calendar-event-available calendar-event-selected" : "calendar-event-available", extendedProps: { slot, selected } };
}

function BookingEventContent({ event, timeText }: EventDisplayInfo) {
  const ui = useUiMessages();
  const language = useLanguage();
  const slot = event.extendedProps.slot as PublicSlot;
  const selected = event.extendedProps.selected === true;
  return <div className="min-w-0 p-1 leading-tight" data-booking-slot-id={slot.id}><p className="truncate text-[11px] font-semibold sm:text-xs">{treatmentName(slot.treatment, language)}</p><p className="truncate text-[10px] opacity-85">{slot.location.name}</p><p className="truncate text-[10px] opacity-75">{timeText}</p>{selected ? <p className="mt-0.5 text-[10px] font-bold uppercase">{ui("Selectat")}</p> : null}</div>;
}

export function PublicBookingPanel({ studentSlug, university, treatmentSlug, citySlug, locationRouteKey }: { studentSlug: string; university: string; treatmentSlug: string; citySlug: string; locationRouteKey?: string }) {
  const localizeFeedback = useUiFeedback();
  const ui = useUiMessages();
  const t = useTranslations();
  const language = useLanguage();
  const calendarRef = useRef<CalendarRef>(null);
  const idempotencyKeyRef = useRef("");
  const [slots, setSlots] = useState<PublicSlot[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedStart, setSelectedStart] = useState("");
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [patientNote, setPatientNote] = useState("");
  const [patientState, setPatientState] = useState<PatientState>("loading");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [view, setView] = useState<CalendarView>("timeGridWeek");
  const [visibleRange, setVisibleRange] = useState<VisibleCalendarRange | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);

  const loadAvailability = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const response = await fetch(publicStudentAvailabilityHref(studentSlug, treatmentSlug, citySlug, locationRouteKey), { signal });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Disponibilitatea nu a putut fi încărcată.");
      setSlots(Array.isArray(payload.slots) ? payload.slots : []); setSelectedId(""); setSelectedStart(""); setBookingDialogOpen(false); idempotencyKeyRef.current = "";
    } catch (caught) {
      if (!(caught instanceof DOMException && caught.name === "AbortError")) setError(caught instanceof Error ? caught.message : "Disponibilitatea nu a putut fi încărcată.");
    } finally { setLoading(false); }
  }, [citySlug, studentSlug, treatmentSlug, locationRouteKey]);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/profil-pacient", { signal: controller.signal }).then(async (response) => {
      if (response.status === 401) return setPatientState("anonymous");
      if (response.status === 403) return setPatientState("student");
      const payload = await response.json();
      setPatientState(response.ok ? (payload.profile?.dateOfBirth ? "ready" : "missing-birth-date") : "error");
    }).catch(() => setPatientState("error"));
    const availabilityTimer = window.setTimeout(() => void loadAvailability(controller.signal), 0);
    const media = window.matchMedia("(max-width: 767px)");
    const synchronize = () => { const next: CalendarView = media.matches ? "timeGridDay" : "timeGridWeek"; calendarRef.current?.getApi().changeView(next); setView(next); };
    const timer = window.setTimeout(synchronize, 0); media.addEventListener("change", synchronize);
    return () => { controller.abort(); window.clearTimeout(availabilityTimer); window.clearTimeout(timer); media.removeEventListener("change", synchronize); };
  }, [loadAvailability]);

  const firstAvailableStart = slots[0]?.startOptions[0] ?? slots[0]?.startsAt ?? null;

  useEffect(() => {
    if (!firstAvailableStart || patientState === "missing-birth-date") return;
    const timer = window.setTimeout(() => {
      const calendar = calendarRef.current?.getApi();
      if (!calendar) return;
      calendar.gotoDate(firstAvailableStart);
      calendar.scrollToTime(scrollTimeForInstant(firstAvailableStart));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [firstAvailableStart, patientState]);

  const events = useMemo(() => slots.map((slot) => bookingEvent(slot, slot.id === selectedId, language)), [slots, selectedId, language]);
  const selected = slots.find((slot) => slot.id === selectedId) ?? null;

  function changeBookingDialog(open: boolean) {
    setBookingDialogOpen(open);
    if (!open) {
      setSelectedId("");
      setSelectedStart("");
      setError(null);
      idempotencyKeyRef.current = "";
    }
  }

  async function saveBirthDate() { setSavingProfile(true); setError(null); try { const response = await fetch("/api/profil-pacient", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dateOfBirth }) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error ?? "Data nașterii nu a putut fi salvată."); setPatientState("ready"); setDateOfBirth(""); } catch (caught) { setError(caught instanceof Error ? caught.message : "Data nașterii nu a putut fi salvată."); } finally { setSavingProfile(false); } }
  async function book() {
    if (!selected || !selectedStart || patientState !== "ready") return;
    setSubmitting(true); setError(null);
    try {
      if (!idempotencyKeyRef.current) idempotencyKeyRef.current = crypto.randomUUID();
      const response = await fetch(`/api/studenti/${encodeURIComponent(studentSlug)}/programari`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slotId: selected.availabilitySlotId, offeringId: selected.offeringId, startsAt: selectedStart, patientNote, idempotencyKey: idempotencyKeyRef.current }) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.error ?? "Cererea nu a putut fi trimisă.");
      setCreatedSlug(payload.appointment.routeSlug); changeBookingDialog(false); await loadAvailability();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Cererea nu a putut fi trimisă."); } finally { setSubmitting(false); }
  }
  function datesChanged(arg: DatesSetInfo) { setVisibleRange({ start: arg.view.currentStart, end: arg.view.currentEnd, type: arg.view.type }); setCanGoBack(dayDistance(arg.view.currentStart) > 0); if (arg.view.type === "timeGridDay" || arg.view.type === "timeGridWeek") setView(arg.view.type); }

  return <section aria-labelledby="booking-title" className="space-y-4">
    <h2 id="booking-title" className="card-adjacent text-2xl font-semibold">{t("Alege o programare", "Book an appointment", "Prendre rendez-vous")}</h2>
    {patientState === "missing-birth-date" ? <Card className="border-primary/40"><CardContent className="space-y-4"><div className="flex gap-3"><ShieldCheck className="size-5" /><div><p className="font-medium">{t("Completează data nașterii", "Enter your date of birth", "Saisissez votre date de naissance")}</p><p className="text-sm text-muted-foreground">{t("O păstrăm în profilul privat; studentul vede numai vârsta calculată.", "It stays in your private profile. The student only sees your calculated age.", "Elle reste dans votre profil privé. L’étudiant voit uniquement votre âge calculé.")}</p></div></div><div className="max-w-sm space-y-2"><Label htmlFor="booking-birth-date">{t("Data nașterii", "Date of birth", "Date de naissance")}</Label><Input id="booking-birth-date" type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} /></div>{error ? <p className="text-sm text-destructive">{localizeFeedback(error)}</p> : null}<Button disabled={savingProfile || !dateOfBirth} onClick={() => void saveBirthDate()}>{t("Salvează și continuă", "Save and continue", "Enregistrer et continuer")}</Button></CardContent></Card> : null}
    {createdSlug ? <Card><CardContent className="space-y-3"><p className="flex items-center gap-2 font-medium"><CalendarCheck2 className="size-5" />{t("Cererea a fost trimisă.", "Your request was sent.", "Votre demande a été envoyée.")}</p><Button asChild><Link href={`/cont/programari/${createdSlug}`}>{t("Vezi cererea", "View request", "Voir la demande")}</Link></Button></CardContent></Card> : null}
    {patientState !== "missing-birth-date" ? <Card className="overflow-hidden"><CardContent className="space-y-4">
      {patientState === "anonymous" ? <div className="heading-actions flex items-center justify-between gap-3 rounded-xl border p-4"><p className="text-sm">{t("Ai nevoie de un cont de pacient pentru rezervare.", "You need a patient account to book.", "Vous devez disposer d’un compte patient pour prendre rendez-vous.")}</p><Button asChild variant="outline" size="sm"><Link href="/autentificare">{t("Autentifică-te", "Sign in", "Se connecter")}</Link></Button></div> : null}
      {patientState === "student" ? <p className="rounded-xl border p-4 text-sm">{t("Programările pot fi solicitate numai dintr-un cont de pacient.", "Only patients can request appointments.", "Seuls les patients peuvent demander un rendez-vous.")}</p> : null}
      <div lang="ro" className="calendar-toolbar flex items-center gap-2"><Button variant="outline" size="icon" aria-label={ui("Perioada anterioară")} disabled={!canGoBack} onClick={() => calendarRef.current?.getApi().prev()}><ChevronLeft /></Button><Button variant="outline" className="min-w-32" onClick={() => calendarRef.current?.getApi().today()}>{visibleRange ? calendarNavigationLabel(visibleRange, dayDistance(visibleRange.start), language) : ui("Azi")}</Button><Button variant="outline" size="icon" aria-label={ui("Perioada următoare")} onClick={() => calendarRef.current?.getApi().next()}><ChevronRight /></Button><Select value={view} onValueChange={(next) => { if (next === "timeGridDay" || next === "timeGridWeek") calendarRef.current?.getApi().changeView(next); }}><SelectTrigger className="ml-auto w-32" aria-label={ui("Vedere calendar")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="timeGridDay">{ui("Zi")}</SelectItem><SelectItem value="timeGridWeek">{ui("Săptămână")}</SelectItem></SelectContent></Select></div>
      {loading ? <p className="text-sm text-muted-foreground">{t("Se încarcă orele…", "Loading available times…", "Chargement des créneaux…")}</p> : null}{!loading && !slots.length ? <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{t("Nu există ore libere în următoarele 60 de zile.", "No times are available in the next 60 days.", "Aucun créneau n’est disponible dans les 60 prochains jours.")}</p> : null}
      <div className="student-calendar booking-calendar min-w-0"><FullCalendar ref={calendarRef} plugins={[marketplaceCalendarTheme, timeGridPlugin, interactionPlugin]} initialView={view} locale={calendarLocale[language]} firstDay={1} headerToolbar={false} allDaySlot={false} slotMinTime="07:00:00" slotMaxTime="21:00:00" slotDuration="00:15:00" slotHeaderInterval="01:00:00" slotHeaderFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }} eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }} nowIndicator validRange={{ start: localKey(new Date()) }} editable={false} selectable={false} eventClick={(click: EventClickInfo) => { const slot = click.event.extendedProps.slot as PublicSlot; if (patientState === "ready" || patientState === "anonymous") { setSelectedId(slot.id); setSelectedStart(slot.startOptions[0] ?? ""); idempotencyKeyRef.current = crypto.randomUUID(); setBookingDialogOpen(true); setError(null); } }} eventContent={(content) => <BookingEventContent {...content} />} events={events} datesSet={datesChanged} dayHeaderFormat={{ weekday: "short", day: "numeric", month: "short" }} height="auto" expandRows scrollTime="07:00:00" scrollTimeReset={false} /></div>
    </CardContent></Card> : null}
    <Dialog open={bookingDialogOpen && Boolean(selected) && !createdSlug} onOpenChange={changeBookingDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Alege ora programării", "Choose your appointment time", "Choisissez l’heure du rendez-vous")}</DialogTitle>
          <DialogDescription>{t("Selectează începutul potrivit din fereastra disponibilă și trimite cererea studentului.", "Choose a start time and send your request to the student.", "Choisissez une heure de début et envoyez votre demande à l’étudiant.")}</DialogDescription>
        </DialogHeader>
        {selected ? (
          <div className="space-y-5">
            <PublicBookingSlotDetails slot={selected} university={university} />
            <div className="space-y-2">
              <Label htmlFor="booking-start">{t("Ora de început", "Start time", "Heure de début")}</Label>
              {selected.startOptions.length === 1 ? (
                <p id="booking-start" className="rounded-md border px-3 py-2 text-sm font-medium">
                  {formatAppointmentInterval(
                    selected.startOptions[0],
                    new Date(new Date(selected.startOptions[0]).getTime() + selected.treatment.durationMinutes * 60_000).toISOString(),
                    language,
                  )}
                </p>
              ) : (
                <Select value={selectedStart} onValueChange={(value) => { setSelectedStart(value); idempotencyKeyRef.current = crypto.randomUUID(); }}>
                  <SelectTrigger id="booking-start" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {selected.startOptions.map((start) => (
                      <SelectItem key={start} value={start}>
                        {formatAppointmentInterval(
                          start,
                          new Date(new Date(start).getTime() + selected.treatment.durationMinutes * 60_000).toISOString(),
                          language,
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            {patientState === "ready" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="booking-note">{t("Mesaj pentru student (opțional)", "Message for the student (optional)", "Message pour l’étudiant (facultatif)")}</Label>
                  <textarea
                    id="booking-note"
                    maxLength={1000}
                    value={patientNote}
                    onChange={(event) => { setPatientNote(event.target.value); idempotencyKeyRef.current = crypto.randomUUID(); }}
                    className="min-h-24 w-full rounded-md border bg-transparent px-3 py-2 text-sm"
                  />
                </div>
                {error ? <p role="alert" className="text-sm text-destructive">{localizeFeedback(error)}</p> : null}
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => changeBookingDialog(false)}>{t("Anulează", "Cancel", "Annuler")}</Button>
                  <Button disabled={submitting || !selectedStart} onClick={() => void book()}>
                    {submitting ? t("Se trimite…", "Sending…", "Envoi en cours…") : t("Trimite cererea", "Send request", "Envoyer la demande")}
                  </Button>
                </DialogFooter>
              </>
            ) : patientState === "anonymous" ? (
              <Button asChild><Link href="/autentificare">{t("Autentifică-te pentru rezervare", "Sign in to book", "Se connecter pour prendre rendez-vous")}</Link></Button>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  </section>;
}
