CREATE TABLE IF NOT EXISTS codewars_profiles (
  user_id uuid PRIMARY KEY REFERENCES learning_profiles(user_id) ON DELETE CASCADE,
  username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS codewars_profiles_username_idx ON codewars_profiles (lower(username));

CREATE TABLE IF NOT EXISTS codewars_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES learning_profiles(user_id) ON DELETE CASCADE,
  challenge_id text NOT NULL,
  challenge_slug text NOT NULL,
  challenge_name text NOT NULL,
  challenge_url text NOT NULL,
  rank_id integer NOT NULL,
  points integer NOT NULL CHECK (points > 0),
  completed_at timestamptz NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_id)
);
CREATE INDEX IF NOT EXISTS codewars_completions_user_date_idx ON codewars_completions(user_id, completed_at DESC);
