-- Private previews never appear in the shared story column.
CREATE TABLE story_previews (
 brief TEXT PRIMARY KEY REFERENCES briefs(id),
 revision INTEGER NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE creator_directory (
 creator TEXT PRIMARY KEY REFERENCES members(id)
);
CREATE TABLE invitations (
 brief TEXT NOT NULL REFERENCES briefs(id), creator TEXT NOT NULL REFERENCES members(id),
 created TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY(brief,creator)
);
CREATE INDEX invited_creator ON invitations(creator,brief);
