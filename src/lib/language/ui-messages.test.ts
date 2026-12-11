import assert from "node:assert/strict";
import test from "node:test";

import { formatAppointmentInterval } from "@/components/appointments/appointment-status";
import { feedbackMessage } from "./feedback";
import { treatmentSnapshotName } from "./treatments";
import { uiMessages } from "./ui-messages";

test("the selected locale applies to account, chat and calendar controls", () => {
  const keys = ["Contul meu", "Tratamente", "tratament", "tratamente", "Conversații active", "Săptămână"] as const;
  assert.deepEqual(keys.map((key) => uiMessages("ro")(key)), [...keys]);
  assert.deepEqual(keys.map((key) => uiMessages("en")(key)), ["My account", "Treatments", "treatment", "treatments", "Active conversations", "Week"]);
  assert.deepEqual(keys.map((key) => uiMessages("fr")(key)), ["Mon compte", "Soins", "soin", "soins", "Conversations actives", "Semaine"]);
});

test("feedback translates known server responses and interpolates treatment duration", () => {
  const unavailable = "Intervalul nu a fost găsit.";
  assert.equal(feedbackMessage("ro", unavailable), unavailable);
  assert.equal(feedbackMessage("en", unavailable), "The time slot was not found.");
  assert.equal(feedbackMessage("fr", unavailable), "Le créneau est introuvable.");
  assert.equal(
    feedbackMessage("fr", "Tratamentul „Consultație” durează 45 de minute și nu încape în intervalul de 30 de minute."),
    "Le soin « Consultation dentaire » dure 45 minutes et ne tient pas dans le créneau de 30 minutes.",
  );
});

test("locale changes appointment date wording while retaining Bucharest time", () => {
  const args = ["2026-07-14T07:00:00Z", "2026-07-14T07:45:00Z"] as const;
  assert.match(formatAppointmentInterval(...args, "ro"), /marți.*10:00–10:45/);
  assert.match(formatAppointmentInterval(...args, "en"), /Tuesday.*10:00–10:45/);
  assert.match(formatAppointmentInterval(...args, "fr"), /mardi.*10:00–10:45/);
});

test("treatment snapshots localize known catalog names and preserve unrecognized legacy names", () => {
  assert.equal(treatmentSnapshotName("Consultație", "en"), "Dental consultation");
  assert.equal(treatmentSnapshotName("Tratament vechi", "fr"), "Tratament vechi");
});
