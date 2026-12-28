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

const breachedFixture = "synthetic breach fixture for checking";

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
    ["a".repeat(8), "PASSWORD_TOO_SHORT"],
    ["a".repeat(16), "PASSWORD_COMPROMISED"],
    [breachedFixture, "PASSWORD_COMPROMISED"],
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
