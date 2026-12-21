-- Versioned structured Studio plans, tied to the same story revision as the legacy text.
CREATE TABLE studio_plans (
 brief TEXT NOT NULL REFERENCES briefs(id),
 revision INTEGER NOT NULL CHECK(revision>=0),
 plan_json TEXT NOT NULL CHECK(json_valid(plan_json)),
 saved TEXT NOT NULL DEFAULT (datetime('now')),
 PRIMARY KEY(brief,revision)
);
CREATE TABLE scene_previews (
 brief TEXT NOT NULL REFERENCES briefs(id),
 revision INTEGER NOT NULL,
 scene_id TEXT NOT NULL,
 scene_json TEXT NOT NULL CHECK(json_valid(scene_json)),
 created TEXT NOT NULL DEFAULT (datetime('now')),
 PRIMARY KEY(brief,revision,scene_id)
);
-- If two structured revisions render identical prose, the former is still restorable.
CREATE TRIGGER archive_equal_story AFTER UPDATE OF story ON briefs
WHEN OLD.story IS NOT NULL AND NEW.story IS OLD.story AND NEW.revision>OLD.revision
BEGIN
 INSERT INTO story_versions(brief,revision,story) VALUES(OLD.id,OLD.revision,OLD.story);
END;
CREATE TRIGGER carry_plan_on_brief_edit AFTER UPDATE OF details ON briefs
WHEN NEW.revision>OLD.revision
BEGIN
 INSERT INTO studio_plans(brief,revision,plan_json)
 SELECT NEW.id,NEW.revision,plan_json FROM studio_plans WHERE brief=OLD.id AND revision=OLD.revision;
END;
