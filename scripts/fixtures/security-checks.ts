import { createHash, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { mock } from "node:test";

export async function checkEmailLimits(verified: string, unverified: string) {
  const { auth } = await import("../../src/lib/auth");
  const { POST: reset } = await import("../../src/app/api/password-reset/request/route");
  const { POST: resend } = await import("../../src/app/api/email-verification/resend/route");
  const { options } = await auth.$context;
  const deliveries = [
    mock.method(options.emailAndPassword!, "sendResetPassword", async () => {}),
    mock.method(options.emailVerification!, "sendVerificationEmail", async () => {}),
  ];
  try {
    for (const [index, send] of [reset, resend].entries()) {
      const email = index ? unverified : verified;
      const request = async (address: string, ip: number) => {
        const response = await send(new Request("http://localhost:3100/", {
          method: "POST",
          headers: { origin: "http://localhost:3100", "content-type": "application/json", "x-real-ip": `192.0.2.${ip}` },
          body: JSON.stringify({ email: address }),
        }));
        assert.equal(response.status, 200);
        return response.text();
      };
      const generic = await request("absent@example.invalid", 101);
      for (let i = 0; i < 4; i++) {
        assert.equal(await request(i === 3 ? email.toUpperCase() : email, 102 + i), generic);
      }
      assert.equal(deliveries[index].mock.callCount(), 3, "recipient limit across IPs and case variants");
      for (let i = 0; i < 3; i++) assert.equal(await request(`absent${i}@example.invalid`, 110), generic);
      assert.equal(await request(index ? "patient-signup@example.invalid" : "outsider@example.invalid", 110), generic);
      assert.equal(deliveries[index].mock.callCount(), 3, "IP limit across recipients");
    }
  } finally {
    for (const delivery of deliveries) delivery.mock.restore();
  }
}

export function mockBreachService() {
  return mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    assert.match(url, /^https:\/\/api\.pwnedpasswords\.com\/range\/[A-F0-9]{5}$/);
    assert.equal(new Headers(init?.headers).get("add-padding"), "true");
    assert.ok(!init?.body);
    const digest = createHash("sha1").update(breachedFixture).digest("hex").toUpperCase();
    const hit = url.endsWith(digest.slice(0, 5));
    return new Response(hit ? digest.slice(5) + ":10" : "0".repeat(35) + ":0");
  });
}

export const breachedFixture = "synthetic breach fixture for checking!";

export async function checkPasswordPolicy(userId: string, cookie: string, currentPassword: string) {
  const { auth } = await import("../../src/lib/auth");
  const { POST: post } = await import("../../src/app/api/auth/[...all]/route");
  const { POST: reset } = await import("../../src/app/api/password-reset/confirm/route");
  const origin = "http://localhost:3100";
  const token = randomUUID();
  await (await auth.$context).internalAdapter.createVerificationValue({
    identifier: "reset-password:" + token, value: userId, expiresAt: new Date(Date.now() + 60_000),
  });
  const send = (path: string, body: object, session = "") => {
    const request = new Request(origin + path, {
      method: "POST", headers: { origin, cookie: session, "content-type": "application/json", "x-real-ip": "198.51.100.89" },
      body: JSON.stringify(body),
    });
    return path === "/api/password-reset/confirm" ? reset(request) : post(request);
  };
  for (const [password, code] of [
    ["abcdefgh!", "PASSWORD_TOO_SHORT"],
    ["abcdefghij", "PASSWORD_SPECIAL_REQUIRED"],
    ["abc!".repeat(3), "PASSWORD_TOO_COMMON"],
  ]) {
    for (const response of [
      await send("/api/auth/sign-up/email", { email: "policy@example.invalid", name: "Fixture", password }),
      await send("/api/auth/change-password", { currentPassword, newPassword: password }, cookie),
      await send("/api/password-reset/confirm", { newPassword: password, token }),
    ]) {
      assert.equal(response.status, 400);
      assert.equal((await response.json()).code, code);
    }
  }
}

export async function checkBreachAdvice(userId: string, cookie: string, currentPassword: string) {
  const { auth } = await import("../../src/lib/auth");
  const { POST: post } = await import("../../src/app/api/auth/[...all]/route");
  const { POST: reset } = await import("../../src/app/api/password-reset/confirm/route");
  const origin = "http://localhost:3100";
  const request = (path: string, body: object) => new Request(origin + path, {
    method: "POST",
    headers: { origin, cookie, "content-type": "application/json", "x-real-ip": "198.51.100.90" },
    body: JSON.stringify(body),
  });
  const change = (currentPassword: string, newPassword: string) =>
    post(request("/api/auth/change-password", { currentPassword, newPassword }));
  const changed = await change(currentPassword, breachedFixture);
  assert.equal(changed.status, 200);
  assert.equal(changed.headers.get("x-password-breach"), "1");
  const unavailable = mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  try {
    const restored = await change(breachedFixture, currentPassword);
    assert.equal(unavailable.mock.callCount(), 1);
    assert.equal(restored.status, 200);
    assert.equal(restored.headers.has("x-password-breach"), false);
  } finally {
    unavailable.mock.restore();
  }

  const token = randomUUID();
  await (await auth.$context).internalAdapter.createVerificationValue({
    identifier: "reset-password:" + token, value: userId, expiresAt: new Date(Date.now() + 60_000),
  });
  const result = await reset(request("/api/password-reset/confirm", { newPassword: breachedFixture, token }));
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("x-password-breach"), "1");
}

