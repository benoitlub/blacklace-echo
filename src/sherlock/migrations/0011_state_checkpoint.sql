-- Derived state only. The authoritative event and decision ledgers remain intact.
-- No history scan/backfill: a session is reconstructed once on its next valid write.
CREATE TABLE IF NOT EXISTS sherlock_state_checkpoint (
 session_id TEXT PRIMARY KEY REFERENCES sherlock_sessions(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL DEFAULT 0,
 cycle INTEGER,
 state_json TEXT,
 CHECK((cycle IS NULL) = (state_json IS NULL)),
 CHECK(cycle IS NULL OR cycle>=0),
 CHECK(state_json IS NULL OR json_valid(state_json))
);
INSERT INTO sherlock_state_checkpoint(session_id) SELECT id FROM sherlock_sessions WHERE true
 ON CONFLICT(session_id) DO NOTHING;
CREATE TRIGGER IF NOT EXISTS sherlock_state_new_session AFTER INSERT ON sherlock_sessions
BEGIN
 INSERT INTO sherlock_state_checkpoint(session_id) VALUES(NEW.id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_state_initial_changed AFTER UPDATE OF initial_json ON sherlock_sessions
BEGIN
 UPDATE sherlock_state_checkpoint SET revision=revision+1,cycle=NULL,state_json=NULL WHERE session_id=NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS sherlock_state_event_insert AFTER INSERT ON sherlock_events
BEGIN
 UPDATE sherlock_state_checkpoint SET revision=revision+1,cycle=NULL,state_json=NULL WHERE session_id=NEW.session_id;
END;
CREATE TRIGGER IF NOT EXISTS sherlock_state_event_update AFTER UPDATE ON sherlock_events
BEGIN
 UPDATE sherlock_state_checkpoint SET revision=revision+1,cycle=NULL,state_json=NULL WHERE session_id IN(OLD.session_id,NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_state_event_delete AFTER DELETE ON sherlock_events
BEGIN
 UPDATE sherlock_state_checkpoint SET revision=revision+1,cycle=NULL,state_json=NULL WHERE session_id=OLD.session_id;
END;
