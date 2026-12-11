BEGIN;

DROP TRIGGER "chat_message_content_translation" ON "chat_message";
ALTER TABLE "chat_message" ALTER COLUMN "text" TYPE TEXT;

CREATE TRIGGER "chat_message_content_translation"
    AFTER UPDATE OF "text" ON "chat_message"
    FOR EACH ROW WHEN (OLD."text" IS DISTINCT FROM NEW."text")
    EXECUTE FUNCTION invalidate_chat_translations();

COMMIT;
