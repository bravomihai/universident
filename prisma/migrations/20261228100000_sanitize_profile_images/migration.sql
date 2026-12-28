-- Default to untrusted, including uploads made before this release.
ALTER TABLE "patient_profile_image"
  ADD COLUMN "thumbnail" BYTEA,
  ADD COLUMN "sanitizationVersion" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "student_profile_image"
  ADD COLUMN "sanitizationVersion" INTEGER NOT NULL DEFAULT 0;
