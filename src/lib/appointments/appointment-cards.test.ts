import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AppointmentInformationGrid } from "@/components/appointments/appointment-information-grid";
import { AppointmentStatusBadge } from "@/components/appointments/appointment-status-badge";
import { AppointmentSummaryCard } from "@/components/appointments/appointment-summary-card";
import { appointmentCounterpart, type AppointmentCardSource } from "./appointment-card-data";

const appointment: AppointmentCardSource = {
  routeSlug: "programare-test", chatSlug: "a1b2c3d4e5f6", version: 3, status: "CONFIRMED",
  scheduledStartsAt: "2026-09-08T10:00:00Z", scheduledEndsAt: "2026-09-08T11:00:00Z",
  patientNameSnapshot: "Maria Pacient", studentNameSnapshot: "Andrei Student", patientAgeAtAppointment: 27,
  treatmentNameSnapshot: "Consultație", locationNameSnapshot: "Clinica Universitară", locationAddressSnapshot: "Strada Clinicilor 12, Cluj-Napoca",
  studentUniversitySnapshot: "UMF Cluj-Napoca", patientNote: "Mesaj privat de programare", statusReason: null,
  patientProfile: {
    profileSlug: "pacient-privat", profileImage: { id: "patient-photo", updatedAt: new Date("2026-09-01T00:00:00Z") },
    user: { reviewsReceived: [{ rating: 5 }, { rating: 3 }] },
  },
  studentProfile: {
    publicSlug: "andrei-student", isPublished: true, university: "UMF Cluj-Napoca", studyYear: 4,
    profileImage: { id: "student-photo", updatedAt: new Date("2026-09-01T00:00:00Z") },
    user: { role: "STUDENT", emailVerified: true, signupPolicyVersion: null, signupPolicyConfirmedAt: null, _count: { policyConfirmations: 1 }, reviewsReceived: [{ rating: 5 }] },
  },
  reviews: [],
};

// Layout tests exercise the shared initials avatar. The Next Image component
// needs Next's module interop; image URL selection is tested separately below.
function layoutCounterpart(source: AppointmentCardSource, role: "PATIENT" | "STUDENT") {
  return { ...appointmentCounterpart(source, role), imageUrl: null };
}

test("the patient sees the student's snapshot name and public profile; the student sees the authorized patient", () => {
  const student = appointmentCounterpart(appointment, "PATIENT");
  assert.equal(student.name, appointment.studentNameSnapshot);
  assert.equal(student.label, "Student");
  assert.equal(student.href, "/studenti/andrei-student");
  assert.match(student.imageUrl!, /^\/api\/student-profile-images\/student-photo\?v=/);
  assert.equal(student.subtitle, "UMF Cluj-Napoca · Anul 4");
  const patient = appointmentCounterpart(appointment, "STUDENT");
  assert.equal(patient.name, appointment.patientNameSnapshot);
  assert.equal(patient.label, "Pacient");
  assert.equal(patient.href, "/pacienti/pacient-privat");
  assert.equal(patient.subtitle, "27 ani la programare");
  assert.match(patient.imageUrl!, /^\/api\/patient-profile-images\/patient-photo\?v=/);
  assert.deepEqual(patient.summary, { averageRating: 4, reviewCount: 2 });
});

test("unavailable student profiles retain snapshot identity without a broken link or private image", () => {
  const cases = [
    { ...appointment.studentProfile, isPublished: false },
    { ...appointment.studentProfile, user: { ...appointment.studentProfile.user, _count: { policyConfirmations: 0 } } },
    { ...appointment.studentProfile, publicSlug: null },
    { ...appointment.studentProfile, university: "" },
    { ...appointment.studentProfile, studyYear: 0 },
    { ...appointment.studentProfile, user: { ...appointment.studentProfile.user, emailVerified: false } },
    { ...appointment.studentProfile, user: { ...appointment.studentProfile.user, role: "PATIENT" } },
  ];
  for (const studentProfile of cases) {
    const counterpart = appointmentCounterpart({ ...appointment, studentProfile }, "PATIENT");
    assert.equal(counterpart.name, appointment.studentNameSnapshot);
    assert.equal(counterpart.href, null);
    assert.equal(counterpart.imageUrl, null);
  }
});

test("counterpart presentation never copies patient email, birth date, image bytes or unrelated data", () => {
  const source = { ...appointment, patientProfile: { ...appointment.patientProfile,
    dateOfBirth: "1990-01-01", user: { ...appointment.patientProfile.user, email: "private@example.test" },
    profileImage: { ...appointment.patientProfile.profileImage!, data: "SECRET_IMAGE_BYTES" },
  } };
  const json = JSON.stringify(appointmentCounterpart(source, "STUDENT"));
  for (const privateValue of ["1990-01-01", "private@example.test", "SECRET_IMAGE_BYTES"]) assert.equal(json.includes(privateValue), false);
});

