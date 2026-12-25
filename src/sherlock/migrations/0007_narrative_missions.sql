-- Offers are authored fictional letters; receipt/agreement requires a committed Octopus choice.
CREATE TABLE IF NOT EXISTS sherlock_narrative_offers (
 session_id TEXT NOT NULL REFERENCES sherlock_sessions(id),
 mission_id TEXT NOT NULL,
 offered_cycle INTEGER NOT NULL CHECK(offered_cycle >= 0),
 PRIMARY KEY(session_id,mission_id)
);
CREATE TABLE IF NOT EXISTS sherlock_narrative_choices (
 session_id TEXT NOT NULL,
 mission_id TEXT NOT NULL,
 cycle INTEGER NOT NULL CHECK(cycle > 0),
 actor_id TEXT NOT NULL,
 operation_id TEXT NOT NULL,
 choice TEXT NOT NULL,
 PRIMARY KEY(session_id,mission_id,cycle),
 UNIQUE(operation_id),
 FOREIGN KEY(session_id,mission_id) REFERENCES sherlock_narrative_offers(session_id,mission_id),
 FOREIGN KEY(session_id,cycle) REFERENCES sherlock_cycle_decisions(session_id,cycle)
);
