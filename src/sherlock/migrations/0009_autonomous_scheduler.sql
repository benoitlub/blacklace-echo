-- A single durable per-session scheduling lease. Claim pessimistically holds the UTC
-- day before making any decision request. Only verified success clears the hold.
CREATE TABLE IF NOT EXISTS sherlock_autonomous_scheduler (
  session_id TEXT PRIMARY KEY REFERENCES sherlock_sessions(id),
  last_attempt_ms INTEGER NOT NULL,
  attempt_id TEXT NOT NULL,
  held_utc_day TEXT
);
