CREATE TABLE IF NOT EXISTS reference_thumbnails (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  video_id TEXT NOT NULL,
  title TEXT,
  thumbnail_url TEXT,
  video_url TEXT,
  category TEXT,
  source_type TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  UNIQUE (client_id, video_id)
);
