-- Cover selection remains separate from verification-image visibility. A directory cover is
-- explicitly consented to and is only served to active approved business accounts.
CREATE TABLE creator_covers (
  member TEXT PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  still_id TEXT NOT NULL UNIQUE REFERENCES portfolio_stills(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK(scope IN ('private','directory')),
  consent_at TEXT,
  CHECK(scope='private' OR consent_at IS NOT NULL)
);
CREATE TRIGGER cover_owner_insert BEFORE INSERT ON creator_covers
WHEN NOT EXISTS(SELECT 1 FROM portfolio_stills WHERE id=NEW.still_id AND member=NEW.member)
BEGIN SELECT RAISE(ABORT,'cover must belong to creator'); END;
CREATE TRIGGER cover_owner_update BEFORE UPDATE ON creator_covers
WHEN NOT EXISTS(SELECT 1 FROM portfolio_stills WHERE id=NEW.still_id AND member=NEW.member)
BEGIN SELECT RAISE(ABORT,'cover must belong to creator'); END;
CREATE TRIGGER cover_directory_withdrawal AFTER DELETE ON creator_directory
BEGIN UPDATE creator_covers SET scope='private',consent_at=NULL WHERE member=OLD.creator; END;

-- Publicly released films may be referenced by a creator discovery card only
-- with a separately documented permission for that creator.
ALTER TABLE stories ADD COLUMN reel_creator TEXT REFERENCES members(id) ON DELETE SET NULL;
ALTER TABLE stories ADD COLUMN reel_evidence TEXT NOT NULL DEFAULT '';
CREATE INDEX story_creator_reels ON stories(reel_creator,status,published_at);
CREATE TRIGGER reel_directory_withdrawal AFTER DELETE ON creator_directory
BEGIN UPDATE stories SET reel_creator=NULL,reel_evidence='',editorial_revision=editorial_revision+1 WHERE reel_creator=OLD.creator; END;
