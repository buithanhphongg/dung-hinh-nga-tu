CREATE TABLE attempts (
  round_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  token TEXT NOT NULL,
  alias TEXT NOT NULL,
  choices TEXT NOT NULL DEFAULT '[]',
  score INTEGER NOT NULL DEFAULT 0,
  hard_correct INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  PRIMARY KEY (round_id, player_id),
  UNIQUE (round_id, alias)
) STRICT;
--> statement-breakpoint
CREATE INDEX attempts_scores
ON attempts (round_id, score DESC, hard_correct DESC, completed_at, alias)
WHERE completed_at IS NOT NULL;
