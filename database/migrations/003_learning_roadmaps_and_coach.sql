CREATE TABLE IF NOT EXISTS career_path_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS learning_profiles (
  user_id uuid PRIMARY KEY,
  experience_level text NOT NULL,
  experience_summary text NOT NULL DEFAULT '',
  target_role text NOT NULL,
  focus_area text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES learning_profiles(user_id) ON DELETE CASCADE,
  title text NOT NULL,
  summary text NOT NULL,
  target_role text NOT NULL,
  experience_level text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS roadmaps_user_status_idx ON roadmaps(user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS roadmap_stages (
  id uuid PRIMARY KEY,
  roadmap_id uuid NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
  position integer NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  UNIQUE (roadmap_id, position)
);

CREATE TABLE IF NOT EXISTS roadmap_tasks (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES learning_profiles(user_id) ON DELETE CASCADE,
  roadmap_id uuid NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
  stage_id uuid NOT NULL REFERENCES roadmap_stages(id) ON DELETE CASCADE,
  position integer NOT NULL,
  title text NOT NULL,
  skill_area text NOT NULL,
  difficulty text NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 10 AND 120),
  objective text NOT NULL,
  challenge text NOT NULL,
  hint text NOT NULL,
  status text NOT NULL DEFAULT 'locked' CHECK (status IN ('locked', 'available', 'completed')),
  completed_at timestamptz,
  UNIQUE (stage_id, position)
);
CREATE INDEX IF NOT EXISTS roadmap_tasks_user_status_idx ON roadmap_tasks(user_id, status);

CREATE TABLE IF NOT EXISTS coach_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES learning_profiles(user_id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Coach de Repwise',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS coach_conversations_user_updated_idx ON coach_conversations(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS coach_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES coach_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES learning_profiles(user_id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS coach_messages_conversation_created_idx ON coach_messages(conversation_id, created_at);
