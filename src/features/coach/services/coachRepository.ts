import { getDatabase } from "@/lib/database";
import type { CoachMessage, LearnerProfile } from "@/features/roadmaps/roadmapSchema";

export async function getCoachContext(userId: string) {
  const sql = getDatabase();
  const profiles = await sql`SELECT experience_level AS "experienceLevel", experience_summary AS "experienceSummary",
    target_role AS "targetRole", focus_area AS "focusArea" FROM learning_profiles WHERE user_id = ${userId} LIMIT 1` as LearnerProfile[];
  if (!profiles[0]) throw new Error("Crea tu perfil y roadmap antes de usar el coach.");
  const tasks = await sql`SELECT t.title, t.status FROM roadmap_tasks AS t
    JOIN roadmaps AS r ON r.id = t.roadmap_id
    WHERE t.user_id = ${userId} AND r.status = 'active'
      AND t.status IN ('available', 'completed')
    ORDER BY t.completed_at DESC NULLS FIRST LIMIT 6` as Array<{ title: string; status: string }>;
  return { profile: profiles[0], tasks };
}

export async function getOrCreateConversation(userId: string, conversationId?: string) {
  const sql = getDatabase();
  if (conversationId) {
    const rows = await sql`SELECT id FROM coach_conversations WHERE id = ${conversationId} AND user_id = ${userId} LIMIT 1`;
    if (!rows[0]) throw new Error("No se encontró esta conversación.");
    return conversationId;
  }
  const rows = await sql`INSERT INTO coach_conversations (user_id) VALUES (${userId}) RETURNING id`;
  return rows[0].id as string;
}

export async function saveCoachMessage(userId: string, conversationId: string, role: "user" | "assistant", content: string) {
  const sql = getDatabase();
  await sql`INSERT INTO coach_messages (conversation_id, user_id, role, content)
    SELECT c.id, ${userId}, ${role}, ${content} FROM coach_conversations c
    WHERE c.id = ${conversationId} AND c.user_id = ${userId}`;
  await sql`UPDATE coach_conversations SET updated_at = NOW(),
    title = CASE WHEN title = 'Coach de Repwise' THEN ${content.slice(0, 60)} ELSE title END
    WHERE id = ${conversationId} AND user_id = ${userId}`;
}

export async function listRecentCoachMessages(userId: string, conversationId: string, limit = 12): Promise<CoachMessage[]> {
  const sql = getDatabase();
  const rows = await sql`SELECT m.id, m.role, m.content, m.created_at AS "createdAt"
    FROM coach_messages m JOIN coach_conversations c ON c.id = m.conversation_id
    WHERE m.user_id = ${userId} AND c.user_id = ${userId} AND c.id = ${conversationId}
    ORDER BY m.created_at DESC LIMIT ${limit}` as Array<Omit<CoachMessage, "createdAt"> & { createdAt: string | Date }>;
  return rows.reverse().map((row) => ({ ...row, createdAt: new Date(row.createdAt).toISOString() }));
}

export async function findLatestCoachConversation(userId: string) {
  const sql = getDatabase();
  const rows = await sql`SELECT id FROM coach_conversations WHERE user_id = ${userId}
    ORDER BY updated_at DESC LIMIT 1`;
  return rows[0]?.id as string | undefined;
}
