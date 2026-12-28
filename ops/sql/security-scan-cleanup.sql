-- REVIEW ONLY. Stop app and workers first. Use psql -X -v ON_ERROR_STOP=1.
-- Populate a private copy from the reviewed inventory. No account deletion.
-- Deleted content translations cascade. Reports and active email batches block removal.
BEGIN;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';
CREATE TEMP TABLE approved_scan (
  patient_id text NOT NULL, student_id text NOT NULL CHECK (student_id <> patient_id),
  review_id text PRIMARY KEY, review_hash text NOT NULL,
  photo_id text, photo_hash text, photo_updated timestamptz,
  CHECK (num_nonnulls(photo_id, photo_hash, photo_updated) IN (0, 3))
) ON COMMIT DROP;
CREATE TEMP TABLE approved_messages (
  message_id text PRIMARY KEY, appointment_id text NOT NULL, message_hash text NOT NULL
) ON COMMIT DROP;

-- Supply exactly one review. Use three NULLs to preserve the photo.
-- INSERT INTO pg_temp.approved_scan VALUES
--   ('patient-id', 'student-id', 'review-id', 'review-hash', 'photo-id', 'photo-hash', 'photo-timestamp');
-- Repeat only for independently verified messages.
-- INSERT INTO pg_temp.approved_messages VALUES ('message-id', 'appointment-id', 'message-hash');

DO $$
DECLARE
  approved pg_temp.approved_scan%ROWTYPE;
  affected bigint;
BEGIN
  SELECT * INTO STRICT approved FROM pg_temp.approved_scan;
  LOCK TABLE "user", patient_profile, student_profile, appointment, appointment_review,
    patient_profile_image, chat_message, chat_medical_data_report, chat_email_batch,
    content_translation IN SHARE ROW EXCLUSIVE MODE;

  DELETE FROM appointment_review r
  USING appointment a, patient_profile p, student_profile s, "user" pu, "user" su
  WHERE r.id = approved.review_id AND r."appointmentId" = a.id
    AND p.id = a."patientProfileId" AND s.id = a."studentProfileId"
    AND pu.id = p."userId" AND pu.id = approved.patient_id AND pu.role = 'PATIENT'
    AND su.id = s."userId" AND su.id = approved.student_id AND su.role = 'STUDENT'
    AND r."authorUserId" = pu.id AND r."targetUserId" = su.id
    AND r."authorRole" = 'PATIENT' AND r.rating = 5 AND r."publishedAt" IS NOT NULL
    AND strpos(r.comment, 'xq106short') > 0
    AND encode(sha256(convert_to(r.comment, 'UTF8')), 'hex') = approved.review_hash;
  IF NOT FOUND THEN RAISE EXCEPTION 'Review or participant mismatch'; END IF;

  IF approved.photo_id IS NOT NULL THEN
    DELETE FROM patient_profile_image i USING patient_profile p
    WHERE i.id = approved.photo_id AND i."patientProfileId" = p.id
      AND p."userId" = approved.patient_id AND i."updatedAt" = approved.photo_updated
      AND encode(sha256(i.data), 'hex') = approved.photo_hash;
    IF NOT FOUND THEN RAISE EXCEPTION 'Photo mismatch'; END IF;
  END IF;

  DELETE FROM chat_message m
  USING pg_temp.approved_messages ok, appointment a, patient_profile p, student_profile s
  WHERE m.id = ok.message_id AND a.id = ok.appointment_id AND m."appointmentId" = a.id
    AND p.id = a."patientProfileId" AND p."userId" = approved.patient_id
    AND s.id = a."studentProfileId" AND s."userId" = approved.student_id
    AND ((m."senderUserId" = p."userId" AND m."recipientUserId" = s."userId")
      OR (m."senderUserId" = s."userId" AND m."recipientUserId" = p."userId"))
    AND encode(sha256(convert_to(m.text, 'UTF8')), 'hex') = ok.message_hash
    AND NOT EXISTS (SELECT FROM chat_medical_data_report WHERE "messageId" = m.id)
    AND (m."emailBatchId" IS NULL OR EXISTS (
      SELECT FROM chat_email_batch b WHERE b.id = m."emailBatchId" AND b.status IN ('SENT', 'SKIPPED')
    ));
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> (SELECT count(*) FROM pg_temp.approved_messages) THEN
    RAISE EXCEPTION 'Message mismatch, reported message or unsettled email batch';
  END IF;
  RAISE NOTICE 'Matched one review, % photo(s), % message(s)', (approved.photo_id IS NOT NULL)::int, affected;
END $$;
-- Only after separate approval and a successful rehearsal, change this last
-- statement to COMMIT in the reviewed private copy. Never commit that copy to Git.
ROLLBACK;
