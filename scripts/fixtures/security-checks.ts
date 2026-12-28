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
