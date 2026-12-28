import assert from "node:assert/strict";
import test from "node:test";
import { UserRole } from "@/generated/prisma/enums";
import { reviewAvatarAccessWhere } from "./review-avatar-access";

test("anonymous users cannot fetch review avatars", () => {
  assert.equal(reviewAvatarAccessWhere("review-one"), null);
});

test("patients can see avatars only in their own private review profile", () => {
  assert.deepEqual(reviewAvatarAccessWhere("review-one", {
    id: "patient-one", role: UserRole.PATIENT, emailVerified: true,
  }), {
    id: "review-one", publishedAt: { not: null },
    authorRole: "STUDENT", target: { patientProfile: { userId: "patient-one" } },
  });
});

test("student access to private review avatars requires an appointment with that patient", () => {
  assert.deepEqual(reviewAvatarAccessWhere("review-one", {
    id: "student-one", role: UserRole.STUDENT, emailVerified: true,
  }), {
    id: "review-one", publishedAt: { not: null },
    authorRole: "STUDENT", target: { patientProfile: {
      appointments: { some: { studentProfile: { userId: "student-one" } } },
    } },
  });
});

test("unverified users, empty IDs and admins gain no additional access to review images", () => {
  const denied = reviewAvatarAccessWhere("review-one");
  for (const role of Object.values(UserRole)) {
    assert.deepEqual(reviewAvatarAccessWhere("review-one", {
      id: "viewer", role, emailVerified: false,
    }), denied);
    assert.deepEqual(reviewAvatarAccessWhere("review-one", {
      id: "", role, emailVerified: true,
    }), denied);
  }
  assert.deepEqual(reviewAvatarAccessWhere("review-one", {
    id: "admin-one", role: UserRole.ADMIN, emailVerified: true,
  }), denied);
});
