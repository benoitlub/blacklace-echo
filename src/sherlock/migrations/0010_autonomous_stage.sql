-- Preserve all existing daily holds while recording the last completed scheduler phase.
ALTER TABLE sherlock_autonomous_scheduler ADD COLUMN stage TEXT NOT NULL DEFAULT 'unclassified' CHECK(stage IN ('unclassified','provider','preflight','cycle','proof','complete','recent'));
