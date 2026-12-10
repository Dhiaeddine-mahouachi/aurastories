-- AuraStories R1 core (schema only; feature-flagged off until the pilot):
-- identities, profiles, collaborations with auditable transitions, Creator Kits, media rights, AI usage.
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email_verified_at TEXT,
  display_name TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);

CREATE TABLE identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,                    -- 'auradigital' (OIDC) | 'google' | 'email'
  subject TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (provider, subject)
);

CREATE TABLE user_roles (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('business_owner','business_member','creator','partner','admin','editor','reviewer')),
  scope_id TEXT NOT NULL DEFAULT '',         -- business id for business roles, '' for global
  granted_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, role, scope_id)
);

CREATE TABLE businesses (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  industry TEXT NOT NULL,
  city TEXT, country TEXT,
  website TEXT,
  story TEXT,
  profile_json TEXT NOT NULL DEFAULT '{}',
  verified_at TEXT,
  application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE business_members (
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner','member')),
  PRIMARY KEY (business_id, user_id)
);

CREATE TABLE creator_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  city TEXT, country TEXT,
  languages_json TEXT NOT NULL DEFAULT '[]',
  skills_json TEXT NOT NULL DEFAULT '{}',    -- experience, equipment, editing, niches, formats
  availability_json TEXT NOT NULL DEFAULT '{}',
  portfolio_json TEXT NOT NULL DEFAULT '[]',
  verified_at TEXT,
  application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE collaborations (
  id TEXT PRIMARY KEY,
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  business_id TEXT NOT NULL REFERENCES businesses(id),
  creator_id TEXT REFERENCES creator_profiles(id),
  state TEXT NOT NULL DEFAULT 'draft',
  paused_from TEXT,                          -- state to resume to after pause/dispute
  compensation_model TEXT CHECK (compensation_model IN ('sponsor_funded','aurastories_funded','business_funded','voluntary_portfolio','discounted_pilot')),
  agreement_json TEXT NOT NULL DEFAULT '{}', -- deliverables, revisions allowed, rights, compensation
  agreement_business_at TEXT,
  agreement_creator_at TEXT,
  revisions_allowed INTEGER NOT NULL DEFAULT 2,
  revisions_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_collab_state ON collaborations(campaign_id, state);
CREATE INDEX idx_collab_business ON collaborations(business_id);
CREATE INDEX idx_collab_creator ON collaborations(creator_id);

CREATE TABLE collaboration_transitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  collaboration_id TEXT NOT NULL REFERENCES collaborations(id) ON DELETE CASCADE,
  from_state TEXT NOT NULL,
  to_state TEXT NOT NULL,
  actor_user_id TEXT,
  actor_role TEXT NOT NULL,
  reason TEXT,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_collab_transitions ON collaboration_transitions(collaboration_id, at);

CREATE TABLE creator_kits (
  id TEXT PRIMARY KEY,
  collaboration_id TEXT NOT NULL REFERENCES collaborations(id) ON DELETE CASCADE,
  current_version INTEGER NOT NULL DEFAULT 0,
  approved_version INTEGER,
  approved_by TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE creator_kit_versions (
  kit_id TEXT NOT NULL REFERENCES creator_kits(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  schema_version TEXT NOT NULL,
  engine TEXT NOT NULL,                      -- 'template' | 'ai:<provider>/<model>'
  prompt_version TEXT,
  brief_json TEXT NOT NULL,
  kit_json TEXT NOT NULL,
  edited_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (kit_id, version)
);

CREATE TABLE filming_progress (
  collaboration_id TEXT NOT NULL REFERENCES collaborations(id) ON DELETE CASCADE,
  scene INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('todo','captured','retake')),
  notes TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (collaboration_id, scene)
);

CREATE TABLE media_assets (
  id TEXT PRIMARY KEY,
  owner_type TEXT NOT NULL,                  -- 'collaboration' | 'story' | 'platform'
  owner_id TEXT NOT NULL,
  r2_key TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('video','image','audio','document','subtitle')),
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL CHECK (bytes > 0),
  sha256 TEXT NOT NULL,
  width INTEGER, height INTEGER, duration_sec REAL,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','public')),
  uploaded_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_media_owner ON media_assets(owner_type, owner_id);

CREATE TABLE media_licenses (
  asset_id TEXT PRIMARY KEY REFERENCES media_assets(id) ON DELETE CASCADE,
  origin TEXT NOT NULL CHECK (origin IN ('original','collaboration','stock','generated')),
  rights_holder TEXT NOT NULL,
  license TEXT NOT NULL,
  evidence_url TEXT,
  commercial_use INTEGER NOT NULL CHECK (commercial_use IN (0,1)),
  attribution TEXT,
  releases_complete INTEGER NOT NULL DEFAULT 0,
  approved_for_public INTEGER NOT NULL DEFAULT 0,
  CHECK (approved_for_public = 0 OR (commercial_use = 1 AND releases_complete = 1))
);

CREATE TABLE ai_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  feature TEXT NOT NULL,                     -- 'creator_kit' | 'subtitle' | 'review'
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  prompt_version TEXT,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  usd_estimate REAL NOT NULL DEFAULT 0,
  actor TEXT,
  collaboration_id TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('ok','invalid_output','provider_error','rate_limited','fallback_template'))
);
CREATE INDEX idx_ai_usage_day ON ai_usage(at, feature);
