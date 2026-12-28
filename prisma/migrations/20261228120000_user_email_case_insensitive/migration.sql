-- Retain user_email_key for Prisma's exact-match unique selector. Refuse
-- collisions without merging accounts or including email values in the error.
BEGIN;
LOCK TABLE "user" IN SHARE MODE;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "user" GROUP BY lower("email") HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Case-insensitive email collisions require manual review';
  END IF;
END $$;
CREATE UNIQUE INDEX "user_email_lower_key" ON "user" (lower("email"));
COMMIT;
