import assert from "node:assert/strict";
import test from "node:test";
import {
  confirmedSignUpPolicyVersion,
  policyConfirmations,
  signUpPolicyHeader,
  signUpPrivacyHeader,
  signUpTermsHeader,
} from "@/lib/account/policy-confirmations";
import { requiresStudentAccountSwitch, signUpAccountType, studentJoinDestination, STUDENT_SIGN_UP_PATH } from "./student-signup";

test("student CTA preserves student registration intent for anonymous and non-student users", () => {
  for (const role of [undefined, null, "PATIENT", "ADMIN"]) {
    assert.deepEqual(studentJoinDestination(role), { href: STUDENT_SIGN_UP_PATH, label: "Alătură-te ca student" });
  }
  assert.deepEqual(studentJoinDestination("STUDENT"), { href: "/cont", label: "Deschide contul tău" });
});

test("registration query preselects only a supported account type", () => {
  assert.equal(signUpAccountType("student"), "student");
  for (const value of [undefined, "patient", "admin", "STUDENT", ["student", "patient"], null]) {
    assert.equal(signUpAccountType(value), "patient");
  }
});

test("existing non-student session requires an explicit account switch", () => {
  assert.equal(requiresStudentAccountSwitch("student", "PATIENT"), true);
  assert.equal(requiresStudentAccountSwitch("student", "ADMIN"), true);
  assert.equal(requiresStudentAccountSwitch("student", "STUDENT"), false);
  assert.equal(requiresStudentAccountSwitch("student", undefined), false);
  assert.equal(requiresStudentAccountSwitch("patient", "PATIENT"), false);
});

test("student signup requires all current confirmations", () => {
  const { studentDeclaration, studentPrivacy, patientPrivacy } = policyConfirmations;
  assert.equal(confirmedSignUpPolicyVersion("STUDENT"), null);

  const headers = new Headers({ [signUpPolicyHeader]: studentDeclaration.version });
  assert.equal(confirmedSignUpPolicyVersion("STUDENT", headers), null);
  headers.set(signUpTermsHeader, policyConfirmations.terms.version);
  headers.set(signUpPrivacyHeader, patientPrivacy.version);
  assert.equal(confirmedSignUpPolicyVersion("STUDENT", headers), null);
  headers.set(signUpPrivacyHeader, studentPrivacy.version);
  assert.equal(confirmedSignUpPolicyVersion("STUDENT", headers), studentDeclaration.version);
  headers.delete(signUpPolicyHeader);
  assert.equal(confirmedSignUpPolicyVersion("STUDENT", headers), null);
});

test("patient signup continues to require the current patient privacy notice", () => {
  const { studentPrivacy, patientPrivacy } = policyConfirmations;
  const headers = new Headers({ [signUpPolicyHeader]: studentPrivacy.version });
  assert.equal(confirmedSignUpPolicyVersion("PATIENT", headers), null);
  headers.set(signUpPolicyHeader, patientPrivacy.version);
  assert.equal(confirmedSignUpPolicyVersion("PATIENT", headers), null);
  headers.set(signUpTermsHeader, "old");
  assert.equal(confirmedSignUpPolicyVersion("PATIENT", headers), null);
  headers.set(signUpTermsHeader, policyConfirmations.terms.version);
  assert.equal(confirmedSignUpPolicyVersion("PATIENT", headers), patientPrivacy.version);
});
