import { getDatabase } from "@/lib/database";
import { getSharedPointsBalance } from "@/features/points/services/pointsRepository";
import type { CodewarsCompletion, CodewarsProgress } from "@/features/codewars/codewarsSchema";

export class CodewarsRepositoryError extends Error {
  constructor(message: string, public readonly code: "USERNAME_CHANGED") {
    super(message);
    this.name = "CodewarsRepositoryError";
  }
}

export async function getCodewarsProgress(userId: string): Promise<CodewarsProgress> {
  const sql = getDatabase();
  const [profiles, totalPoints, completionRows] = await Promise.all([
    sql`SELECT username FROM codewars_profiles WHERE user_id = ${userId} LIMIT 1`,
    getSharedPointsBalance(userId),
    sql`SELECT id, challenge_id AS "challengeId", challenge_slug AS "challengeSlug",
      challenge_name AS "challengeName", challenge_url AS "challengeUrl", rank_id AS "rankId",
      points, completed_at AS "completedAt", COUNT(*) OVER()::int AS "totalCount" FROM codewars_completions
      WHERE user_id = ${userId} ORDER BY completed_at DESC LIMIT 20`,
  ]);
  const completions = completionRows as Array<Omit<CodewarsCompletion, "completedAt"> & { completedAt: string | Date; totalCount: number }>;
  return {
    username: (profiles as Array<{ username: string }>)[0]?.username ?? null,
    totalPoints,
    completedCount: completions[0]?.totalCount ?? 0,
    completions: completions.map((item) => ({
      id: item.id,
      challengeId: item.challengeId,
      challengeSlug: item.challengeSlug,
      challengeName: item.challengeName,
      challengeUrl: item.challengeUrl,
      rankId: item.rankId,
      points: item.points,
      completedAt: new Date(item.completedAt).toISOString(),
    })),
  };
}

export async function saveCodewarsCompletion(input: {
  userId: string; username: string; challengeId: string; challengeSlug: string;
  challengeName: string; challengeUrl: string; rankId: number; points: number; completedAt: Date;
}) {
  const sql = getDatabase();
  const linked = await sql`INSERT INTO codewars_profiles (user_id, username)
    VALUES (${input.userId}, ${input.username})
    ON CONFLICT (user_id) DO UPDATE SET username = EXCLUDED.username
      WHERE lower(codewars_profiles.username) = lower(EXCLUDED.username)
    RETURNING user_id`;
  if (linked.length === 0) {
    throw new CodewarsRepositoryError("Este perfil de Repwise ya está vinculado a otro usuario de Codewars.", "USERNAME_CHANGED");
  }

  const saved = await sql`INSERT INTO codewars_completions
    (user_id, challenge_id, challenge_slug, challenge_name, challenge_url, rank_id, points, completed_at)
    VALUES (${input.userId}, ${input.challengeId}, ${input.challengeSlug}, ${input.challengeName},
      ${input.challengeUrl}, ${input.rankId}, ${input.points}, ${input.completedAt.toISOString()})
    ON CONFLICT (user_id, challenge_id) DO NOTHING RETURNING points`;
  return saved.length > 0;
}
