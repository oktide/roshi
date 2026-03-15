CREATE TABLE IF NOT EXISTS workout (
  uri          TEXT PRIMARY KEY,
  author_did   TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  title        TEXT,
  notes        TEXT,
  details      JSONB NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL,
  indexed_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workout_author ON workout(author_did, created_at DESC);

CREATE TABLE IF NOT EXISTS account (
  did    TEXT PRIMARY KEY,
  handle TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS auth_state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_session (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
