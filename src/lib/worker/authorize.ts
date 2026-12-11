import { timingSafeEqual } from "node:crypto";

export function isAuthorizedWorker(request: Request) {
  const secret = process.env.CHAT_WORKER_SECRET;
  if (!secret || secret.length < 32) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}
