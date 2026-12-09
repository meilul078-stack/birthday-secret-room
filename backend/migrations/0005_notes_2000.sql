-- Preserve every existing note, author capability, version and deleted row.
-- 83 full pages plus eight slots on page 84 give exactly 2000 active slots.
CREATE TABLE notes_expanded_2000 (
 id TEXT PRIMARY KEY NOT NULL,
 owner TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 body TEXT NOT NULL,
 color TEXT NOT NULL,
 page INTEGER NOT NULL CHECK(page BETWEEN 1 AND 84),
 slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 23 AND (page-1)*24+slot<2000),
 created_at TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 deleted_at TEXT
);
INSERT INTO notes_expanded_2000 SELECT id,owner,name,body,color,page,slot,created_at,version,deleted_at FROM notes;
DROP TABLE notes;
ALTER TABLE notes_expanded_2000 RENAME TO notes;
CREATE INDEX notes_page ON notes(page,deleted_at);
CREATE UNIQUE INDEX notes_active_slot ON notes(page,slot) WHERE deleted_at IS NULL;
CREATE INDEX notes_feed ON notes(created_at DESC,id DESC) WHERE deleted_at IS NULL;
