CREATE TABLE IF NOT EXISTS assessment_attempts (
  assessment_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  token TEXT NOT NULL,
  choices TEXT NOT NULL DEFAULT '[]',
  completed_at TEXT,
  PRIMARY KEY (assessment_id, player_id)
) STRICT;
