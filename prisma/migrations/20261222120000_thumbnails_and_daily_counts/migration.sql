ALTER TABLE "student_profile_image" ADD COLUMN "thumbnail" BYTEA;

CREATE TABLE "daily_count" (
  "day" DATE NOT NULL,
  "metric" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("day", "metric")
);

-- Count committed patient sign-ups once, including accounts later deleted.
CREATE FUNCTION count_patient_signup() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "daily_count" ("day", "metric", "count")
  VALUES ((NEW."signupPolicyConfirmedAt" AT TIME ZONE 'Europe/Bucharest')::date, 'patientSignup', 1)
  ON CONFLICT ("day", "metric") DO UPDATE SET "count" = "daily_count"."count" + 1;
  RETURN NEW;
END;
$$;

CREATE TRIGGER patient_signup_count AFTER INSERT ON "user"
FOR EACH ROW WHEN (NEW."role" = 'PATIENT' AND NEW."signupPolicyConfirmedAt" IS NOT NULL)
EXECUTE FUNCTION count_patient_signup();
