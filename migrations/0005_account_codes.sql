CREATE TABLE account_codes (
 member TEXT NOT NULL REFERENCES members(id),
 purpose TEXT NOT NULL CHECK(purpose IN ('verify','reset')),
 digest TEXT NOT NULL UNIQUE,
 issued INTEGER NOT NULL DEFAULT (unixepoch()),
 PRIMARY KEY(member,purpose)
);
CREATE TRIGGER member_password_rotated AFTER UPDATE OF digest ON members
BEGIN
 DELETE FROM member_sessions WHERE member=NEW.id;
 DELETE FROM account_codes WHERE member=NEW.id;
END;
CREATE TRIGGER email_confirmed AFTER UPDATE OF email_verified_at ON users
WHEN NEW.email_verified_at IS NOT NULL
BEGIN
 DELETE FROM account_codes WHERE member=NEW.id AND purpose='verify';
END;
