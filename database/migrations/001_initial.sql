CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  is_ai_generated boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS routines (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  skill_id uuid NOT NULL REFERENCES skills(id),
  title text NOT NULL,
  summary text NOT NULL,
  level text NOT NULL,
  goal text NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS routines_user_created_idx ON routines(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS exercises (
  id uuid PRIMARY KEY,
  routine_id uuid NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  position integer NOT NULL,
  title text NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  objective text NOT NULL,
  challenge text NOT NULL,
  hint text NOT NULL,
  UNIQUE (routine_id, position)
);

CREATE TABLE IF NOT EXISTS training_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  routine_id uuid NOT NULL REFERENCES routines(id),
  started_at timestamptz NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  duration_minutes integer NOT NULL CHECK (duration_minutes >= 0),
  completed_exercises integer NOT NULL CHECK (completed_exercises >= 0),
  total_exercises integer NOT NULL CHECK (total_exercises >= 0)
);
CREATE INDEX IF NOT EXISTS sessions_user_completed_idx ON training_sessions(user_id, completed_at DESC);

