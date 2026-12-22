-- Editorial campaigns stay public. Private briefs never enter the editorial feed.
CREATE TABLE members (
 id TEXT PRIMARY KEY REFERENCES users(id), digest TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('business','creator')),
 profile TEXT CHECK(json_valid(profile) OR profile IS NULL),
 review TEXT NOT NULL DEFAULT 'pending' CHECK(review IN ('pending','approved','rejected','suspended'))
);
CREATE TABLE member_sessions (
 token TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members(id), expires INTEGER NOT NULL
);
CREATE INDEX member_expiry ON member_sessions(expires);
CREATE TABLE briefs (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id),
 details TEXT NOT NULL CHECK(json_valid(details)), due TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published','rejected','suspended','closed','selected','agreed','delivered','completed')),
 delivery TEXT, payment TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment IN ('paid','unpaid')), receipt TEXT,
 story TEXT, revision INTEGER NOT NULL DEFAULT 0,
 CHECK(payment='unpaid' OR (status='completed' AND length(receipt)>0 AND receipt IS NOT NULL))
);
CREATE INDEX brief_owner ON briefs(owner);
CREATE INDEX brief_feed ON briefs(status,due);
CREATE TABLE bids (
 brief TEXT NOT NULL REFERENCES briefs(id), creator TEXT NOT NULL REFERENCES members(id),
 proposal TEXT NOT NULL, quote INTEGER NOT NULL CHECK(quote>0),
 result TEXT NOT NULL DEFAULT 'submitted' CHECK(result IN ('submitted','accepted','rejected','withdrawn')),
 PRIMARY KEY(brief,creator)
);
CREATE UNIQUE INDEX one_winner ON bids(brief) WHERE result='accepted';
CREATE INDEX creator_bids ON bids(creator);
CREATE TRIGGER select_creator AFTER UPDATE OF result ON bids WHEN NEW.result='accepted'
BEGIN
 UPDATE briefs SET status='selected' WHERE id=NEW.brief AND status='published';
 UPDATE bids SET result='rejected' WHERE brief=NEW.brief AND result='submitted';
END;
CREATE TRIGGER close_brief AFTER UPDATE OF status ON briefs WHEN NEW.status='closed'
BEGIN
 UPDATE bids SET result='rejected' WHERE brief=NEW.id AND result='submitted';
END;
CREATE TRIGGER revoke_sessions AFTER UPDATE OF review ON members WHEN NEW.review IN ('suspended','rejected')
BEGIN
 DELETE FROM member_sessions WHERE member=NEW.id;
END;
