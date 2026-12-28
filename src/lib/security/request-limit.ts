import "server-only";
import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { trustedPublicClientIp } from "./public-request-limit";

type Limit = { scope: string; identity: string; maximum: number; seconds: number };

// Counters start on first use. PostgreSQL serializes increments even across processes.
export async function consumeLimits(limits: readonly Limit[]) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("Missing rate limiter configuration");
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`
      DELETE FROM request_limit WHERE key IN (
        SELECT key FROM request_limit WHERE "expiresAt" <= now()
        ORDER BY "expiresAt" LIMIT 32 FOR UPDATE SKIP LOCKED
      )`;
    for (const { scope, identity, maximum, seconds } of limits) {
      const key = createHmac("sha256", secret).update(JSON.stringify([scope, identity])).digest("hex");
      const accepted = await tx.$executeRaw`
        INSERT INTO request_limit AS current_limit (key, count, "expiresAt")
        VALUES (${key}, 1, now() + ${seconds} * interval '1 second')
        ON CONFLICT (key) DO UPDATE SET
          count = CASE WHEN current_limit."expiresAt" <= now() THEN 1 ELSE current_limit.count + 1 END,
          "expiresAt" = CASE WHEN current_limit."expiresAt" <= now() THEN excluded."expiresAt" ELSE current_limit."expiresAt" END
        WHERE current_limit."expiresAt" <= now() OR current_limit.count < ${maximum}`;
      // Keep preceding attempt counts, e.g. IP attempts even when a recipient is saturated.
      if (!accepted) return scope;
    }
    return null;
  });
}

export async function emailLimited(purpose: "reset" | "verification", email: string, headers: Headers) {
  const ip = trustedPublicClientIp(headers, "x-real-ip") ?? "unknown";
  return consumeLimits([
    { scope: purpose + "-ip", identity: ip, maximum: 3, seconds: 600 },
    { scope: purpose + "-email", identity: email.trim().toLowerCase(), maximum: 3, seconds: 600 },
  ]);
}

export function translationLimit(userId: string) {
  return consumeLimits([
    { scope: "translation-minute", identity: userId, maximum: 10, seconds: 60 },
    { scope: "translation-day", identity: userId, maximum: 100, seconds: 86_400 },
  ]);
}
