CREATE TABLE IF NOT EXISTS code_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES learning_profiles(user_id) ON DELETE CASCADE,
  title text NOT NULL,
  objective text NOT NULL,
  language text NOT NULL CHECK (language IN ('python', 'javascript')),
  starter_code text NOT NULL,
  test_cases jsonb NOT NULL CHECK (jsonb_array_length(test_cases) BETWEEN 3 AND 6),
  points integer NOT NULL DEFAULT 25 CHECK (points > 0),
  completed_at timestamptz,
  points_awarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS code_challenges_user_created_idx ON code_challenges(user_id, created_at DESC);
