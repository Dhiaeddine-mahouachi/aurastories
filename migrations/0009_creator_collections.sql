-- Private, owner-scoped creator shortlists. Existing creator directory consent is unchanged.
CREATE TABLE creator_collections (
 id TEXT PRIMARY KEY,
 owner TEXT NOT NULL REFERENCES members(id),
 name TEXT NOT NULL COLLATE NOCASE CHECK(length(name) BETWEEN 1 AND 80),
 created TEXT NOT NULL DEFAULT (datetime('now')),
 UNIQUE(owner,name)
);
CREATE TABLE creator_collection_items (
 collection TEXT NOT NULL REFERENCES creator_collections(id) ON DELETE CASCADE,
 creator TEXT NOT NULL REFERENCES members(id),
 added TEXT NOT NULL DEFAULT (datetime('now')),
 PRIMARY KEY(collection,creator)
);
CREATE INDEX creator_collections_owner ON creator_collections(owner,created);
