ALTER TABLE rental_properties ADD COLUMN ownership_percentage REAL NOT NULL DEFAULT 100;

UPDATE rental_properties
SET ownership_percentage = 100
WHERE ownership_percentage IS NULL;
