-- Deliver only after identity review and explicit mail enablement.
CREATE TABLE market_mail (
 id INTEGER PRIMARY KEY, brief TEXT NOT NULL REFERENCES briefs(id),
 recipient TEXT NOT NULL REFERENCES members(id), creator TEXT NOT NULL REFERENCES members(id),
 event TEXT NOT NULL CHECK(event IN ('submitted','accepted','rejected')),
 attempts INTEGER NOT NULL DEFAULT 0, available INTEGER NOT NULL DEFAULT (unixepoch()),
 sent INTEGER, UNIQUE(brief,creator,event)
);
CREATE INDEX mail_pending ON market_mail(sent,available);
CREATE TRIGGER proposal_received AFTER INSERT ON bids
BEGIN
 INSERT INTO market_mail(brief,recipient,creator,event)
 SELECT NEW.brief, owner, NEW.creator, 'submitted' FROM briefs WHERE id=NEW.brief;
END;
CREATE TRIGGER proposal_decided AFTER UPDATE OF result ON bids
WHEN NEW.result IN ('accepted','rejected') AND OLD.result='submitted'
BEGIN
 INSERT INTO market_mail(brief,recipient,creator,event)
 VALUES(NEW.brief,NEW.creator,NEW.creator,NEW.result);
END;
