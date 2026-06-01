CREATE TABLE work_tasks (
  id TEXT PRIMARY KEY,
  area TEXT NOT NULL CHECK (area IN ('job', 'contract', 'personal_project', 'education')),
  title TEXT NOT NULL,
  details TEXT,
  estimated_hours REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('todo', 'in_progress', 'done', 'archived')) DEFAULT 'todo',
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_work_tasks_area_status ON work_tasks(area, status);
CREATE INDEX idx_work_tasks_due_date ON work_tasks(due_date);
