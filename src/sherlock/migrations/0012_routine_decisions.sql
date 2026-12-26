-- Ordinary habits coexist with one actual Octopus decision in the atomic world cycle.
-- Narrative choices continue to depend exclusively on the existing Octopus ledger.
CREATE TABLE IF NOT EXISTS sherlock_routine_decisions(
 session_id TEXT NOT NULL,
 cycle INTEGER NOT NULL CHECK(cycle>=1),
 actor_id TEXT NOT NULL CHECK(length(trim(actor_id))>0),
 operation_id TEXT NOT NULL UNIQUE,
 source TEXT NOT NULL CHECK(source='routine'),
 action_json TEXT NOT NULL,
 reason TEXT NOT NULL CHECK(length(trim(reason))>0 AND length(reason)<=512),
 recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
 PRIMARY KEY(session_id,cycle,actor_id),
 FOREIGN KEY(session_id,cycle) REFERENCES sherlock_cycle_decisions(session_id,cycle)
);
CREATE INDEX IF NOT EXISTS sherlock_routine_actor_cycle_idx
 ON sherlock_routine_decisions(session_id,actor_id,cycle DESC);
