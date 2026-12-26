-- Persistent, bounded PUBLIC projection; the authoritative log is unchanged.
-- All invalidations are in the same SQLite transaction as the source mutation.
CREATE TABLE IF NOT EXISTS sherlock_public_materialized (
 session_id TEXT PRIMARY KEY REFERENCES sherlock_sessions(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL DEFAULT 0,
 scope TEXT,
 payload TEXT,
 CHECK((scope IS NULL) = (payload IS NULL))
);
INSERT INTO sherlock_public_materialized(session_id) SELECT id FROM sherlock_sessions WHERE true
 ON CONFLICT(session_id) DO NOTHING;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_new_session AFTER INSERT ON sherlock_sessions
BEGIN
 INSERT INTO sherlock_public_materialized(session_id) VALUES(NEW.id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_changed_session AFTER UPDATE OF initial_json ON sherlock_sessions
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id=NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_events_insert AFTER INSERT ON sherlock_events
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_events_update AFTER UPDATE ON sherlock_events
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id, NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_events_delete AFTER DELETE ON sherlock_events
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_cycle_decisions_insert AFTER INSERT ON sherlock_cycle_decisions
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_cycle_decisions_update AFTER UPDATE ON sherlock_cycle_decisions
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id, NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_cycle_decisions_delete AFTER DELETE ON sherlock_cycle_decisions
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_dialogues_insert AFTER INSERT ON sherlock_dialogues
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_dialogues_update AFTER UPDATE ON sherlock_dialogues
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id, NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_dialogues_delete AFTER DELETE ON sherlock_dialogues
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_narrative_offers_insert AFTER INSERT ON sherlock_narrative_offers
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_narrative_offers_update AFTER UPDATE ON sherlock_narrative_offers
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id, NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_narrative_offers_delete AFTER DELETE ON sherlock_narrative_offers
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_narrative_choices_insert AFTER INSERT ON sherlock_narrative_choices
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_narrative_choices_update AFTER UPDATE ON sherlock_narrative_choices
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id, NEW.session_id);
END;
CREATE TRIGGER IF NOT EXISTS sherlock_materialized_narrative_choices_delete AFTER DELETE ON sherlock_narrative_choices
BEGIN
 UPDATE sherlock_public_materialized SET revision=revision+1, scope=NULL, payload=NULL WHERE session_id IN (OLD.session_id);
END;
