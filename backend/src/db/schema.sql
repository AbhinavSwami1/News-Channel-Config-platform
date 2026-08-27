-- Core client/channel profile
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  language TEXT,
  metadata_language TEXT,
  vertical_duration TEXT,
  horizontal_duration TEXT,
  hashtag_count INTEGER,
  keyword_count INTEGER,
  descriptor_word_count INTEGER,
  status TEXT NOT NULL DEFAULT 'draft',   -- draft | active | archived
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Categories selected for a client (subset of fixed 6, enforced in app layer)
CREATE TABLE IF NOT EXISTS client_categories (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, category_name)
);

-- YouTube samples tied to a category
CREATE TABLE IF NOT EXISTS samples (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES client_categories(id) ON DELETE CASCADE,
  youtube_url TEXT NOT NULL,
  video_id TEXT,
  extraction_status TEXT NOT NULL DEFAULT 'pending', -- pending | success | partial | failed
  extracted_data TEXT,       -- JSON blob: title, description, duration, thumbnail_url, hashtags, tags, captions_available, transcript_snippet, etc.
  manual_overrides TEXT,     -- JSON blob: user-edited fields that override extracted_data
  last_analyzed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Uploaded brand/thumbnail assets
CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  asset_type TEXT NOT NULL, -- see config.assetTypes
  file_path TEXT NOT NULL,
  original_name TEXT,
  mime_type TEXT,
  size_bytes INTEGER,
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Reference metadata samples (e.g. News Bulletin reference set) used as analysis benchmark
-- Not tied to a specific client -- these are internal reference/template data
CREATE TABLE IF NOT EXISTS metadata_reference_samples (
  id TEXT PRIMARY KEY,
  category_name TEXT NOT NULL,
  label TEXT,                -- e.g. "News Bulletin Reference #1"
  reference_data TEXT,       -- JSON blob: title, description, hashtags, keywords, descriptor, notes
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Simple migration tracker for future schema changes
CREATE TABLE IF NOT EXISTS _migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_categories_client ON client_categories(client_id);
CREATE INDEX IF NOT EXISTS idx_samples_category ON samples(category_id);
CREATE INDEX IF NOT EXISTS idx_assets_client ON assets(client_id);
-- Internal team users for authentication
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
