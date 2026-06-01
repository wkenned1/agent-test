CREATE TABLE availability_windows (
  id TEXT PRIMARY KEY,
  area TEXT NOT NULL CHECK (area IN ('job', 'contract', 'personal_project', 'education')),
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE calendar_connections (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'outlook')),
  display_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'connected', 'error', 'disconnected')) DEFAULT 'pending',
  external_calendar_id TEXT,
  access_token_secret_name TEXT,
  refresh_token_secret_name TEXT,
  last_synced_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_availability_windows_area_day ON availability_windows(area, day_of_week);
CREATE INDEX idx_calendar_connections_provider_status ON calendar_connections(provider, status);

INSERT INTO availability_windows (id, area, day_of_week, start_time, end_time) VALUES
  ('avail-job-mon', 'job', 1, '09:00', '12:00'),
  ('avail-job-tue', 'job', 2, '09:00', '12:00'),
  ('avail-contract-thu', 'contract', 4, '18:00', '20:00'),
  ('avail-project-sat', 'personal_project', 6, '10:00', '12:00'),
  ('avail-edu-sun', 'education', 0, '09:00', '11:00');