test("missing optional photos and ratings use fallbacks without changing the profile destination", () => {
  const source = { ...appointment, patientProfile: { ...appointment.patientProfile, profileImage: null, user: { reviewsReceived: [] } } };
  const counterpart = appointmentCounterpart(source, "STUDENT");
  assert.equal(counterpart.imageUrl, null);
  assert.deepEqual(counterpart.summary, { averageRating: null, reviewCount: 0 });
  assert.equal(counterpart.href, "/pacienti/pacient-privat");
});

test("details place the patient note with the patient’s profile only in the student view", () => {
  for (const role of ["PATIENT", "STUDENT"] as const) {
    const counterpart = layoutCounterpart(appointment, role);
    const markup = renderToStaticMarkup(createElement(AppointmentInformationGrid, { appointment, counterpart, role }));
    assert.equal((markup.match(/<a\s/g) ?? []).length, 1);
    assert.match(markup, /ui-card-link/);
    assert.match(markup, /ui-card-interactive/);
    assert.match(markup, /sm:grid-cols-2/);
    assert.ok(markup.includes(`href="${counterpart.href}"`));
    const profileLink = markup.slice(markup.indexOf("<a "), markup.indexOf("</a>"));
    assert.ok(!profileLink.includes(appointment.patientNote!));
    if (role === "STUDENT") {
      assert.doesNotMatch(profileLink, />Pacient<\/p>|27 ani la programare|4\.0 · 2 recenzii/);
      assert.match(profileLink, /aria-label="4\.0 din 5 stele"/);
      assert.match(profileLink, />2 recenzii<\/span>/);
    } else {
      assert.match(markup, /<div class="[^"]*\bsm:col-span-2\b[^"]*"><h2[^>]*>Mesaj:<\/h2>/);
    }
    const labels = role === "STUDENT"
      ? [counterpart.name, "Mesaj:", appointment.patientNote!, "<time ", appointment.locationNameSnapshot]
      : [counterpart.name, "<time ", appointment.locationNameSnapshot, "Mesaj:", appointment.patientNote!];
    const positions = labels.map((label) => markup.indexOf(label));
    assert.ok(positions.every((position) => position >= 0));
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
    assert.ok(markup.includes(appointment.locationAddressSnapshot));
    assert.match(markup, /<time[^>]*>[^<]*13:00–14:00<\/time>/);
    assert.doesNotMatch(markup, /Locație|Data și ora|Supervizare|Tratament supervizat/);
  }
});

test("details escape patient text, retain line breaks and display cancellation reasons", () => {
  const source = {
    ...appointment,
    status: "CANCELLED_BY_STUDENT",
    patientNote: "<script>alert(1)</script>\nA doua linie",
    statusReason: "Motivul anulării",
  };
  for (const role of ["PATIENT", "STUDENT"] as const) {
    const markup = renderToStaticMarkup(createElement(AppointmentInformationGrid, { appointment: source, counterpart: layoutCounterpart(source, role), role }));
    assert.doesNotMatch(markup, /<script>/);
    assert.match(markup, /&lt;script&gt;/);
    assert.match(markup, /whitespace-pre-wrap/);
    assert.match(markup, /Motivul anulării/);
  }
});

test("closed appointment details explain the outcome when there is no written reason", () => {
  const cases = [
    ["REJECTED", null, "The student declined the appointment request."],
    ["SUPERSEDED", null, "Another overlapping request from the patient was confirmed."],
    ["EXPIRED", null, "The request expired after 24 hours or at the scheduled time, whichever came first."],
    ["CANCELLED_BY_PATIENT", null, "The patient withdrew the appointment request."],
    ["CANCELLED_BY_PATIENT", "2026-09-07T10:00:00Z", "The patient cancelled the appointment."],
    ["CANCELLED_BY_STUDENT", "2026-09-07T10:00:00Z", "The student cancelled the appointment."],
    ["NO_SHOW", "2026-09-07T10:00:00Z", "The patient did not attend the appointment."],
  ] as const;
  for (const [status, confirmedAt, expected] of cases) {
    const source = { ...appointment, status, confirmedAt };
    const markup = renderToStaticMarkup(createElement(AppointmentInformationGrid, {
      appointment: source, counterpart: layoutCounterpart(source, "STUDENT"), role: "STUDENT", language: "en",
    }));
    assert.match(markup, />Reason<\/h2>/);
    assert.ok(markup.includes(expected), status);
  }
});

