ALTER TABLE code_challenges
  ADD COLUMN IF NOT EXISTS points_awarded boolean NOT NULL DEFAULT false;

-- Preserve points earned by solving a challenge before viewing its solution.
-- Challenges completed by revealing their solution are completed, but unpaid.
UPDATE code_challenges c SET points_awarded = true
WHERE c.completed_at IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM code_challenge_solution_unlocks u
    WHERE u.user_id = c.user_id AND u.challenge_id = c.id
      AND u.unlocked_at >= c.completed_at
  );

CREATE OR REPLACE FUNCTION award_code_challenge_points(p_user_id uuid, p_challenge_id uuid)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  awarded integer;
BEGIN
  PERFORM 1 FROM learning_profiles WHERE user_id = p_user_id FOR UPDATE;
  UPDATE code_challenges SET completed_at = COALESCE(completed_at, now()), points_awarded = true
    WHERE id = p_challenge_id AND user_id = p_user_id AND completed_at IS NULL
    RETURNING points INTO awarded;
  RETURN COALESCE(awarded, 0);
END;
$$;

CREATE OR REPLACE FUNCTION unlock_code_challenge_solution(p_user_id uuid, p_challenge_id uuid)
RETURNS TABLE(solution text, points_balance integer, points_spent integer, error_code text)
LANGUAGE plpgsql
AS $$
DECLARE
  challenge_solution text;
  current_balance integer;
  points_spent_now integer := 0;
BEGIN
  PERFORM 1 FROM learning_profiles WHERE user_id = p_user_id FOR UPDATE;

  SELECT c.solution INTO challenge_solution FROM code_challenges c
    WHERE c.id = p_challenge_id AND c.user_id = p_user_id;
  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::text, 0, 0, 'NOT_FOUND'::text;
    RETURN;
  END IF;
  IF challenge_solution IS NULL THEN
    RETURN QUERY SELECT NULL::text, 0, 0, 'SOLUTION_UNAVAILABLE'::text;
    RETURN;
  END IF;

  SELECT GREATEST(0,
    COALESCE((SELECT SUM(c.points) FROM code_challenges c WHERE c.user_id = p_user_id AND c.points_awarded), 0) +
    COALESCE((SELECT SUM(w.points) FROM codewars_completions w WHERE w.user_id = p_user_id), 0) +
    COALESCE((SELECT COUNT(*) * 25 FROM roadmap_tasks t WHERE t.user_id = p_user_id AND t.status = 'completed'), 0) -
    COALESCE((SELECT COUNT(*) * 25 FROM code_challenge_solution_unlocks u WHERE u.user_id = p_user_id), 0)
  )::integer INTO current_balance;

  IF EXISTS (SELECT 1 FROM code_challenge_solution_unlocks u WHERE u.user_id = p_user_id AND u.challenge_id = p_challenge_id) THEN
    UPDATE code_challenges SET completed_at = COALESCE(completed_at, now())
      WHERE id = p_challenge_id AND user_id = p_user_id;
  ELSE
    IF current_balance < 25 THEN
      RETURN QUERY SELECT NULL::text, current_balance, 0, 'INSUFFICIENT_POINTS'::text;
      RETURN;
    END IF;

    INSERT INTO code_challenge_solution_unlocks (user_id, challenge_id, points_spent)
      VALUES (p_user_id, p_challenge_id, 25);
    points_spent_now := 25;
    UPDATE code_challenges SET completed_at = COALESCE(completed_at, now())
      WHERE id = p_challenge_id AND user_id = p_user_id;
  END IF;

  SELECT GREATEST(0,
    COALESCE((SELECT SUM(c.points) FROM code_challenges c WHERE c.user_id = p_user_id AND c.points_awarded), 0) +
    COALESCE((SELECT SUM(w.points) FROM codewars_completions w WHERE w.user_id = p_user_id), 0) +
    COALESCE((SELECT COUNT(*) * 25 FROM roadmap_tasks t WHERE t.user_id = p_user_id AND t.status = 'completed'), 0) -
    COALESCE((SELECT COUNT(*) * 25 FROM code_challenge_solution_unlocks u WHERE u.user_id = p_user_id), 0)
  )::integer INTO current_balance;

  RETURN QUERY SELECT challenge_solution, current_balance, points_spent_now, NULL::text;
END;
$$;
