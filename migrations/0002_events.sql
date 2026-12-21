-- Aggregate tool events the site's Worker accepts at /api/_site/events.
-- The Worker never stores a session identifier: the kit omits sid in
-- aggregate mode, and the Worker strips sid/attempt_id from props before a
-- row is written even when a consented event carries them.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  created_at TEXT NOT NULL
);
