import { getDatabase } from "@/lib/database";
import type { Routine, SessionRecord, Skill } from "@/features/routines/routineSchema";

export async function listSkills(): Promise<Skill[]> {
  const sql = getDatabase();
  return await sql`SELECT id, slug, name, description FROM skills WHERE active = true ORDER BY sort_order, name` as Skill[];
}

export async function saveGeneratedSkills(skills: Array<Pick<Skill, "slug" | "name" | "description">>): Promise<Skill[]> {
  const sql = getDatabase();
  const values = skills.map((skill, index) => ({ ...skill, sortOrder: index + 1 }));
  await sql`WITH disabled AS (
      UPDATE skills SET active = false WHERE is_ai_generated = true
    )
    INSERT INTO skills (slug, name, description, active, sort_order, is_ai_generated)
    SELECT s.slug, s.name, s.description, true, s."sortOrder", true
    FROM jsonb_to_recordset(${JSON.stringify(values)}::jsonb)
      AS s(slug text, name text, description text, "sortOrder" int)
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
      active = true, sort_order = EXCLUDED.sort_order, is_ai_generated = true`;
  return listSkills();
}

export async function findSkill(skillId: string): Promise<Skill | null> {
  const sql = getDatabase();
  const rows = await sql`SELECT id, slug, name, description FROM skills WHERE id = ${skillId} AND active = true LIMIT 1` as Skill[];
  return rows[0] ?? null;
}

export async function saveRoutine(userId: string, routine: Routine) {
  const sql = getDatabase();
  const exercises = routine.exercises.map((exercise, index) => ({
    id: exercise.id, position: index + 1, title: exercise.title,
    durationMinutes: exercise.durationMinutes, objective: exercise.objective,
    challenge: exercise.challenge, hint: exercise.hint,
  }));
  await sql`WITH new_routine AS (
      INSERT INTO routines (id, user_id, skill_id, title, summary, level, goal, duration_minutes)
      VALUES (${routine.id}, ${userId}, ${routine.skillId}, ${routine.title}, ${routine.summary}, ${routine.level}, ${routine.goal}, ${routine.totalMinutes})
      RETURNING id
    )
    INSERT INTO exercises (id, routine_id, position, title, duration_minutes, objective, challenge, hint)
    SELECT e.id, r.id, e.position, e.title, e."durationMinutes", e.objective, e.challenge, e.hint
    FROM new_routine r CROSS JOIN jsonb_to_recordset(${JSON.stringify(exercises)}::jsonb)
      AS e(id uuid, position int, title text, "durationMinutes" int, objective text, challenge text, hint text)`;
}

export async function listRecentSessions(userId: string): Promise<SessionRecord[]> {
  const sql = getDatabase();
  const rows = await sql`SELECT s.id, r.title AS "routineTitle", sk.name AS skill,
      s.completed_at AS "completedAt", s.duration_minutes AS "durationMinutes",
      s.completed_exercises AS "completedExercises", s.total_exercises AS "totalExercises"
    FROM training_sessions s JOIN routines r ON r.id = s.routine_id
    JOIN skills sk ON sk.id = r.skill_id WHERE s.user_id = ${userId}
    ORDER BY s.completed_at DESC` as Array<Omit<SessionRecord, "completedAt"> & { completedAt: string | Date }>;
  return rows.map((row) => ({ ...row, completedAt: new Date(row.completedAt).toISOString() }));
}

export async function saveSession(userId: string, session: {
  routineId: string; startedAt: string; completedExercises: number;
}) {
  const sql = getDatabase();
  const rows = await sql`INSERT INTO training_sessions
    (user_id, routine_id, started_at, completed_at, duration_minutes, completed_exercises, total_exercises)
    SELECT ${userId}, r.id, ${session.startedAt}, NOW(), r.duration_minutes, ${session.completedExercises},
      (SELECT COUNT(*)::int FROM exercises e WHERE e.routine_id = r.id)
    FROM routines r WHERE r.id = ${session.routineId} AND r.user_id = ${userId}
    RETURNING id, completed_at AS "completedAt"`;
  if (rows.length === 0) throw new Error("No se encontró la rutina de este usuario.");
  return rows[0];
}

export async function findLatestRoutine(userId: string): Promise<Routine | null> {
  const sql = getDatabase();
  const rows = await sql`SELECT r.id, r.title, r.summary, r.duration_minutes AS "totalMinutes",
      r.skill_id AS "skillId", sk.name AS skill, r.level, r.goal
    FROM routines r JOIN skills sk ON sk.id = r.skill_id WHERE r.user_id = ${userId}
    ORDER BY r.created_at DESC LIMIT 1` as Array<Omit<Routine, "exercises"> & { level: string; goal: string }>;
  const routine = rows[0];
  if (!routine) return null;
  const exercises = await sql`SELECT e.id, e.title, e.duration_minutes AS "durationMinutes",
      e.objective, e.challenge, e.hint, sk.name AS skill
    FROM exercises e JOIN routines r ON r.id = e.routine_id JOIN skills sk ON sk.id = r.skill_id
    WHERE e.routine_id = ${routine.id} ORDER BY e.position` as Routine["exercises"];
  return { ...routine, exercises };
}
