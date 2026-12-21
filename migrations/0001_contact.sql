-- The contact form's table, the shape owner-accounts.md fixes: one row per
-- stored message, payload holding the JSON the form posted. Rows in any other
-- shape never reach this table (the Studio reader assumes these four columns).
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);
