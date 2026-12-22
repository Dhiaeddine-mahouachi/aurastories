-- Explicit, revision-checked shoot planning; delivery deadlines remain date-only UTC.
CREATE TABLE project_schedule (
 brief TEXT PRIMARY KEY REFERENCES briefs(id) ON DELETE CASCADE,
 shoot_at TEXT CHECK(shoot_at IS NULL OR datetime(shoot_at) IS NOT NULL),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Recipient-scoped events. No copied message contents, private profile data or email addresses.
CREATE TABLE workspace_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 brief TEXT REFERENCES briefs(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('profile_approved','profile_pending','campaign_approved','campaign_rejected','campaign_suspended','invite','proposal','accepted','rejected','agreement','delivery','revision','message','completed','paid')),
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 read_at TEXT
);
CREATE INDEX workspace_event_recipient ON workspace_events(member,id DESC);
CREATE TRIGGER workspace_profile_event AFTER UPDATE OF review ON members
WHEN NEW.review<>OLD.review AND NEW.review IN ('approved','pending')
BEGIN
 INSERT INTO workspace_events(member,kind) VALUES(NEW.id,'profile_'||NEW.review);
END;
CREATE TRIGGER workspace_invitation_event AFTER INSERT ON invitations
BEGIN
 INSERT INTO workspace_events(member,brief,kind) VALUES(NEW.creator,NEW.brief,'invite');
END;
CREATE TRIGGER workspace_proposal_event AFTER INSERT ON bids
BEGIN
 INSERT INTO workspace_events(member,brief,kind) SELECT owner,NEW.brief,'proposal' FROM briefs WHERE id=NEW.brief;
END;
CREATE TRIGGER workspace_bid_event AFTER UPDATE OF result ON bids
WHEN NEW.result<>OLD.result AND NEW.result IN ('accepted','rejected')
BEGIN
 INSERT INTO workspace_events(member,brief,kind) VALUES(NEW.creator,NEW.brief,NEW.result);
END;
CREATE TRIGGER workspace_brief_event AFTER UPDATE OF status ON briefs
WHEN NEW.status<>OLD.status
BEGIN
 INSERT INTO workspace_events(member,brief,kind)
 SELECT NEW.owner,NEW.id,CASE NEW.status WHEN 'published' THEN 'campaign_approved' WHEN 'rejected' THEN 'campaign_rejected' WHEN 'suspended' THEN 'campaign_suspended' WHEN 'agreed' THEN 'agreement' WHEN 'delivered' THEN 'delivery' END
 WHERE NEW.status IN ('published','rejected','suspended','agreed','delivered') AND NOT (OLD.status='delivered' AND NEW.status='agreed');
 INSERT INTO workspace_events(member,brief,kind)
 SELECT creator,NEW.id,'completed' FROM bids WHERE brief=NEW.id AND result='accepted' AND NEW.status='completed';
END;
CREATE TRIGGER workspace_paid_event AFTER UPDATE OF payment ON briefs
WHEN NEW.payment='paid' AND OLD.payment<>'paid'
BEGIN
 INSERT INTO workspace_events(member,brief,kind) SELECT creator,NEW.id,'paid' FROM bids WHERE brief=NEW.id AND result='accepted';
END;
CREATE TRIGGER workspace_note_event AFTER INSERT ON project_notes
WHEN NEW.kind IN ('message','revision')
BEGIN
 INSERT INTO workspace_events(member,brief,kind)
 SELECT CASE WHEN b.owner=NEW.author THEN a.creator ELSE b.owner END,NEW.brief,NEW.kind
 FROM briefs b JOIN bids a ON a.brief=b.id AND a.result='accepted'
 WHERE b.id=NEW.brief AND NEW.author IN (b.owner,a.creator);
END;
