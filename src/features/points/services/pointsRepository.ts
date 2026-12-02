import { getDatabase } from "@/lib/database";

export async function getSharedPointsBalance(userId: string) {
  const sql = getDatabase();
  const rows = await sql`SELECT GREATEST(0,
    COALESCE((SELECT SUM(c.points) FROM code_challenges c WHERE c.user_id = ${userId} AND c.points_awarded), 0) +
    COALESCE((SELECT SUM(w.points) FROM codewars_completions w WHERE w.user_id = ${userId}), 0) +
    COALESCE((SELECT COUNT(*) * 25 FROM roadmap_tasks t WHERE t.user_id = ${userId} AND t.status = 'completed'), 0) -
    COALESCE((SELECT COUNT(*) * 25 FROM code_challenge_solution_unlocks u WHERE u.user_id = ${userId}), 0)
  )::int AS points` as Array<{ points: number }>;
  return Number(rows[0]?.points ?? 0);
}
