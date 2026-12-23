-- Task #2439: stadium coordinates for the Leaflet/OpenStreetMap map.
-- Backfilled by geocoding stadium/city via free Nominatim. Idempotent.
ALTER TABLE teams ADD COLUMN IF NOT EXISTS latitude DECIMAL(9,6) NULL AFTER stadium;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS longitude DECIMAL(9,6) NULL AFTER latitude;
