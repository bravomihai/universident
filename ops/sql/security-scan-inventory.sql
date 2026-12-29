-- Operator review only. Keep even IDs and fingerprints in restricted storage.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL statement_timeout = '30s';

-- Domain matches are candidates only. They are never a deletion criterion.
SELECT u.id, u.role, u."emailVerified", u."createdAt",
       p.id AS patient_profile, s.id AS student_profile
FROM "user" u
LEFT JOIN patient_profile p ON p."userId" = u.id
LEFT JOIN student_profile s ON s."userId" = u.id
WHERE lower(u.email) LIKE '%@example.invalid'
ORDER BY u."createdAt", u.id;

-- Check the review and both participants against the scan notes independently.
-- Do not presume either participant uses the candidate domain.
SELECT r.id AS review_id, r."appointmentId", r."authorUserId" AS patient_id,
       r."targetUserId" AS student_id, r."publishedAt", r."updatedAt",
       s."isPublished", encode(sha256(convert_to(r.comment, 'UTF8')), 'hex') AS review_hash,
       (SELECT count(*) FROM content_translation WHERE "reviewId" = r.id) AS translations,
       i.id AS photo_id, i."updatedAt" AS photo_updated, i."byteSize",
       encode(sha256(i.data), 'hex') AS photo_hash
FROM appointment_review r
JOIN appointment a ON a.id = r."appointmentId"
JOIN patient_profile p ON p.id = a."patientProfileId" AND p."userId" = r."authorUserId"
JOIN student_profile s ON s.id = a."studentProfileId" AND s."userId" = r."targetUserId"
LEFT JOIN patient_profile_image i ON i."patientProfileId" = p.id
WHERE r."authorRole" = 'PATIENT' AND r.rating = 5 AND r."publishedAt" IS NOT NULL
  AND strpos(r.comment, 'xq106short') > 0
ORDER BY r.id;

-- Include all conversations of the exact pair, across appointments. Confirm each
-- message against scan times and known test content before allowing its removal.
SELECT r.id AS review_id, m.id AS message_id, m."appointmentId", m."createdAt",
       m."senderUserId", m."recipientUserId", encode(sha256(convert_to(m.text, 'UTF8')), 'hex') AS message_hash,
       b.status AS email_status,
       (SELECT count(*) FROM chat_medical_data_report WHERE "messageId" = m.id) AS reports,
       (SELECT count(*) FROM content_translation WHERE "chatMessageId" = m.id) AS translations
FROM appointment_review r
JOIN appointment anchor ON anchor.id = r."appointmentId"
JOIN patient_profile p ON p.id = anchor."patientProfileId" AND p."userId" = r."authorUserId"
JOIN student_profile s ON s.id = anchor."studentProfileId" AND s."userId" = r."targetUserId"
JOIN appointment a ON a."patientProfileId" = p.id AND a."studentProfileId" = s.id
JOIN chat_message m ON m."appointmentId" = a.id
LEFT JOIN chat_email_batch b ON b.id = m."emailBatchId"
WHERE r."authorRole" = 'PATIENT' AND r.rating = 5 AND r."publishedAt" IS NOT NULL
  AND strpos(r.comment, 'xq106short') > 0
  AND ((m."senderUserId" = p."userId" AND m."recipientUserId" = s."userId")
    OR (m."senderUserId" = s."userId" AND m."recipientUserId" = p."userId"))
ORDER BY r.id, m."createdAt", m.id;
ROLLBACK;
