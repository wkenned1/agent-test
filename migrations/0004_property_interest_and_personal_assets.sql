ALTER TABLE rental_properties ADD COLUMN mortgage_interest_rate REAL;

UPDATE rental_properties
SET mortgage_interest_rate = 6.75
WHERE id = 'duplex-main';

CREATE TABLE personal_assets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('vehicle', 'home_contents', 'jewelry', 'collectible', 'equipment', 'other')),
  estimated_value_cents INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  include_in_net_worth INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO personal_assets (id, name, type, estimated_value_cents, notes, include_in_net_worth) VALUES
  ('car-primary', 'Primary vehicle', 'vehicle', 2800000, 'Personal-use vehicle, not investment property.', 1),
  ('home-furnishings', 'Furniture and household property', 'home_contents', 1200000, 'Estimated resale value of personal property.', 1);
