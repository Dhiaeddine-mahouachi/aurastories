-- Additive editorial workflow. Existing stories, rights and statuses remain intact.
ALTER TABLE stories ADD COLUMN editorial_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(editorial_json));
ALTER TABLE stories ADD COLUMN editorial_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE stories ADD COLUMN release_evidence TEXT NOT NULL DEFAULT '';
