-- Optimistic profile edits and private onboarding evidence. Existing profiles remain unchanged.
ALTER TABLE members ADD COLUMN profile_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE members ADD COLUMN welcomed INTEGER NOT NULL DEFAULT 0 CHECK(welcomed IN (0,1));
CREATE TABLE profile_drafts (
 member TEXT PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
 profile TEXT NOT NULL CHECK(json_valid(profile)),
 revision INTEGER NOT NULL CHECK(revision>0),
 step INTEGER NOT NULL CHECK(step BETWEEN 1 AND 3),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TRIGGER profile_draft_submitted AFTER UPDATE OF profile_revision ON members
 WHEN NEW.profile_revision>OLD.profile_revision
 BEGIN DELETE FROM profile_drafts WHERE member=NEW.id; END;
CREATE TABLE portfolio_stills (
 id TEXT PRIMARY KEY,
 member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 mime TEXT NOT NULL CHECK(mime IN ('image/jpeg','image/png')),
 payload TEXT NOT NULL CHECK(length(payload)<=349528),
 width INTEGER NOT NULL CHECK(width BETWEEN 1 AND 4096),
 height INTEGER NOT NULL CHECK(height BETWEEN 1 AND 4096),
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX portfolio_stills_member ON portfolio_stills(member,created_at);
