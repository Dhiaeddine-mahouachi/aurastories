-- AuraStories R0 foundation: campaigns, applications, consent, admin sessions, audit, stories, flags.
PRAGMA foreign_keys = ON;

CREATE TABLE campaigns (
  id TEXT PRIMARY KEY,                       -- slug, e.g. '100-stories'
  name TEXT NOT NULL,
  tagline TEXT,
  status TEXT NOT NULL CHECK (status IN ('planned','preparing','open','active','completed','archived')),
  target_stories INTEGER NOT NULL DEFAULT 0 CHECK (target_stories >= 0),
  region TEXT,
  starts_at TEXT,
  ends_at TEXT,
  milestones_json TEXT NOT NULL DEFAULT '[]',
  theme_json TEXT NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE applications (
  id TEXT PRIMARY KEY,                       -- UUID
  ref TEXT NOT NULL UNIQUE,                  -- human reference, e.g. AS-7K2Q9D
  type TEXT NOT NULL CHECK (type IN ('business','creator','partner')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewing','shortlisted','approved','waitlisted','declined','withdrawn')),
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  display_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT,
  category TEXT,
  payload_json TEXT NOT NULL,                -- validated form data (schema per type)
  consent_data INTEGER NOT NULL CHECK (consent_data = 1),
  consent_contact INTEGER NOT NULL DEFAULT 0,
  consent_version TEXT NOT NULL,
  ip_hash TEXT,                              -- salted SHA-256, never the raw IP
  source TEXT,
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_applications_type_status ON applications(type, status, created_at DESC);
CREATE INDEX idx_applications_email ON applications(email COLLATE NOCASE);
CREATE INDEX idx_applications_ip ON applications(ip_hash, created_at);
CREATE INDEX idx_applications_campaign ON applications(campaign_id, type, status);

CREATE TABLE application_notes (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  body TEXT NOT NULL CHECK (length(body) <= 4000),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_application_notes_app ON application_notes(application_id, created_at);

CREATE TABLE consent_records (
  id TEXT PRIMARY KEY,
  subject_type TEXT NOT NULL,                -- 'application' | 'user' | 'release'
  subject_id TEXT NOT NULL,
  purpose TEXT NOT NULL,                     -- 'data_processing' | 'contact' | 'appearance' | 'location' | 'distribution'
  granted INTEGER NOT NULL CHECK (granted IN (0,1)),
  policy_version TEXT NOT NULL,
  evidence_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_consent_subject ON consent_records(subject_type, subject_id);

CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  csrf_token TEXT NOT NULL,
  ip_hash TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX idx_admin_sessions_exp ON admin_sessions(expires_at);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  actor TEXT NOT NULL,                       -- 'public' | admin email | 'system'
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  detail_json TEXT NOT NULL DEFAULT '{}',
  ip_hash TEXT
);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id, at);
CREATE INDEX idx_audit_at ON audit_log(at DESC);
CREATE INDEX idx_audit_action_ip ON audit_log(action, ip_hash, at);

CREATE TABLE stories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  collaboration_id TEXT,
  title TEXT NOT NULL,
  summary TEXT,
  city TEXT,
  country TEXT,
  category TEXT,
  duration_sec INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','published','unpublished')),
  is_sponsored INTEGER NOT NULL DEFAULT 0,
  sponsor_disclosure TEXT,
  rights_approved INTEGER NOT NULL DEFAULT 0,
  consent_complete INTEGER NOT NULL DEFAULT 0,
  business_name TEXT,
  creator_credit TEXT,
  media_json TEXT NOT NULL DEFAULT '{}',
  transcript TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- A story can only be public when rights and consent are approved.
  CHECK (status <> 'published' OR (rights_approved = 1 AND consent_complete = 1 AND published_at IS NOT NULL))
);
CREATE INDEX idx_stories_public ON stories(status, published_at DESC);
CREATE INDEX idx_stories_campaign ON stories(campaign_id, status);

CREATE TABLE feature_flags (
  key TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL CHECK (enabled IN (0,1)),
  note TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO campaigns (id, name, tagline, status, target_stories, region, milestones_json, theme_json, sort_order) VALUES
 ('100-stories', '100 Businesses. 100 Stories.', 'Our first mission is to uncover the extraordinary stories behind everyday businesses.', 'preparing', 100, 'Istanbul, Türkiye',
  '[{"target":5,"label":"Pilot"},{"target":10,"label":"10 stories"},{"target":25,"label":"25 stories"},{"target":50,"label":"50 stories"},{"target":100,"label":"100 stories"}]',
  '{"accent":"#E1E100","surface":"#173D2C"}', 1),
 ('behind-the-dream', 'Behind the Dream', 'The people behind the counter.', 'planned', 0, NULL, '[]', '{}', 10),
 ('the-hidden-talent', 'The Hidden Talent', 'Creators the world has not met yet.', 'planned', 0, NULL, '[]', '{}', 11),
 ('voices-of-istanbul', 'Voices of Istanbul', 'One city, many stories.', 'planned', 0, 'Istanbul, Türkiye', '[]', '{}', 12),
 ('made-in-tunisia', 'Made in Tunisia', 'Craft and enterprise from Tunisia.', 'planned', 0, 'Tunisia', '[]', '{}', 13),
 ('beyond-borders', 'Beyond Borders', 'Businesses built between cultures.', 'planned', 0, NULL, '[]', '{}', 14),
 ('women-who-build', 'Women Who Build', 'Women founders and makers.', 'planned', 0, NULL, '[]', '{}', 15),
 ('the-next-generation', 'The Next Generation', 'Young founders and creators.', 'planned', 0, NULL, '[]', '{}', 16),
 ('local-legends', 'Local Legends', 'Businesses that shaped their neighbourhood.', 'planned', 0, NULL, '[]', '{}', 17);
