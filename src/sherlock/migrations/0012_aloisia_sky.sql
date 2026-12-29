-- Existing ambience rows remain valid until the next real decision.
ALTER TABLE aloisia_ambience ADD COLUMN sky TEXT
  CHECK (sky IS NULL OR sky IN ('alize','eclaircie','retour','cumulus','irise'));
