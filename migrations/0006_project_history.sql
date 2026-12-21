-- Additive. Existing briefs keep their current revision and story.
CREATE TABLE project_notes (
 id INTEGER PRIMARY KEY, brief TEXT NOT NULL REFERENCES briefs(id),
 author TEXT NOT NULL REFERENCES members(id),
 kind TEXT NOT NULL CHECK(kind IN ('message','revision','delivery')),
 body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),
 created TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX notes_by_project ON project_notes(brief,id);
CREATE TRIGGER revision_requested AFTER INSERT ON project_notes WHEN NEW.kind='revision'
BEGIN
 UPDATE briefs SET status='agreed',delivery=NULL WHERE id=NEW.brief AND status='delivered' AND owner=NEW.author;
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'invalid revision') END;
END;
CREATE TRIGGER delivery_history AFTER UPDATE OF delivery ON briefs WHEN NEW.delivery IS NOT NULL AND NEW.status='delivered'
BEGIN
 INSERT INTO project_notes(brief,author,kind,body)
 SELECT NEW.id,creator,'delivery',NEW.delivery FROM bids WHERE brief=NEW.id AND result='accepted';
END;
CREATE TABLE story_versions (
 brief TEXT NOT NULL REFERENCES briefs(id), revision INTEGER NOT NULL,
 story TEXT NOT NULL, archived TEXT NOT NULL DEFAULT (datetime('now')),
 PRIMARY KEY(brief,revision)
);
CREATE TRIGGER archive_story AFTER UPDATE OF story ON briefs
WHEN OLD.story IS NOT NULL AND NEW.story IS NOT OLD.story
BEGIN
 INSERT INTO story_versions(brief,revision,story) VALUES(OLD.id,OLD.revision,OLD.story);
END;
