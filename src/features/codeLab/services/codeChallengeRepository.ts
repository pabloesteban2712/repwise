import { getDatabase } from "@/lib/database";
import { getSharedPointsBalance } from "@/features/points/services/pointsRepository";
import type { CodeChallengeDraft, CodeChallengeTest, CodeLabData } from "@/features/codeLab/codeChallengeSchema";

type StoredCodeChallenge = {
  id: string; title: string; objective: string; language: "python" | "javascript";
  starterCode: string; solutionUnlocked: boolean; solutionAvailable: boolean; points: number; completedAt: string | Date | null; createdAt: string | Date;
};

export async function listCodeChallenges(userId: string): Promise<CodeLabData> {
  const sql = getDatabase();
  const [challenges, totalPoints] = await Promise.all([
    sql`SELECT id, title, objective, language, starter_code AS "starterCode", points,
      completed_at AS "completedAt", created_at AS "createdAt",
      solution IS NOT NULL AS "solutionAvailable",
      EXISTS (SELECT 1 FROM code_challenge_solution_unlocks u WHERE u.challenge_id = code_challenges.id AND u.user_id = code_challenges.user_id) AS "solutionUnlocked"
      FROM code_challenges
      WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 50`,
    getSharedPointsBalance(userId),
  ]);
  return {
    challenges: (challenges as unknown as StoredCodeChallenge[]).map((item) => ({
      id: item.id, title: item.title, objective: item.objective, language: item.language,
      starterCode: item.starterCode, solutionUnlocked: item.solutionUnlocked,
      solutionAvailable: item.solutionAvailable, points: item.points,
      completedAt: item.completedAt ? new Date(item.completedAt).toISOString() : null,
      createdAt: new Date(item.createdAt).toISOString(),
    })),
    totalPoints,
  };
}

export async function saveCodeChallenge(userId: string, draft: CodeChallengeDraft) {
  const sql = getDatabase();
  const rows = await sql`INSERT INTO code_challenges
    (user_id, title, objective, language, starter_code, solution, test_cases, points)
    VALUES (${userId}, ${draft.title}, ${draft.objective}, ${draft.language}, ${draft.starterCode},
      ${draft.solution}, ${JSON.stringify(draft.testCases)}::jsonb, 25)
    RETURNING id`;
  return rows[0]?.id as string | undefined;
}

export async function findCodeChallenge(userId: string, challengeId: string) {
  const sql = getDatabase();
  const rows = await sql`SELECT id, language, test_cases AS "testCases", points, completed_at AS "completedAt"
    FROM code_challenges WHERE user_id = ${userId} AND id = ${challengeId} LIMIT 1` as Array<{
      id: string; language: "python" | "javascript"; testCases: CodeChallengeTest[] | string;
      points: number; completedAt: string | Date | null;
    }>;
  const challenge = rows[0];
  if (!challenge) return null;
  const testCases = typeof challenge.testCases === "string" ? JSON.parse(challenge.testCases) as CodeChallengeTest[] : challenge.testCases;
  return { ...challenge, testCases, completedAt: challenge.completedAt ? new Date(challenge.completedAt).toISOString() : null };
}

export async function awardCodeChallenge(userId: string, challengeId: string) {
  const sql = getDatabase();
  const rows = await sql`SELECT award_code_challenge_points(${userId}::uuid, ${challengeId}::uuid) AS points` as Array<{ points: number }>;
  return rows[0]?.points ?? 0;
}

export async function unlockCodeChallengeSolution(userId: string, challengeId: string) {
  const sql = getDatabase();
  const rows = await sql`SELECT * FROM unlock_code_challenge_solution(${userId}::uuid, ${challengeId}::uuid)` as Array<{
    solution: string | null; points_balance: number; points_spent: number; error_code: string | null;
  }>;
  return rows[0] ?? { solution: null, points_balance: 0, points_spent: 0, error_code: "NOT_FOUND" };
}

