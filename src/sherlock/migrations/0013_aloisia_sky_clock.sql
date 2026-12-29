-- An independent time for the shared sky. Never refresh the local phase here.
ALTER TABLE aloisia_ambience ADD COLUMN sky_updated_at TEXT;
ALTER TABLE aloisia_ambience ADD COLUMN sky_source TEXT
 CHECK(sky_source IS NULL OR sky_source IN ('aloisia-clock','aloisia-qwen','aloisia-world-signals'));
UPDATE aloisia_ambience SET sky_updated_at=updated_at, sky_source=source
 WHERE sky IS NOT NULL AND source IN ('aloisia-qwen','aloisia-world-signals');
