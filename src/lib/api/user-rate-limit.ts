const MAX_TRACKED_USERS = 10_000;

export class UserRateLimiter {
  private readonly requests = new Map<string, number[]>();

  constructor(private readonly maxRequests: number, private readonly windowMs: number) {}

  consume(userId: string, now = Date.now()) {
    const cutoff = now - this.windowMs;
    const recent = (this.requests.get(userId) ?? []).filter((timestamp) => timestamp > cutoff);
    if (recent.length >= this.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((recent[0] + this.windowMs - now) / 1000));
      this.requests.set(userId, recent);
      return { allowed: false, retryAfterSeconds } as const;
    }
    recent.push(now);
    this.requests.delete(userId);
    this.requests.set(userId, recent);
    if (this.requests.size > MAX_TRACKED_USERS) {
      const oldest = this.requests.keys().next().value;
      if (typeof oldest === "string") this.requests.delete(oldest);
    }
    return { allowed: true, retryAfterSeconds: 0 } as const;
  }
}