test("completed appointment details omit the reason panel", () => {
  const source = { ...appointment, status: "COMPLETED", statusReason: "Motiv salvat anterior" };
  const markup = renderToStaticMarkup(createElement(AppointmentInformationGrid, {
    appointment: source, counterpart: layoutCounterpart(source, "STUDENT"), role: "STUDENT",
  }));
  assert.doesNotMatch(markup, />Motiv<\/h2>|Motiv salvat anterior/);
});

test("details handle missing notes and withdrawn profiles without fake interactive controls", () => {
  const source = { ...appointment, patientNote: null, studentProfile: { ...appointment.studentProfile, isPublished: false } };
  const markup = renderToStaticMarkup(createElement(AppointmentInformationGrid, { appointment: source, counterpart: appointmentCounterpart(source, "PATIENT"), role: "PATIENT" }));
  assert.doesNotMatch(markup, /<a\s|ui-card-interactive/);
  assert.match(markup, /Nu a fost adăugat niciun mesaj/);
  assert.match(markup, /Profilul nu este disponibil public/);
  const studentMarkup = renderToStaticMarkup(createElement(AppointmentInformationGrid, { appointment: source, counterpart: layoutCounterpart(source, "STUDENT"), role: "STUDENT" }));
  assert.doesNotMatch(studentMarkup, /Mesaj:|Nu a fost adăugat niciun mesaj/);
});

test("the compact summary links to details and exposes status without listing actions or location", () => {
  for (const role of ["PATIENT", "STUDENT"] as const) {
    const counterpart = layoutCounterpart(appointment, role);
    const markup = renderToStaticMarkup(createElement(AppointmentSummaryCard, {
      appointment, counterpart, isUnread: true, needsAttention: false,
    }));
    assert.equal((markup.match(/<a\s/g) ?? []).length, 1);
    assert.doesNotMatch(markup, /<button\s|Anulează|Vezi detaliile|\/cont\/mesaje/);
    assert.match(markup, /href="\/cont\/programari\/programare-test"/);
    assert.match(markup, /lucide-check(?: |")/);
    assert.match(markup, /class="sr-only">Confirmată<\/span>/);
    assert.match(markup, /class="sr-only">Nou<\/span>/);
    for (const text of [counterpart.name, appointment.treatmentNameSnapshot, "13:00–14:00", "2026"]) assert.ok(markup.includes(text));
    for (const omitted of [appointment.locationNameSnapshot, appointment.patientNote!, "Tratament supervizat de un cadru didactic UMF Cluj-Napoca", "Vezi recenziile", "Trimite recenzia"]) assert.equal(markup.includes(omitted), false);
  }
});

test("closed summaries keep details without inventing a cancel action", () => {
  const markup = renderToStaticMarkup(createElement(AppointmentSummaryCard, {
    appointment: { ...appointment, status: "COMPLETED" }, counterpart: layoutCounterpart(appointment, "PATIENT"),
    isUnread: false, needsAttention: false,
  }));
  assert.match(markup, /Finalizată/);
  assert.doesNotMatch(markup, /<button\s|Anulează/);
});

test("a required review is the only displayed status even when a student still has to record the outcome", () => {
  for (const status of ["CONFIRMED", "COMPLETED"] as const) {
    const detail = renderToStaticMarkup(createElement(AppointmentStatusBadge, { status, needsAttention: true }));
    assert.match(detail, />Recenzie necesară<\/span>/);
    assert.doesNotMatch(detail, /Confirmată|Finalizată|Necesită închidere/);
    const compact = renderToStaticMarkup(createElement(AppointmentStatusBadge, { status, needsAttention: true, compact: true }));
    assert.match(compact, /<svg[^>]*lucide-star/);
    assert.match(compact, /text-orange-700/);
    assert.doesNotMatch(compact, /rounded-full|\bborder\b|\bbg-/);
    assert.match(compact, /class="sr-only">Recenzie necesară<\/span>/);
    assert.equal((compact.match(/<svg\b/g) ?? []).length, 1);
  }
});

test("superseded requests show a red X with a localized status", () => {
  const markup = renderToStaticMarkup(createElement(AppointmentStatusBadge, {
    status: "SUPERSEDED", compact: true, language: "en",
  }));
  assert.match(markup, /<svg[^>]*lucide-x/);
  assert.match(markup, /text-red-700/);
  assert.match(markup, /class="sr-only">Superseded<\/span>/);
});