export async function checkDuplicateSignup(user: { id: string; email: string }, original: string) {
  const { prisma } = await import("../../src/lib/prisma");
  const { POST } = await import("../../src/app/api/auth/[...all]/route");
  const { policyConfirmations, signUpTermsHeader, signUpPolicyHeader } = await import("../../src/lib/account/policy-confirmations");
  const origin = "http://localhost:3100";
  const signupPassword = randomUUID();
  const post = (path: string, email: string, password: string) => POST(new Request(origin + "/api/auth/" + path, {
    method: "POST",
    headers: {
      "content-type": "application/json", origin, "x-real-ip": "198.51.100.45",
      [signUpTermsHeader]: policyConfirmations.terms.version,
      [signUpPolicyHeader]: policyConfirmations.patientPrivacy.version,
    },
    body: JSON.stringify({ email, password, name: "Fixture" }),
  }));
  const counts = async () => [await prisma.user.count(), await prisma.account.count(), await prisma.session.count()];
  const credential = () => prisma.account.findFirstOrThrow({
    where: { userId: user.id, providerId: "credential" }, select: { password: true },
  });
  const before = await counts();
  const account = await credential();
  for (const address of [user.email, user.email.toUpperCase()]) {
    const response = await post("sign-up/email", address, signupPassword);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.token, null);
    assert.ok(body.user.id && body.user.id !== user.id);
    assert.deepEqual(await counts(), before);
    assert.ok((await credential()).password === account.password);
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).emailVerified, true);
  }
  assert.equal((await post("sign-in/email", user.email, signupPassword)).status, 401);
  assert.equal((await post("sign-in/email", user.email, original)).status, 200);
  await assert.rejects(prisma.user.create({
    data: { id: randomUUID(), role: "PATIENT", email: user.email.toUpperCase(), name: "Fixture" },
  }), { code: "P2002" }, "PostgreSQL must reject case variants independently of the auth handler");
}

export async function checkEmailChange(user: { id: string; email: string }, password: string) {
  const { prisma } = await import("../../src/lib/prisma");
  const { auth } = await import("../../src/lib/auth");
  const { GET, POST } = await import("../../src/app/api/auth/[...all]/route");
  const { POST: change } = await import("../../src/app/api/account/email/route");
  const origin = "http://localhost:3100";
  const headers = { origin, "content-type": "application/json", "x-real-ip": "198.51.100.91" };
  const signIn = await POST(new Request(origin + "/api/auth/sign-in/email", {
    method: "POST", headers, body: JSON.stringify({ email: user.email, password }),
  }));
  assert.equal(signIn.status, 200);
  const cookie = signIn.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const newEmail = "updated@example.invalid";
  const send = (currentPassword: string, from = origin, session = cookie) => change(new Request(origin + "/api/account/email", {
    method: "POST", headers: { ...headers, origin: from, cookie: session },
    body: JSON.stringify({ newEmail, currentPassword }),
  }));
  const ctx = await auth.$context;
  const reset = "reset-password:" + randomUUID();
  await ctx.internalAdapter.createVerificationValue({ identifier: reset, value: user.id, expiresAt: new Date(Date.now() + 60_000) });
  let link = "";
  const mail = mock.method(ctx.options.emailVerification!, "sendVerificationEmail", async ({ url }: { url: string }) => {
    link = url;
  });
  const sessionCount = () => prisma.session.count({ where: { userId: user.id } });
  try {
    assert.equal((await send(password, origin, "")).status, 401);
    assert.equal((await send(password, "https://example.invalid")).status, 403);
    assert.equal((await send(password + "-wrong")).status, 400);
    assert.ok(!link);
    assert.equal((await send(password)).status, 200);
    assert.ok(link.startsWith(origin + "/api/auth/verify-email?"));
    assert.ok(await sessionCount() >= 2);
    assert.ok((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).email === user.email);
    const verified = await GET(new Request(link, { headers: { cookie } }));
    assert.ok([200, 302].includes(verified.status));
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.ok(updated.email === newEmail && updated.emailVerified);
    assert.deepEqual({
      sessions: await sessionCount(), resetStillValid: !!await ctx.internalAdapter.findVerificationValue(reset),
    }, { sessions: 0, resetStillValid: false });
    assert.ok(!await auth.api.getSession({ headers: new Headers({ cookie }) }));
  } finally {
    mail.mock.restore();
  }
}
