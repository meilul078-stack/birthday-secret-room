-- Materialize exact counts without changing any original note or owner row.
-- Apply only when D1 queries are available, then enable NOTES_COUNTERS_ENABLED.
CREATE TABLE guestbook_totals (
 id INTEGER PRIMARY KEY CHECK(id=1),
 total INTEGER NOT NULL CHECK(total>=0)
);
INSERT INTO guestbook_totals SELECT 1,COUNT(*) FROM notes WHERE deleted_at IS NULL;
CREATE TABLE guestbook_pages (
 page INTEGER PRIMARY KEY CHECK(page BETWEEN 1 AND 84),
 count INTEGER NOT NULL DEFAULT 0 CHECK(count BETWEEN 0 AND 24)
);
WITH RECURSIVE pages(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM pages WHERE n<84)
INSERT INTO guestbook_pages SELECT n,0 FROM pages;
UPDATE guestbook_pages SET count=(SELECT COUNT(*) FROM notes WHERE notes.page=guestbook_pages.page AND deleted_at IS NULL);
CREATE INDEX guestbook_pages_available ON guestbook_pages(page,count) WHERE count<24;
CREATE TRIGGER notes_count_insert AFTER INSERT ON notes WHEN NEW.deleted_at IS NULL BEGIN
 UPDATE guestbook_totals SET total=total+1 WHERE id=1;
 UPDATE guestbook_pages SET count=count+1 WHERE page=NEW.page;
END;
CREATE TRIGGER notes_count_delete AFTER DELETE ON notes WHEN OLD.deleted_at IS NULL BEGIN
 UPDATE guestbook_totals SET total=total-1 WHERE id=1;
 UPDATE guestbook_pages SET count=count-1 WHERE page=OLD.page;
END;
CREATE TRIGGER notes_count_update AFTER UPDATE OF deleted_at,page ON notes
WHEN (OLD.deleted_at IS NULL)!=(NEW.deleted_at IS NULL) OR OLD.page!=NEW.page BEGIN
 UPDATE guestbook_totals SET total=total+(NEW.deleted_at IS NULL)-(OLD.deleted_at IS NULL) WHERE id=1;
 UPDATE guestbook_pages SET count=count-1 WHERE page=OLD.page AND OLD.deleted_at IS NULL;
 UPDATE guestbook_pages SET count=count+1 WHERE page=NEW.page AND NEW.deleted_at IS NULL;
END;
