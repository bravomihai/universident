CREATE TABLE "content_translation" (
    "id" TEXT PRIMARY KEY,
    "sourceHash" VARCHAR(64) NOT NULL,
    "studentProfileId" TEXT REFERENCES "student_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "patientProfileId" TEXT REFERENCES "patient_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "studentTreatmentId" TEXT REFERENCES "student_treatment"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "reviewId" TEXT REFERENCES "appointment_review"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "chatMessageId" TEXT REFERENCES "chat_message"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "targetLanguage" VARCHAR(2),
    "result" JSONB,
    "dueAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "leaseToken" TEXT,
    "leaseUntil" TIMESTAMPTZ(3),
    CONSTRAINT "content_translation_source_check" CHECK (
        num_nonnulls("studentProfileId", "patientProfileId", "studentTreatmentId", "reviewId", "chatMessageId") = 1
        AND (("chatMessageId" IS NULL AND "targetLanguage" IS NULL)
            OR ("chatMessageId" IS NOT NULL AND "targetLanguage" IS NOT NULL AND "targetLanguage" IN ('ro', 'en', 'fr')))
    )
);

CREATE INDEX "content_translation_studentProfileId_idx" ON "content_translation" ("studentProfileId");
CREATE INDEX "content_translation_patientProfileId_idx" ON "content_translation" ("patientProfileId");
CREATE INDEX "content_translation_studentTreatmentId_idx" ON "content_translation" ("studentTreatmentId");
CREATE INDEX "content_translation_reviewId_idx" ON "content_translation" ("reviewId");
CREATE INDEX "content_translation_chatMessageId_idx" ON "content_translation" ("chatMessageId");
CREATE INDEX "content_translation_pending_idx" ON "content_translation" ("dueAt", "id")
    WHERE "chatMessageId" IS NULL AND "result" IS NULL;

-- Queue new or changed visible text in the same transaction as the original.
-- Older content is queued on its first eligible read.
CREATE FUNCTION sync_content_translation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    source_column TEXT := TG_ARGV[0];
    current_row JSONB := to_jsonb(NEW);
    source_text TEXT := current_row ->> TG_ARGV[1];
    source_id TEXT := NEW.id;
    source_hash TEXT;
BEGIN
    IF TG_TABLE_NAME = 'student_profile' AND current_row ->> 'isPublished' = 'false' THEN
        source_text := NULL;
    ELSIF TG_TABLE_NAME = 'student_treatment' AND current_row ->> 'deletedAt' IS NOT NULL THEN
        source_text := NULL;
    ELSIF TG_TABLE_NAME = 'appointment_review' AND current_row ->> 'publishedAt' IS NULL THEN
        source_text := NULL;
    END IF;

    -- Treatment descriptions for draft profiles can be queued on the first public read.
    IF TG_TABLE_NAME = 'student_treatment' AND NOT EXISTS (
        SELECT 1 FROM "student_profile"
        WHERE "id" = current_row ->> 'studentProfileId' AND "isPublished"
    ) THEN
        source_text := NULL;
    END IF;

    IF source_text IS NULL OR btrim(source_text) = '' THEN
        EXECUTE format('DELETE FROM "content_translation" WHERE %I = $1', source_column) USING source_id;
        RETURN NEW;
    END IF;

    source_hash := encode(sha256(convert_to(source_text, 'UTF8')), 'hex');
    EXECUTE format('DELETE FROM "content_translation" WHERE %I = $1 AND "sourceHash" <> $2', source_column)
        USING source_id, source_hash;
    EXECUTE format('INSERT INTO "content_translation" ("id", "sourceHash", %I) VALUES ($1, $2, $3) ON CONFLICT ("id") DO NOTHING', source_column)
        USING source_column || ':' || source_id || ':' || source_hash, source_hash, source_id;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "student_profile_content_translation"
    AFTER INSERT OR UPDATE OF "bio", "isPublished" ON "student_profile"
    FOR EACH ROW EXECUTE FUNCTION sync_content_translation('studentProfileId', 'bio');
CREATE TRIGGER "patient_profile_content_translation"
    AFTER INSERT OR UPDATE OF "bio" ON "patient_profile"
    FOR EACH ROW EXECUTE FUNCTION sync_content_translation('patientProfileId', 'bio');
CREATE TRIGGER "student_treatment_content_translation"
    AFTER INSERT OR UPDATE OF "description", "deletedAt" ON "student_treatment"
    FOR EACH ROW EXECUTE FUNCTION sync_content_translation('studentTreatmentId', 'description');
CREATE TRIGGER "appointment_review_content_translation"
    AFTER INSERT OR UPDATE OF "comment", "publishedAt" ON "appointment_review"
    FOR EACH ROW EXECUTE FUNCTION sync_content_translation('reviewId', 'comment');


-- Moderation redactions can edit the original in place, keeping the message ID.
CREATE FUNCTION invalidate_chat_translations() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM "content_translation" WHERE "chatMessageId" = NEW.id;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "chat_message_content_translation"
    AFTER UPDATE OF "text" ON "chat_message"
    FOR EACH ROW WHEN (OLD."text" IS DISTINCT FROM NEW."text")
    EXECUTE FUNCTION invalidate_chat_translations();
