CREATE TABLE notes (
 id TEXT PRIMARY KEY NOT NULL,
 owner TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 body TEXT NOT NULL,
 color TEXT NOT NULL,
 page INTEGER NOT NULL CHECK(page BETWEEN 1 AND 10),
 slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 23),
 created_at TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1,
 deleted_at TEXT
);
CREATE INDEX notes_page ON notes(page,deleted_at);
CREATE UNIQUE INDEX notes_active_slot ON notes(page,slot) WHERE deleted_at IS NULL;
CREATE TABLE cakes (
 id TEXT PRIMARY KEY NOT NULL,
 owner TEXT NOT NULL,
 drawing TEXT NOT NULL,
 slot INTEGER NOT NULL CHECK(slot BETWEEN 0 AND 49),
 version INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 deleted_at TEXT
);
CREATE UNIQUE INDEX cakes_active_slot ON cakes(slot) WHERE deleted_at IS NULL;
CREATE INDEX cakes_owner ON cakes(owner);
