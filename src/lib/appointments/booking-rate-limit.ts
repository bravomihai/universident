import { UserRateLimiter } from "@/lib/api/user-rate-limit";

export const BOOKING_RATE_LIMIT_MAX_REQUESTS = 10;
export const BOOKING_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
export class BookingUserRateLimiter extends UserRateLimiter {
  constructor() {
    super(BOOKING_RATE_LIMIT_MAX_REQUESTS, BOOKING_RATE_LIMIT_WINDOW_MS);
  }
}

const globalForBookingRateLimit = globalThis as unknown as {
  bookingUserRateLimiter?: BookingUserRateLimiter;
};

export const bookingUserRateLimiter =
  globalForBookingRateLimit.bookingUserRateLimiter ?? new BookingUserRateLimiter();

if (process.env.NODE_ENV !== "production") {
  globalForBookingRateLimit.bookingUserRateLimiter = bookingUserRateLimiter;
}
