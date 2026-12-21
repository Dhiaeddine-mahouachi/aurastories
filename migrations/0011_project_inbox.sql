-- An explicit conversation read cursor. No message bodies are duplicated.
CREATE TABLE project_reads (
 member TEXT NOT NULL REFERENCES members(id),
 brief TEXT NOT NULL REFERENCES briefs(id),
 last_note INTEGER NOT NULL CHECK(last_note>0),
 PRIMARY KEY(member,brief)
);
