CREATE TABLE "request_limit" (
  "key" CHAR(64) PRIMARY KEY,
  "count" INTEGER NOT NULL,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL
);
CREATE INDEX "request_limit_expiresAt_idx" ON "request_limit" ("expiresAt");
