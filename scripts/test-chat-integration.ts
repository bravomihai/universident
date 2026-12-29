import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { mock } from "node:test";
import { Client } from "pg";
import { assertCleanPhoto, taggedPhoto } from "./fixtures/profile-image";
import { hashPassword } from "better-auth/crypto";
import type { AccountPolicyConfirmation } from "../src/generated/prisma/client";
import { policyConfirmations, signUpPolicyHeader, signUpPrivacyHeader, signUpTermsHeader } from "../src/lib/account/policy-confirmations";

// Always create a fresh local database. Never run fixtures against the configured database.
const source = new URL(process.env.DATABASE_URL ?? "");
if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "[::1]"].includes(source.hostname)) throw new Error("LOCAL_DATABASE_REQUIRED");
const databaseName = `universident_chat_test_${randomBytes(6).toString("hex")}`;
const adminUrl = new URL(source); adminUrl.pathname = "/postgres"; adminUrl.search = "";
const admin = new Client({ connectionString: adminUrl.toString() });
await admin.connect();
await admin.query(`CREATE DATABASE "${databaseName}"`);
const testUrl = new URL(source); testUrl.pathname = `/${databaseName}`;
process.env.DATABASE_URL = testUrl.toString();
process.env.BETTER_AUTH_URL = "http://localhost:3100";
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
process.env.CHAT_WORKER_SECRET = randomBytes(32).toString("hex");
process.env.RESEND_API_KEY = "test-only-no-external-email";
process.env.EMAIL_FROM = "Universident <no-reply@example.invalid>";
process.env.OPENAI_API_KEY = "";
let db: Awaited<typeof import("../src/lib/prisma")>["prisma"] | undefined;
let preserve = false;
try {
  const migrate = spawnSync("npx", ["prisma", "migrate", "deploy"], { env: process.env, encoding: "utf8" });
  if (migrate.status !== 0) throw new Error(`TEST_MIGRATIONS_FAILED: ${migrate.stderr}`);
  db = (await import("../src/lib/prisma")).prisma;
  const { sendChatMessage, getChatPage, listChatConversations, acknowledgeChatMessages, unreadChatCount, reportMedicalChatMessage } = await import("../src/lib/chat/service");
  const { processChatEmails, chatEmailContent, getChatEmailQueueStatus } = await import("../src/lib/chat/email-worker");
  const { ChatError } = await import("../src/lib/chat/errors");
  const { withChatSlugRetry } = await import("../src/lib/chat/slug");
  const allow = async () => ({ decision: "ALLOW" as const, reason: "NONE" as const });
  const block = async () => ({ decision: "BLOCK" as const, reason: "HARASSMENT" as const });
  const testPassword = randomBytes(20).toString("hex") + "!";
  const passwordHash = await hashPassword(testPassword);
  const patient = await db.user.create({ data: { id: randomUUID(), email: "patient@example.invalid", name: "Pacient Test Chat", role: "PATIENT", emailVerified: true } });
  const student = await db.user.create({ data: { id: randomUUID(), email: "student@example.invalid", name: "Student Test Chat", role: "STUDENT", emailVerified: true } });
  const outsider = await db.user.create({ data: { id: randomUUID(), email: "outsider@example.invalid", name: "Alt Pacient", role: "PATIENT", emailVerified: true } });
  for (const user of [patient, student, outsider]) await db.account.create({ data: { id: randomUUID(), accountId: user.id, userId: user.id, providerId: "credential", password: passwordHash } });

  // Exercise the application auth handlers against the migrated account schema.
  // These verified fixtures never trigger verification or password-reset emails.
  const { mockBreachService, checkPasswordPolicy, checkBreachAdvice, breachedFixture } = await import("./fixtures/security-checks");
  const breachService = mockBreachService();
  const { GET: authGet, POST: authPost } = await import("../src/app/api/auth/[...all]/route");
  const { POST: confirm } = await import("../src/app/api/confirmari-cont/route");
  const { GET: chatUnread } = await import("../src/app/api/mesaje/necitite/route");
  const authOrigin = process.env.BETTER_AUTH_URL;
  for (const path of ["sign-up/email", "sign-in/email"]) {
    const attempt = (ip: string, suffix: number) => authPost(new Request(authOrigin + "/api/auth/" + path, {
      method: "POST",
      headers: {
        "content-type": "application/json", origin: authOrigin,
        "x-real-ip": ip, "x-forwarded-for": `192.0.2.${suffix}`,
      },
      body: "{}",
    }));
    for (let i = 1; i <= 3; i++) assert.equal((await attempt("198.51.100.11", i)).status, 400);
    assert.equal((await attempt("198.51.100.11", 4)).status, 429, "only the proxy-set IP identifies the client");
    assert.equal((await attempt("198.51.100.12", 4)).status, 400);
  }
  const unsignedSignup = await authPost(new Request(authOrigin + "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: authOrigin, "x-universident-account-type": "student", [signUpPolicyHeader]: "old-version" },
    body: JSON.stringify({ name: "Student fără declarație", email: "unsigned@example.invalid", password: testPassword }),
  }));
  assert.equal(unsignedSignup.status, 400);
  assert.equal(await db.user.count({ where: { email: "unsigned@example.invalid" } }), 0);

  const studentSignupEmail = "student-signup@example.invalid";
  const studentSignup = (privacyVersion?: string) => authPost(new Request(authOrigin + "/api/auth/sign-up/email", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: authOrigin,
      "x-real-ip": "192.0.2.3",
      "x-universident-account-type": "student",
      [signUpTermsHeader]: policyConfirmations.terms.version,
      [signUpPolicyHeader]: policyConfirmations.studentDeclaration.version,
      ...(privacyVersion ? { [signUpPrivacyHeader]: privacyVersion } : {}),
    },
    body: JSON.stringify({ name: "Student Test Signup", email: studentSignupEmail, password: testPassword }),
  }));
  assert.equal((await studentSignup()).status, 400);
  assert.equal((await studentSignup("old-privacy-version")).status, 400);
  assert.equal(await db.user.count({ where: { email: studentSignupEmail } }), 0);

  const { auth } = await import("../src/lib/auth");
  const emailVerification = (await auth.$context).options.emailVerification!;
  const sendVerificationEmail = emailVerification.sendVerificationEmail;
  emailVerification.sendVerificationEmail = async () => {};
  try {
    const cleanSignup = await studentSignup(policyConfirmations.studentPrivacy.version);
    assert.equal(cleanSignup.status, 200);
    assert.equal(cleanSignup.headers.has("x-password-breach"), false);
    assert.equal(await db.dailyCount.count(), 0);
    const patientEmail = "patient-signup@example.invalid";
    const patientSignup = await authPost(new Request(authOrigin + "/api/auth/sign-up/email", {
      method: "POST",
      headers: {
        "content-type": "application/json", origin: authOrigin,
        [signUpPolicyHeader]: policyConfirmations.patientPrivacy.version,
        [signUpTermsHeader]: policyConfirmations.terms.version,
      },
      body: JSON.stringify({ name: "Patient Test Signup", email: patientEmail, password: breachedFixture }),
    }));
    assert.equal(patientSignup.status, 200);
    assert.equal(patientSignup.headers.get("x-password-breach"), "1");
    assert.equal(await db.accountPolicyConfirmation.count({
      where: { user: { email: patientEmail }, policy: "terms", version: policyConfirmations.terms.version },
    }), 1);
    assert.equal(await db.dailyCount.count({ where: { metric: "patientSignup", count: 1 } }), 1);
  } finally {
    emailVerification.sendVerificationEmail = sendVerificationEmail;
  }
  const { checkEmailLimits } = await import("./fixtures/security-checks");
  await checkEmailLimits(patient.email, studentSignupEmail);
  const signedUpStudent = await db.user.findUniqueOrThrow({
    where: { email: studentSignupEmail },
    include: { policyConfirmations: { orderBy: { policy: "asc" } } },
  });
  assert.equal(signedUpStudent.role, "STUDENT");
  assert.equal(signedUpStudent.signupPolicyVersion, policyConfirmations.studentDeclaration.version);
  assert.ok(signedUpStudent.signupPolicyConfirmedAt);
  assert.deepEqual(signedUpStudent.policyConfirmations.map(({ policy, version, confirmedAt }) => ({ policy, version, confirmedAt })), [{
    policy: "studentPrivacy",
    version: policyConfirmations.studentPrivacy.version,
    confirmedAt: signedUpStudent.signupPolicyConfirmedAt,
  }, {
    policy: "terms",
    version: policyConfirmations.terms.version,
    confirmedAt: signedUpStudent.signupPolicyConfirmedAt,
  }]);

  const signIn = (email: string, password: string) => authPost(new Request(`${authOrigin}/api/auth/sign-in/email`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: authOrigin,
      "x-real-ip": email === patient.email ? "192.0.2.1" : "192.0.2.2",
    },
    body: JSON.stringify({ email, password }),
  }));
  assert.equal((await signIn(patient.email, `${testPassword}-incorrect`)).status, 401);
  const accountCookies = new Map<string, string>();
  for (const user of [patient, student]) {
    const login = await signIn(user.email, testPassword);
    assert.equal(login.status, 200, "existing credential accounts must still sign in");
    const cookie = login.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    assert.ok(cookie, "sign-in must issue a session cookie");
    const sessionResponse = await authGet(new Request(`${authOrigin}/api/auth/get-session`, { headers: { cookie } }));
    assert.equal(sessionResponse.status, 200);
    const session = await sessionResponse.json();
    assert.equal(session.user.id, user.id);
    assert.equal(session.user.role, user.role);
    assert.equal(session.user.emailVerified, true);

    const chatRequest = () => new Request(authOrigin + "/api/mesaje/necitite", { headers: { cookie } });
    const confirmationRequest = (version: string, confirmed = true, origin = authOrigin) => new Request(authOrigin + "/api/confirmari-cont", {
      method: "POST", headers: { "content-type": "application/json", cookie, origin },
      body: JSON.stringify({ confirmed, version }),
    });
    const confirmationForm = (fields: Record<string, string>) => new Request(authOrigin + "/api/confirmari-cont", {
      method: "POST", headers: { cookie, origin: authOrigin },
      body: new URLSearchParams(fields),
    });
    const accountPolicy = user.role === "PATIENT" ? policyConfirmations.patientPrivacy : policyConfirmations.studentDeclaration;
    const chatPolicy = user.role === "PATIENT" ? policyConfirmations.patientChat : policyConfirmations.studentChat;
    const wrongChatPolicy = user.role === "PATIENT" ? policyConfirmations.studentChat : policyConfirmations.patientChat;
    assert.equal((await chatUnread(chatRequest())).status, 403);
    assert.equal((await confirm(confirmationRequest(wrongChatPolicy.version))).status, 400);
    assert.equal((await confirm(confirmationRequest(accountPolicy.version, false))).status, 400);
    assert.equal((await confirm(confirmationRequest(accountPolicy.version, true, "https://example.invalid"))).status, 403);
    const next = "/cont/mesaje/0123456789ab";
    const confirmationLocation = "/confirma-reguli?" + new URLSearchParams({ next });
    assert.equal((await confirm(confirmationForm({ next }))).status, 400);
    const accountFormResponse = await confirm(confirmationForm({ confirmedPolicy: accountPolicy.version, next }));
    assert.equal(accountFormResponse.status, 303);
    assert.equal(accountFormResponse.headers.get("location"), confirmationLocation);
    assert.equal((await chatUnread(chatRequest())).status, 403);
    const extraPolicies = user.role === "STUDENT" ? [policyConfirmations.studentPrivacy, policyConfirmations.terms] : [policyConfirmations.terms];
    for (const policy of extraPolicies) {
      assert.equal((await confirm(confirmationRequest(policy.version))).status, 204);
    }
    const chatFormResponse = await confirm(confirmationForm({ confirmedPolicy: chatPolicy.version, next }));
    assert.equal(chatFormResponse.status, 303);
    assert.equal(chatFormResponse.headers.get("location"), confirmationLocation);
    const savedConfirmations: AccountPolicyConfirmation[] = await db.accountPolicyConfirmation.findMany({
      where: { userId: user.id },
      orderBy: { policy: "asc" },
    });
    assert.deepEqual(savedConfirmations.map(({ version }) => version).sort(), [accountPolicy.version, chatPolicy.version, ...extraPolicies.map((p) => p.version)].sort());
    assert.equal((await confirm(confirmationRequest(chatPolicy.version))).status, 204);
    const retriedFormResponse = await confirm(confirmationForm({
      confirmedPolicy: chatPolicy.version,
      next: "//example.invalid",
    }));
    assert.equal(retriedFormResponse.status, 303);
    assert.equal(retriedFormResponse.headers.get("location"), "/confirma-reguli");
    assert.deepEqual(await db.accountPolicyConfirmation.findMany({
      where: { userId: user.id },
      orderBy: { policy: "asc" },
    }), savedConfirmations);
    assert.equal((await chatUnread(chatRequest())).status, 200);
    const foreignOrigin = await authPost(new Request(`${authOrigin}/api/auth/sign-out`, {
      method: "POST", headers: { cookie, origin: "https://untrusted.example.invalid" },
    }));
    assert.equal(foreignOrigin.status, 403, "cross-origin account mutations must remain blocked");
    const logout = await authPost(new Request(`${authOrigin}/api/auth/sign-out`, {
      method: "POST", headers: { cookie, origin: authOrigin },
    }));
    assert.equal(logout.status, 200);
    const loggedOut = await authGet(new Request(`${authOrigin}/api/auth/get-session`, { headers: { cookie } }));
    assert.equal(await loggedOut.json(), null, "sign-out must invalidate the stored session");
    const laterLogin = await signIn(user.email, testPassword);
    assert.equal(laterLogin.status, 200);
    const freshCookie = laterLogin.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    assert.equal((await chatUnread(new Request(chatRequest(), { headers: { cookie: freshCookie } }))).status, 200);
    accountCookies.set(user.id, freshCookie);
  }
  console.log("PASS: credential sign-in, participant roles, origin checks and session invalidation.");

  await checkPasswordPolicy(patient.id, accountCookies.get(patient.id)!, testPassword);
  const outsiderLogin = await authPost(new Request(authOrigin + "/api/auth/sign-in/email", {
    method: "POST",
    headers: { origin: authOrigin, "content-type": "application/json", "x-real-ip": "198.51.100.91" },
    body: JSON.stringify({ email: outsider.email, password: testPassword }),
  }));
  assert.equal(outsiderLogin.status, 200);
  const outsiderCookie = outsiderLogin.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  await checkBreachAdvice(outsider.id, outsiderCookie, testPassword);
  const legacyPassword = randomBytes(2).toString("hex");
  await db.account.updateMany({ where: { userId: outsider.id }, data: { password: await hashPassword(legacyPassword) } });
  const breachLookups = breachService.mock.callCount();
  const legacyLogin = await signIn(outsider.email, legacyPassword);
  assert.equal(legacyLogin.status, 200);
  assert.equal(breachService.mock.callCount(), breachLookups, "existing passwords are never submitted for breach screening");
  const legacyCookie = legacyLogin.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const upgraded = await authPost(new Request(authOrigin + "/api/auth/change-password", {
    method: "POST",
    headers: { origin: authOrigin, cookie: legacyCookie, "content-type": "application/json", "x-real-ip": "198.51.100.92" },
    body: JSON.stringify({ currentPassword: legacyPassword, newPassword: testPassword }),
  }));
  assert.equal(upgraded.status, 200, "a short current password must be accepted when setting a valid new one");
  const { checkDuplicateSignup } = await import("./fixtures/security-checks");
  await checkDuplicateSignup(patient, testPassword);
  breachService.mock.restore();

  const pp = await db.patientProfile.create({ data: { userId: patient.id, profileSlug: "pacient-chat-test", dateOfBirth: new Date("1990-01-01") } });
  const sp = await db.studentProfile.create({ data: { userId: student.id, publicSlug: "student-chat-test", university: "UMFCD", studyYear: 4 } });
  const { GET: readImage } = await import("../src/app/api/student-profile-images/[imageId]/route");
  const { GET: readPatientImage } = await import("../src/app/api/patient-profile-images/[imageId]/route");
  const { PUT: savePatientImage } = await import("../src/app/api/profil-pacient/image/route");
  const { PUT: saveStudentImage } = await import("../src/app/api/student-profile/image/route");
  const data = await taggedPhoto();
  const photo = await db.studentProfileImage.create({
    data: { studentProfileId: sp.id, data, byteSize: data.length, contentType: "image/jpeg" },
  });
  const imageRequest = (headers: HeadersInit = {}, query = "?thumbnail=1") => readImage(
    new Request(authOrigin + "/api/student-profile-images/" + photo.id + query, { headers }),
    { params: Promise.resolve({ imageId: photo.id }) },
  );
  const photoStudentHeaders = { cookie: accountCookies.get(student.id)! };
  const photoPatientHeaders = { cookie: accountCookies.get(patient.id)! };
  assert.equal((await imageRequest()).status, 404);
  assert.equal((await imageRequest(photoStudentHeaders, "")).status, 404, "hide unprocessed originals even from owners");
  const { backfillProfileImages } = await import("../src/lib/profile-images/backfill");
  const legacyPatient = await db.patientProfileImage.create({
    data: { patientProfileId: pp.id, data, byteSize: data.length, contentType: "image/jpeg" },
  });
  assert.equal((await readPatientImage(new Request(authOrigin, { headers: photoPatientHeaders }), {
    params: Promise.resolve({ imageId: legacyPatient.id }),
  })).status, 404);
  assert.deepEqual(await backfillProfileImages(db, false), { scanned: 2, updated: 0, invalid: 0, changed: 0 });
  assert.equal((await imageRequest(photoStudentHeaders)).status, 404);
  assert.deepEqual(await backfillProfileImages(db, true), { scanned: 2, updated: 2, invalid: 0, changed: 0 });
  assert.deepEqual(await backfillProfileImages(db, true), { scanned: 0, updated: 0, invalid: 0, changed: 0 });
  for (const row of [
    await db.studentProfileImage.findUniqueOrThrow({ where: { id: photo.id } }),
    await db.patientProfileImage.findUniqueOrThrow({ where: { id: legacyPatient.id } }),
  ]) {
    await assertCleanPhoto(row.data);
    assert.ok(row.thumbnail);
    await assertCleanPhoto(row.thumbnail, true);
    assert.equal(row.byteSize, row.data.byteLength);
    assert.equal(row.contentType, "image/webp");
  }
  await db.patientProfileImage.update({
    where: { id: legacyPatient.id }, data: { data: data.subarray(0, 100), sanitizationVersion: 0 },
  });
  assert.deepEqual(await backfillProfileImages(db, true), { scanned: 1, updated: 0, invalid: 1, changed: 0 });
  for (const [save, headers] of [[savePatientImage, photoPatientHeaders], [saveStudentImage, photoStudentHeaders]] as const) {
    const form = new FormData();
    form.set("image", new Blob([data]), "profile.jpg");
    const saved = await save(new Request(authOrigin, {
      method: "PUT", headers: { ...headers, origin: authOrigin }, body: form,
    }));
    assert.equal(saved.status, 200);
  }
  const patientPhoto = await db.patientProfileImage.findUniqueOrThrow({ where: { patientProfileId: pp.id } });
  const patientImageRequest = (headers: HeadersInit = {}, query = "") => readPatientImage(
    new Request(authOrigin + "/api/patient-profile-images/" + patientPhoto.id + query, { headers }),
    { params: Promise.resolve({ imageId: patientPhoto.id }) },
  );
  for (const query of ["", "?thumbnail=1"]) {
    assert.equal((await patientImageRequest({}, query)).status, 404);
    assert.equal((await patientImageRequest(photoStudentHeaders, query)).status, 404, "unrelated student");
    assert.equal((await imageRequest(photoPatientHeaders, query)).status, 404, "unpublished profile");
    for (const response of [await patientImageRequest(photoPatientHeaders, query), await imageRequest(photoStudentHeaders, query)]) {
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("content-type"), "image/webp");
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      await assertCleanPhoto(new Uint8Array(await response.arrayBuffer()), !!query);
    }
  }
  const ownImage = await imageRequest(photoStudentHeaders);
  assert.equal((await imageRequest({ "if-none-match": ownImage.headers.get("etag")! })).status, 404);
  const city = await db.city.create({ data: { name: "Oraș test", slug: "oras-test" } });
  const treatment = await db.treatment.create({ data: { name: "Consultație de test", slug: "consultatie-test", description: "Test local" } });
  const location = await db.studentLocation.create({ data: { studentProfileId: sp.id, cityId: city.id, routeKey: "abc123", name: "Cabinet Test", address: "Adresă fictivă" } });
  const st = await db.studentTreatment.create({ data: { studentProfileId: sp.id, treatmentId: treatment.id, durationMinutes: 30 } });
  const start = new Date(Date.now() + 2 * 86_400_000); start.setUTCHours(9, 0, 0, 0);
  const end = new Date(start.getTime() + 4 * 3_600_000);
  const slot = await db.studentAvailabilitySlot.create({ data: { studentProfileId: sp.id, studentLocationId: location.id, originalStartsAt: start, startsAt: start, endsAt: end } });
  const offering = await db.studentAvailabilitySlotOffering.create({ data: { slotId: slot.id, studentProfileId: sp.id, studentTreatmentId: st.id } });
  const appointmentData = {
    patientProfileId: pp.id, studentProfileId: sp.id, studentAvailabilitySlotId: slot.id, studentAvailabilitySlotOfferingId: offering.id,
    patientAgeAtAppointment: 36, patientNameSnapshot: patient.name, studentNameSnapshot: student.name,
    treatmentNameSnapshot: treatment.name, locationNameSnapshot: location.name, locationAddressSnapshot: location.address, studentUniversitySnapshot: sp.university,
  };
  const appointment = await db.appointment.create({ data: { ...appointmentData, routeSlug: "consultatie-chat-test", scheduledStartsAt: start, scheduledEndsAt: new Date(start.getTime() + 1_800_000), status: "CONFIRMED", confirmedAt: new Date() } });
  const pending = await db.appointment.create({ data: { ...appointmentData, routeSlug: "cerere-chat-test", scheduledStartsAt: new Date(start.getTime() + 3_600_000), scheduledEndsAt: new Date(start.getTime() + 5_400_000), pendingExpiresAt: new Date(Date.now() + 3_600_000), status: "PENDING" } });
  const sharedImage = await patientImageRequest(photoStudentHeaders, "?thumbnail=1");
  assert.equal(sharedImage.status, 200, "student with a shared appointment");
  await assertCleanPhoto(new Uint8Array(await sharedImage.arrayBuffer()), true);
  const slug = appointment.chatSlug;
  assert.match(slug, /^[0-9a-f]{12}$/);
  assert.match(pending.chatSlug, /^[0-9a-f]{12}$/);
  assert.notEqual(slug, pending.chatSlug, "each appointment has its own conversation identifier");
  let uniqueError: unknown;
  try { await db.appointment.update({ where: { id: pending.id }, data: { chatSlug: slug } }); }
  catch (error) { uniqueError = error; }
  assert.ok(uniqueError, "the database must reject duplicate conversation identifiers");
  let slugRetries = 0;
  assert.equal(await withChatSlugRetry(async () => { if (++slugRetries === 1) throw uniqueError; return true; }), true);
  assert.equal(slugRetries, 2, "the real Prisma collision shape must be retried");
  await assert.rejects(db.appointment.update({ where: { id: pending.id }, data: { chatSlug: "invalid-slug" } }));
  const input = (text: string) => ({ text, clientId: randomUUID() });
  const code = (expected: string) => (error: unknown) => error instanceof ChatError && error.code === expected;

  await assert.rejects(getChatPage(slug, outsider), code("NOT_FOUND"));
  await assert.rejects(sendChatMessage(pending.routeSlug, patient, input("Salut"), allow), code("NOT_FOUND"));
  await assert.rejects(getChatPage(pending.chatSlug, patient), code("NOT_FOUND"));
  await assert.rejects(getChatPage(slug, { id: student.id, role: "ADMIN" }), code("NOT_FOUND"));
  assert.equal((await listChatConversations(patient)).conversations.length, 1);
  assert.equal((await listChatConversations(patient)).conversations[0].slug, slug);
  assert.equal((await listChatConversations(patient, false, slug)).conversations.length, 0);
  assert.equal((await getChatPage(appointment.routeSlug, patient)).conversation.slug, slug, "legacy appointment links resolve to the canonical chat identifier");
  assert.equal((await getChatPage(slug, patient)).conversation.appointmentSlug, appointment.routeSlug);
  const firstInput = input("Bună ziua! Confirm programarea. ".repeat(100).trim());
  assert.ok(firstInput.text.length > 2000);
  const first = await sendChatMessage(slug, patient, firstInput, allow);
  assert.equal(first.text, firstInput.text);
  const repeated = await sendChatMessage(slug, patient, firstInput, async () => { throw new Error("Moderation must not run on a saved retry"); });
  assert.equal(first.id, repeated.id);
  await assert.rejects(sendChatMessage(slug, patient, { ...firstInput, text: "Alt mesaj" }, allow), code("IDEMPOTENCY_CONFLICT"));
  await assert.rejects(sendChatMessage(slug, patient, input("Mesaj simulat blocat"), block), code("MESSAGE_BLOCKED"));
  await assert.rejects(sendChatMessage(slug, patient, input("Mesaj cu serviciu indisponibil"), async () => { throw new ChatError("MODERATION_UNAVAILABLE", "Indisponibil", 503); }), code("MODERATION_UNAVAILABLE"));
  assert.equal(await db.chatMessage.count(), 1);
  assert.equal(await db.chatEmailBatch.count(), 1);
  assert.equal(await unreadChatCount(student), 1);
  assert.equal(await unreadChatCount(patient), 0);
  const studentChat = await getChatPage(slug, student);
  assert.equal(studentChat.counterpartHref, `/pacienti/${pp.profileSlug}`);
  const patientChat = await getChatPage(slug, patient);
  assert.equal(patientChat.counterpartHref, null, "an unpublished student profile has no link");
  assert.ok(!JSON.stringify(patientChat).includes(pp.profileSlug), "chat responses to patients omit private profile slugs");
  assert.ok(!JSON.stringify(await listChatConversations(student)).includes(pp.profileSlug), "inbox previews omit private profile slugs");
  const serialized = JSON.stringify(studentChat);
  for (const privateValue of [patient.email, student.email, patient.id, student.id, pp.id, sp.id]) assert.equal(serialized.includes(privateValue), false);
  await acknowledgeChatMessages(slug, patient, [first.id]);
  assert.equal((await db.chatMessage.findUniqueOrThrow({ where: { id: first.id } })).readAt, null);
  await assert.rejects(acknowledgeChatMessages(slug, outsider, [first.id]), code("NOT_FOUND"));
  await acknowledgeChatMessages(slug, student, [first.id]);
  assert.equal(await unreadChatCount(student), 0);
  let calls = 0;
  const received: { idempotencyKey: string; to: string; from: string; url: string }[] = [];
  const deliver = async (payload: typeof received[number]) => { calls++; received.push(payload); };
  const future = new Date(Date.now() + 185_000);
  await processChatEmails(deliver, future);
  assert.equal(calls, 0, "read messages must not generate email");
  const { POST: translate } = await import("../src/app/api/mesaje/[conversationSlug]/traduceri/route");
  const translateRequest = (cookie: string, messageId: string, language = "fr", origin = authOrigin) =>
    new Request(`${authOrigin}/api/mesaje/${slug}/traduceri`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie, origin },
      body: JSON.stringify({ messageId, language }),
    });
  const conversationParams = { params: Promise.resolve({ conversationSlug: slug }) };
  const studentCookie = accountCookies.get(student.id)!;
  const patientCookie = accountCookies.get(patient.id)!;
  const previousKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "test-only-mocked-translation";
  const provider = mock.method(globalThis, "fetch", async (_input: RequestInfo | URL, options?: RequestInit) => {
    const body = JSON.parse(String(options?.body));
    const input = JSON.parse(body.input[0].content);
    const isChat = input.text === firstInput.text;
    assert.deepEqual(body.text.format.schema.properties.translations.required, isChat ? ["fr"] : ["ro", "en", "fr"]);
    const translations = isChat
      ? { fr: "Bonjour ! Je confirme le rendez-vous. ".repeat(100).trim() }
      : { ro: "Descriere nouă", en: "New description", fr: "Nouvelle description" };
    return Response.json({
      status: "completed",
      output: [{ type: "message", content: [{
        type: "output_text",
        text: JSON.stringify({ sourceLanguage: "ro", translations }),
      }] }],
    });
  });
  try {
    assert.equal((await translate(translateRequest("", first.id), conversationParams)).status, 401);
    assert.equal((await translate(translateRequest(studentCookie, first.id, "fr", "https://example.invalid"), conversationParams)).status, 403);
    assert.equal((await translate(translateRequest(studentCookie, first.id, "de"), conversationParams)).status, 400);
    assert.equal((await translate(translateRequest(studentCookie, randomUUID()), conversationParams)).status, 404);
    assert.equal(provider.mock.callCount(), 0);
    assert.equal((await translate(translateRequest(patientCookie, first.id), conversationParams)).status, 404);
    for (let read = 0; read < 2; read++) {
      const response = await translate(translateRequest(studentCookie, first.id), conversationParams);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { translation: "Bonjour ! Je confirme le rendez-vous. ".repeat(100).trim(), language: "fr" });
    }
    assert.equal(provider.mock.callCount(), 1, "the recipient reuses a translation of the same version");
    assert.equal((await db.chatMessage.findUniqueOrThrow({ where: { id: first.id } })).text, firstInput.text);
    await db.chatMessage.update({ where: { id: first.id }, data: { text: "Mesaj redactat" } });
    assert.equal(await db.contentTranslation.count({ where: { chatMessageId: first.id } }), 0);
    await db.chatMessage.update({ where: { id: first.id }, data: { text: firstInput.text } });

    await db.chatMessage.update({ where: { id: first.id }, data: { text: "x".repeat(4001) } });
    assert.equal((await translate(translateRequest(studentCookie, first.id), conversationParams)).status, 413);
    assert.equal(provider.mock.callCount(), 1);
    await db.chatMessage.update({ where: { id: first.id }, data: { text: firstInput.text } });
    const { translationLimit } = await import("../src/lib/security/request-limit");
    // The second read was cached and consumed no quota.
    const attempts = await Promise.all(Array.from({ length: 10 }, () => translationLimit(student.id)));
    assert.equal(attempts.filter(Boolean).length, 1);
    assert.equal((await translate(translateRequest(studentCookie, first.id), conversationParams)).status, 429);
    assert.equal(provider.mock.callCount(), 1);
    assert.equal((await translate(translateRequest(patientCookie, first.id), conversationParams)).status, 404);
    assert.equal(await translationLimit(patient.id), null, "limits are per user");
    await db.requestLimit.updateMany({
      where: { expiresAt: { lt: new Date(Date.now() + 65_000) } }, data: { expiresAt: new Date(0) },
    });
    assert.equal((await translate(translateRequest(studentCookie, first.id), conversationParams)).status, 200);
    assert.equal(provider.mock.callCount(), 2);
    assert.equal((await translate(translateRequest(patientCookie, first.id), conversationParams)).status, 404, "senders cannot read cached translations");
    await db.requestLimit.updateMany({
      where: { expiresAt: { gt: new Date(Date.now() + 3600000) } }, data: { count: 100 },
    });
    assert.equal(await translationLimit(patient.id), "translation-day");

    const { POST: translateContent } = await import("../src/app/api/internal/content-translations/route");
    const { loadContentTranslations } = await import("../src/lib/translations/content");
    const workerRoute = `${authOrigin}/api/internal/content-translations`;
    assert.equal((await translateContent(new Request(workerRoute, { method: "POST" }))).status, 401);
    const bio = "Descriere nouă";
    await db.patientProfile.update({ where: { id: pp.id }, data: { bio } });
    await db.contentTranslation.deleteMany({ where: { patientProfileId: pp.id } });
    const review = await db.appointmentReview.create({ data: {
      appointmentId: appointment.id, authorUserId: patient.id, targetUserId: student.id, authorRole: "PATIENT",
      rating: 5, comment: "O recenzie pentru acest test",
    } });
    assert.equal(await db.contentTranslation.count({ where: { reviewId: review.id } }), 0, "blind reviews stay off the queue");
    await db.appointmentReview.update({ where: { id: review.id }, data: { publishedAt: new Date() } });
    assert.equal(await db.contentTranslation.count({ where: { reviewId: review.id } }), 1);
    const { GET: readAvatar } = await import("../src/app/api/review-avatars/[reviewId]/route");
    await db.studentProfile.update({ where: { id: sp.id }, data: { isPublished: true, publishedAt: new Date() } });
    for (const headers of [{}, photoPatientHeaders, photoStudentHeaders]) {
      const response = await readAvatar(new Request(authOrigin, { headers }), { params: Promise.resolve({ reviewId: review.id }) });
      assert.equal(response.status, 404, "a public review never exposes a patient photo");
      assert.equal(response.headers.get("cache-control"), "private, no-store");
    }
    const studentReview = await db.appointmentReview.create({ data: {
      appointmentId: appointment.id, authorUserId: student.id, targetUserId: patient.id, authorRole: "STUDENT",
      rating: 5, publishedAt: new Date(),
    } });
    const readStudentAvatar = (headers: HeadersInit) => readAvatar(new Request(authOrigin, { headers }), {
      params: Promise.resolve({ reviewId: studentReview.id }),
    });
    assert.equal((await readStudentAvatar({})).status, 404);
    const privateAvatar = await readStudentAvatar(photoPatientHeaders);
    assert.equal(privateAvatar.headers.get("cache-control"), "private, no-store");
    await assertCleanPhoto(new Uint8Array(await privateAvatar.arrayBuffer()), true);
    await db.studentProfile.update({ where: { id: sp.id }, data: { isPublished: false, publishedAt: null } });
    assert.equal((await readStudentAvatar(photoPatientHeaders)).status, 404, "withdrawn student photo");
    const source = { field: "patientProfileId" as const, id: pp.id, original: bio };
    assert.deepEqual((await loadContentTranslations([source], "fr")).map(({ text, pending }) => ({ text, pending })),
      [{ text: bio, pending: true }]);
    const response = await translateContent(new Request(workerRoute, {
      method: "POST", headers: { authorization: `Bearer ${process.env.CHAT_WORKER_SECRET}` },
    }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { translated: 2, failed: 0 });
    assert.ok((await db.contentTranslation.findFirstOrThrow({ where: { reviewId: review.id } })).result);
    await db.appointmentReview.delete({ where: { id: review.id } });
    assert.equal(await db.contentTranslation.count({ where: { reviewId: review.id } }), 0);
    assert.equal((await loadContentTranslations([source], "fr"))[0].text, "Nouvelle description");
    assert.equal((await loadContentTranslations([source], "en"))[0].text, "New description");
    assert.equal((await loadContentTranslations([source], "ro"))[0].translation, null);
    await db.patientProfile.update({ where: { id: pp.id }, data: { bio: null } });
    assert.equal(await db.contentTranslation.count({ where: { patientProfileId: pp.id } }), 0);
  } finally {
    provider.mock.restore();
    process.env.OPENAI_API_KEY = previousKey;
  }
  const second = await sendChatMessage(slug, patient, input("Mai am o întrebare despre programare."), allow);
  const secondRecord = await db.chatMessage.findUniqueOrThrow({ where: { id: second.id } });
  const secondBatch = secondRecord.emailBatchId!;
  const studentEligibleAt = secondRecord.createdAt.getTime() + 180_000;
  await processChatEmails(deliver, new Date(studentEligibleAt - 1));
  assert.equal(calls, 0, "the student must not be emailed before three minutes");
  await processChatEmails(async (payload) => { received.push(payload); throw new Error("simulated network failure"); }, new Date(studentEligibleAt));
  assert.equal(received[0]?.to, student.email, "the student becomes eligible at three minutes");
  const newDuringRetry = await sendChatMessage(slug, patient, input("Mulțumesc pentru ajutor."), allow);
  assert.notEqual((await db.chatMessage.findUniqueOrThrow({ where: { id: newDuringRetry.id } })).emailBatchId, secondBatch);
  const retryTime = new Date(future.getTime() + 65_000);
  await Promise.all([processChatEmails(deliver, retryTime), processChatEmails(deliver, retryTime)]);
  assert.equal(calls, 1, "concurrent workers must share a single lease");
  assert.deepEqual(received[0], received[1], "provider retries must use identical payloads and idempotency keys");
  await processChatEmails(deliver, new Date(retryTime.getTime() + 10 * 60_000));
  assert.equal(calls, 1, "cooldown must defer the next email batch");
  await processChatEmails(deliver, new Date(retryTime.getTime() + 16 * 60_000));
  assert.equal(calls, 2);
  assert.equal(JSON.stringify(chatEmailContent(received[0].url)).includes("Mai am o întrebare"), false);
  assert.equal(new URL(received[0].url).pathname, `/cont/mesaje/${slug}`);

  // A read first message must not make a newer unread message eligible too early.
  const olderIncoming = await sendChatMessage(slug, student, input("Mesaj anterior citit"), allow);
  const newerIncoming = await sendChatMessage(slug, student, input("Mesaj nou necitit"), allow);
  const newerRecord = await db.chatMessage.findUniqueOrThrow({ where: { id: newerIncoming.id } });
  const incomingBatch = newerRecord.emailBatchId!;
  await acknowledgeChatMessages(slug, patient, [olderIncoming.id]);
  await db.chatEmailBatch.update({ where: { id: incomingBatch }, data: { dueAt: new Date(0) } });
  assert.deepEqual(await getChatEmailQueueStatus(), { failedBatches: 0, overdueBatches: 1 });
  await db.chatEmailBatch.update({ where: { id: incomingBatch }, data: { leaseUntil: new Date(Date.now() + 60_000) } });
  assert.equal((await getChatEmailQueueStatus()).overdueBatches, 0, "leased work is not a stuck batch");
  await db.chatEmailBatch.update({ where: { id: incomingBatch }, data: { leaseUntil: null } });
  const beforeThreeMinutes = new Date(newerRecord.createdAt.getTime() + 180_000 - 1);
  await processChatEmails(deliver, beforeThreeMinutes);
  assert.equal(calls, 2, "an unread message younger than three minutes must not trigger an email");
  assert.equal((await db.chatEmailBatch.findUniqueOrThrow({ where: { id: incomingBatch } })).dueAt.getTime(), newerRecord.createdAt.getTime() + 180_000);
  await processChatEmails(deliver, new Date(newerRecord.createdAt.getTime() + 180_000));
  assert.equal(calls, 3, "an unread message becomes eligible at exactly three minutes");
  assert.equal(received.at(-1)?.to, patient.email, "the patient receives the same unread email");
  assert.deepEqual(await getChatEmailQueueStatus(), { failedBatches: 0, overdueBatches: 0 });
  await db.chatEmailBatch.update({ where: { id: incomingBatch }, data: { status: "FAILED", lastErrorCode: "RETRIES_EXHAUSTED" } });
  assert.deepEqual(await getChatEmailQueueStatus(), { failedBatches: 1, overdueBatches: 0 }, "exhausted batches remain visible even when no retry is due");
  await db.chatEmailBatch.update({ where: { id: incomingBatch }, data: { status: "SENT", lastErrorCode: null } });
  await db.chatMessage.deleteMany({ where: { id: { in: [olderIncoming.id, newerIncoming.id] } } });

  // A terminal transition during moderation must be rechecked before persistence.
  await assert.rejects(sendChatMessage(slug, patient, input("Mesaj întârziat"), async () => {
    await db!.appointment.update({ where: { id: appointment.id }, data: { status: "COMPLETED", completedAt: new Date(), statusChangedAt: new Date(Date.now() - 8 * 86_400_000) } });
    return allow();
  }), code("CHAT_CLOSED"));
  assert.equal((await listChatConversations(patient, true)).conversations.length, 1);
  assert.equal((await getChatPage(slug, patient)).conversation.canSend, false);
  assert.equal((await db.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).chatSlug, slug, "conversation identity remains stable after appointment state changes");
  assert.equal((await getChatPage(slug, patient)).messages.length, 3);
  await db.appointment.update({ where: { id: appointment.id }, data: { status: "CONFIRMED", completedAt: null, statusChangedAt: new Date() } });

  // Pagination and receipts remain scoped even when IDs from another conversation are supplied.
  const history = Array.from({ length: 53 }, (_, i) => ({ appointmentId: appointment.id, senderUserId: student.id, recipientUserId: patient.id, text: `Mesaj fictiv din istoric ${i + 1}`, clientId: randomUUID(), moderationVersion: "test-fixture", createdAt: new Date(Date.now() - (60 - i) * 60_000) }));
  await db.chatMessage.createMany({ data: history });
  const latest = await getChatPage(slug, patient);
  const reportMessage = latest.messages[0];
  await assert.rejects(reportMedicalChatMessage(slug, outsider, reportMessage.id), code("NOT_FOUND"));
  await assert.rejects(reportMedicalChatMessage(slug, patient, randomUUID()), code("NOT_FOUND"));
  await reportMedicalChatMessage(slug, patient, reportMessage.id);
  await reportMedicalChatMessage(slug, patient, reportMessage.id);
  assert.equal(await db.chatMedicalDataReport.count({ where: { messageId: reportMessage.id, reporterUserId: patient.id } }), 1);
  assert.equal(latest.messages.length, 50); assert.ok(latest.olderCursor);
  const older = await getChatPage(slug, patient, latest.olderCursor!);
  assert.equal(older.messages.length, 6);
  assert.equal(new Set([...latest.messages, ...older.messages].map((m) => m.id)).size, 56);
  await db.chatSendAttempt.createMany({ data: Array.from({ length: 20 }, () => ({ userId: patient.id })) });
  await assert.rejects(sendChatMessage(slug, patient, input("Prea multe încercări"), allow), code("RATE_LIMITED"));
  await db.chatSendAttempt.deleteMany();
  const { actOnAppointment } = await import("../src/lib/appointments/appointment-service");
  const { processAppointmentEmails } = await import("../src/lib/appointments/appointment-email-worker");
  for (const target of [appointment, pending]) {
    await actOnAppointment(target.routeSlug, patient, {
      action: "CANCEL",
      expectedVersion: target.version,
      reason: "Nu mai sunt disponibil la ora programată.",
      rating: null,
      comment: null,
    });
  }
  const cancellationEmails: Array<{ to: string; kind: string; url: string }> = [];
  const deliverCancellation = async ({ to, kind, url }: (typeof cancellationEmails)[number]) => {
    cancellationEmails.push({ to, kind, url });
    return "fake-resend-cancellation-email";
  };
  assert.equal((await processAppointmentEmails(deliverCancellation)).sent, 2);
  assert.equal((await processAppointmentEmails(deliverCancellation)).sent, 0, "cancellation emails are sent once");
  for (const email of cancellationEmails) {
    assert.deepEqual(email, {
      to: student.email,
      kind: "CANCELLED_BY_PATIENT",
      url: authOrigin + "/cont/programari",
    });
  }

  const { POST: dispatchEmails } = await import("../src/app/api/internal/chat-emails/route");
  const runWorker = async () => {
    const response = await dispatchEmails(new Request(`${authOrigin}/api/internal/chat-emails`, {
      method: "POST", headers: { authorization: `Bearer ${process.env.CHAT_WORKER_SECRET}` },
    }));
    assert.equal(response.status, 200);
    return response.json();
  };

  const { POST: updateAppointment } = await import("../src/app/api/programari/[appointmentSlug]/actiuni/route");
  const { DELETE: deleteAvailability } = await import("../src/app/api/disponibilitate-student/[slotId]/route");
  const cancelledDirectly = await db.appointment.create({ data: {
    ...appointmentData, routeSlug: "anulare-directa-test", status: "CONFIRMED", confirmedAt: new Date(),
    scheduledStartsAt: start, scheduledEndsAt: new Date(start.getTime() + 1_800_000),
  } });
  const calendarStart = new Date(start.getTime() + 86_400_000);
  const calendarSlot = await db.studentAvailabilitySlot.create({ data: {
    studentProfileId: sp.id, studentLocationId: location.id, originalStartsAt: calendarStart,
    startsAt: calendarStart, endsAt: new Date(calendarStart.getTime() + 4 * 3_600_000),
  } });
  const calendarOffering = await db.studentAvailabilitySlotOffering.create({ data: {
    slotId: calendarSlot.id, studentProfileId: sp.id, studentTreatmentId: st.id,
  } });
  const cancelledFromCalendar = await db.appointment.create({ data: {
    ...appointmentData, routeSlug: "anulare-calendar-test", status: "CONFIRMED", confirmedAt: new Date(),
    studentAvailabilitySlotId: calendarSlot.id, studentAvailabilitySlotOfferingId: calendarOffering.id,
    scheduledStartsAt: calendarStart, scheduledEndsAt: new Date(calendarStart.getTime() + 1_800_000),
  } });
  const reason = "Motiv fictiv de anulare pentru test.";
  const studentHeaders = {
    "content-type": "application/json", origin: authOrigin, cookie: accountCookies.get(student.id)!,
  };
  const directCancellation = await updateAppointment(new Request(`${authOrigin}/api/programari/${cancelledDirectly.routeSlug}/actiuni`, {
    method: "POST", headers: studentHeaders,
    body: JSON.stringify({ action: "CANCEL", expectedVersion: cancelledDirectly.version, reason }),
  }), { params: Promise.resolve({ appointmentSlug: cancelledDirectly.routeSlug }) });
  assert.equal(directCancellation.status, 200);
  const calendarCancellation = await deleteAvailability(new Request(`${authOrigin}/api/disponibilitate-student/${calendarSlot.id}`, {
    method: "DELETE", headers: studentHeaders,
    body: JSON.stringify({ scope: "OCCURRENCE", expectedVersion: calendarSlot.version, appointmentReason: reason }),
  }), { params: Promise.resolve({ slotId: calendarSlot.id }) });
  assert.equal(calendarCancellation.status, 200);

  const cancelledIds = [cancelledDirectly.id, cancelledFromCalendar.id];
  const fetchCancellation = mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "https://api.resend.com/emails");
    const body = JSON.parse(String(options.body));
    assert.equal(body.to, patient.email);
    assert.equal(body.subject, "Studentul a anulat programarea ta pe Universident");
    for (const content of [body.text, body.html]) {
      assert.ok(content.includes(authOrigin + "/cont/programari"));
      assert.ok(!content.includes(reason));
    }
    return Response.json({ id: "fake-resend-student-cancellation-email" });
  });
  try {
    assert.equal((await runWorker()).sent, 2);
    assert.equal((await runWorker()).sent, 0, "student cancellation emails must not send twice");
    assert.equal(fetchCancellation.mock.callCount(), cancelledIds.length);
    assert.equal(await db.appointmentEmail.count({ where: {
      appointmentId: { in: cancelledIds }, kind: "CANCELLED_BY_STUDENT", status: "SENT",
    } }), cancelledIds.length);
  } finally {
    fetchCancellation.mock.restore();
  }

  const { POST: bookAppointment } = await import("../src/app/api/studenti/[studentSlug]/programari/route");
  await db.studentProfile.update({ where: { id: sp.id }, data: { isPublished: true, publishedAt: new Date() } });
  assert.equal((await imageRequest()).status, 200);
  await assertCleanPhoto(new Uint8Array(await (await imageRequest({}, "")).arrayBuffer()));
  await assertCleanPhoto(new Uint8Array(await (await imageRequest()).arrayBuffer()), true);
  assert.equal((await imageRequest({ "if-none-match": ownImage.headers.get("etag")! })).status, 304);
  const studentSlug = sp.publicSlug!;
  const requestInput = {
    slotId: slot.id,
    offeringId: offering.id,
    startsAt: start.toISOString(),
    idempotencyKey: randomUUID(),
    patientNote: "Notă fictivă pentru student",
    dateOfBirth: null as string | null,
  };
  const appointmentRequest = (input: typeof requestInput) =>
    bookAppointment(new Request(`${authOrigin}/api/studenti/${studentSlug}/programari`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: authOrigin, cookie: accountCookies.get(patient.id)! },
      body: JSON.stringify(input),
    }), { params: Promise.resolve({ studentSlug }) });

  await db.patientProfile.update({ where: { id: pp.id }, data: { dateOfBirth: null } });
  for (const dateOfBirth of [null, "1990-01-01"]) {
    const response = await appointmentRequest({ ...requestInput, dateOfBirth });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, "PROFILE_REQUIRED");
  }
  assert.equal((await db.patientProfile.findUniqueOrThrow({ where: { id: pp.id } })).dateOfBirth, null);
  const { PUT: savePatientProfile } = await import("../src/app/api/profil-pacient/route");
  const savedProfile = await savePatientProfile(new Request(`${authOrigin}/api/profil-pacient`, {
    method: "PUT",
    headers: { "content-type": "application/json", origin: authOrigin, cookie: accountCookies.get(patient.id)! },
    body: JSON.stringify({ dateOfBirth: "1990-01-01" }),
  }));
  assert.equal(savedProfile.status, 200);

  const submitRequest = async (input: typeof requestInput) => {
    const response = await appointmentRequest(input);
    const body = await response.json();
    assert.equal(response.status, 201, JSON.stringify(body));
    return body.appointment.routeSlug as string;
  };
  const routeSlug = await submitRequest(requestInput);
  assert.equal(await submitRequest(requestInput), routeSlug);
  const request = await db.appointment.findUniqueOrThrow({ where: { routeSlug } });
  assert.equal(request.status, "PENDING");
  const email = await db.appointmentEmail.findUniqueOrThrow({
    where: { appointmentId_kind: { appointmentId: request.id, kind: "REQUEST_CREATED" } },
  });
  const fetchResend = mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(new Headers(options.headers).get("Idempotency-Key"), `universident-appointment/${email.id}`);
    const body = JSON.parse(String(options.body));
    assert.equal(body.to, student.email);
    assert.equal(body.subject, "Ai primit o cerere nouă de programare pe Universident");
    for (const content of [body.text, body.html]) {
      assert.ok(content.includes(authOrigin + "/cont/programari"));
      for (const privateValue of [patient.name, patient.email, treatment.name, requestInput.patientNote]) {
        assert.ok(!content.includes(privateValue));
      }
    }
    return Response.json({ id: "fake-resend-request-email" });
  });
  try {
    assert.equal((await runWorker()).sent, 1);
    assert.equal((await runWorker()).sent, 0, "booking retries must not send duplicate emails");
    assert.equal(fetchResend.mock.callCount(), 1);

    const expiringSlug = await submitRequest({
      ...requestInput,
      startsAt: new Date(start.getTime() + 30 * 60_000).toISOString(),
      idempotencyKey: randomUUID(),
    });
    const expiring = await db.appointment.findUniqueOrThrow({
      where: { routeSlug: expiringSlug }, select: { id: true, pendingExpiresAt: true },
    });
    assert.ok(expiring.pendingExpiresAt);
    assert.equal((await processAppointmentEmails(undefined, expiring.pendingExpiresAt)).sent, 0);
    const skipped = await db.appointmentEmail.findUniqueOrThrow({
      where: { appointmentId_kind: { appointmentId: expiring.id, kind: "REQUEST_CREATED" } },
    });
    assert.equal(skipped.status, "SKIPPED");
    assert.equal(fetchResend.mock.callCount(), 1, "expired requests must not reach Resend");
  } finally {
    fetchResend.mock.restore();
  }

  for (const [index, offset] of [0, 1].entries()) {
    const startsAt = start.getTime() + (6 + index) * 1_800_000;
    const target = await db.appointment.create({ data: {
      ...appointmentData, routeSlug: `prag-anulare-${index}`, status: "CONFIRMED", confirmedAt: new Date(),
      scheduledStartsAt: new Date(startsAt), scheduledEndsAt: new Date(startsAt + 1_800_000),
    } });
    const cancel = (actor: typeof patient) => actOnAppointment(target.routeSlug, actor, {
      action: "CANCEL", expectedVersion: target.version, reason: null, rating: null, comment: null,
    });
    await assert.rejects(cancel(outsider), { code: "APPOINTMENT_NOT_FOUND" });
    mock.timers.enable({ apis: ["Date"], now: startsAt });
    try {
      await assert.rejects(cancel(patient), { code: "ALREADY_STARTED" });
      mock.timers.setTime(startsAt - 7_200_000 + offset);
      await cancel(patient);
      const saved: { isLateCancellation: boolean } = await db.appointment.findUniqueOrThrow({
        where: { id: target.id }, select: { isLateCancellation: true },
      });
      assert.equal(saved.isLateCancellation, offset === 1);
    } finally {
      mock.timers.reset();
    }
  }
  const { checkEmailChange } = await import("./fixtures/security-checks");
  await checkEmailChange(outsider, testPassword);
  console.log("PASS: isolated database tests — access, moderation, translations, idempotency, read receipts, privacy, chat email delivery, appointment request and cancellation emails, closure and pagination.");
  if (process.env.CHAT_KEEP_TEST_DB === "1") {
    const config = Object.fromEntries(["DATABASE_URL", "BETTER_AUTH_URL", "BETTER_AUTH_SECRET", "CHAT_WORKER_SECRET", "RESEND_API_KEY", "EMAIL_FROM", "OPENAI_API_KEY"].map((key) => [key, process.env[key] ?? ""]));
    config.CHAT_TEST_PASSWORD = testPassword;
    await writeFile(".env.chat-test", Object.entries(config).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join("\n") + "\n", { mode: 0o600 });
    console.log("Test database retained. Local credentials saved to .env.chat-test.");
    preserve = true;
  }
} finally {
  await db?.$disconnect();
  if (!preserve) {
    await admin.query(`DROP DATABASE "${databaseName}" WITH (FORCE)`);
    console.log("Temporary test database removed.");
  }
  await admin.end();
}
