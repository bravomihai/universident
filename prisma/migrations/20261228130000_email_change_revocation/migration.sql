-- Better Auth writes the new email only after verification. Revoke in the
-- same transaction so no successful change leaves old credentials active.
CREATE FUNCTION revoke_on_email_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM "session" WHERE "userId" = NEW.id;
  DELETE FROM "verification"
    WHERE "value" = NEW.id AND "identifier" LIKE 'reset-password:%';
  RETURN NEW;
END $$;

CREATE TRIGGER user_email_change_revocation
AFTER UPDATE OF "email" ON "user"
FOR EACH ROW WHEN (OLD."email" IS DISTINCT FROM NEW."email")
EXECUTE FUNCTION revoke_on_email_change();
