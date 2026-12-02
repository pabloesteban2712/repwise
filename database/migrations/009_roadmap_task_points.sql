CREATE OR REPLACE FUNCTION unlock_code_challenge_solution(p_user_id uuid, p_challenge_id uuid)
RETURNS TABLE(solution text, points_balance integer, points_spent integer, error_code text)
LANGUAGE plpgsql
AS $$
DECLARE
  challenge_solution text;
  current_balance integer;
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
    COALESCE((SELECT SUM(c.points) FROM code_challenges c WHERE c.user_id = p_user_id AND c.completed_at IS NOT NULL), 0) +
    COALESCE((SELECT SUM(w.points) FROM codewars_completions w WHERE w.user_id = p_user_id), 0) +
    COALESCE((SELECT COUNT(*) * 25 FROM roadmap_tasks t WHERE t.user_id = p_user_id AND t.status = 'completed'), 0) -
    COALESCE((SELECT COUNT(*) * 25 FROM code_challenge_solution_unlocks u WHERE u.user_id = p_user_id), 0)
  )::integer INTO current_balance;

  IF EXISTS (SELECT 1 FROM code_challenge_solution_unlocks u WHERE u.user_id = p_user_id AND u.challenge_id = p_challenge_id) THEN
    RETURN QUERY SELECT challenge_solution, current_balance, 0, NULL::text;
    RETURN;
  END IF;
  IF current_balance < 25 THEN
    RETURN QUERY SELECT NULL::text, current_balance, 0, 'INSUFFICIENT_POINTS'::text;
    RETURN;
  END IF;

  INSERT INTO code_challenge_solution_unlocks (user_id, challenge_id, points_spent)
    VALUES (p_user_id, p_challenge_id, 25);
  RETURN QUERY SELECT challenge_solution, current_balance - 25, 25, NULL::text;
END;
$$;
