CREATE TABLE education_topics (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE education_curriculums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  goal TEXT,
  status TEXT NOT NULL CHECK (status IN ('planned', 'active', 'completed', 'archived')) DEFAULT 'planned',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE education_curriculum_items (
  id TEXT PRIMARY KEY,
  curriculum_id TEXT NOT NULL REFERENCES education_curriculums(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('article', 'book', 'video', 'course', 'project', 'exercise', 'other')) DEFAULT 'other',
  url TEXT,
  estimated_hours REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('todo', 'in_progress', 'done')) DEFAULT 'todo',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE daily_practice_questions (
  id TEXT PRIMARY KEY,
  topic_id TEXT REFERENCES education_topics(id),
  curriculum_id TEXT REFERENCES education_curriculums(id),
  question TEXT NOT NULL,
  answer TEXT,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  due_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new', 'answered', 'skipped')) DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_education_topics_priority ON education_topics(priority);
CREATE INDEX idx_curriculum_items_curriculum ON education_curriculum_items(curriculum_id, position);
CREATE INDEX idx_daily_questions_due_status ON daily_practice_questions(due_date, status);
