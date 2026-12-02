import { getDatabase } from "@/lib/database";
import type { CareerPathOption, LearnerProfile, LearningRoadmap, RoadmapDraft, RoadmapOption, RoadmapRequest, RoadmapTask } from "@/features/roadmaps/roadmapSchema";
import type { SessionRecord } from "@/features/routines/routineSchema";

export async function listCareerPathOptions(): Promise<CareerPathOption[]> {
  const sql = getDatabase();
  return await sql`SELECT id, slug, name, description FROM career_path_options
    WHERE active = true ORDER BY sort_order, name` as CareerPathOption[];
}

export async function saveCareerPathOptions(options: Array<Omit<CareerPathOption, "id">>) {
  const sql = getDatabase();
  const rows = options.map((option, index) => ({ ...option, sortOrder: index + 1 }));
  await sql`WITH disabled AS (UPDATE career_path_options SET active = false WHERE active = true)
    INSERT INTO career_path_options (slug, name, description, active, sort_order)
    SELECT p.slug, p.name, p.description, true, p."sortOrder"
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
      AS p(slug text, name text, description text, "sortOrder" int)
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
      active = true, sort_order = EXCLUDED.sort_order`;
  return listCareerPathOptions();
}

export async function saveRoadmap(userId: string, input: RoadmapRequest, draft: RoadmapDraft) {
  const sql = getDatabase();
  const roadmapId = crypto.randomUUID();
  const stages = draft.stages.map((stage, index) => ({ id: crypto.randomUUID(), position: index + 1, title: stage.title, summary: stage.summary }));
  const tasks = draft.stages.flatMap((stage, stageIndex) => stage.tasks.map((task, index) => ({
    id: crypto.randomUUID(), stageId: stages[stageIndex].id, position: index + 1,
    title: task.title, skillArea: task.skillArea, difficulty: task.difficulty,
    durationMinutes: task.durationMinutes, objective: task.objective,
    challenge: task.challenge, hint: task.hint,
    status: stageIndex === 0 && index === 0 ? "available" : "locked",
  })));
  await sql`WITH profile_saved AS (
      INSERT INTO learning_profiles (user_id, experience_level, experience_summary, target_role, focus_area)
      VALUES (${userId}, ${input.experienceLevel}, ${input.experienceSummary}, ${input.targetRole}, ${input.focusArea})
      ON CONFLICT (user_id) DO UPDATE SET experience_level = EXCLUDED.experience_level,
        experience_summary = EXCLUDED.experience_summary, target_role = EXCLUDED.target_role,
        focus_area = EXCLUDED.focus_area, updated_at = NOW()
      RETURNING user_id
    ), archived AS (
      UPDATE roadmaps SET status = 'archived' WHERE user_id = ${userId} AND status = 'active'
    ), roadmap_saved AS (
      INSERT INTO roadmaps (id, user_id, title, summary, target_role, experience_level)
      SELECT ${roadmapId}, user_id, ${draft.title}, ${draft.summary}, ${input.targetRole}, ${input.experienceLevel}
      FROM profile_saved RETURNING id
    ), stages_saved AS (
      INSERT INTO roadmap_stages (id, roadmap_id, position, title, summary)
      SELECT s.id, r.id, s.position, s.title, s.summary
      FROM roadmap_saved r CROSS JOIN jsonb_to_recordset(${JSON.stringify(stages)}::jsonb)
        AS s(id uuid, position int, title text, summary text)
      RETURNING id
    )
    INSERT INTO roadmap_tasks (id, user_id, roadmap_id, stage_id, position, title, skill_area,
      difficulty, duration_minutes, objective, challenge, hint, status)
    SELECT t.id, ${userId}, r.id, t."stageId", t.position, t.title, t."skillArea", t.difficulty,
      t."durationMinutes", t.objective, t.challenge, t.hint, t.status
    FROM roadmap_saved r CROSS JOIN jsonb_to_recordset(${JSON.stringify(tasks)}::jsonb)
      AS t(id uuid, "stageId" uuid, position int, title text, "skillArea" text, difficulty text,
        "durationMinutes" int, objective text, challenge text, hint text, status text)`;
}

export async function findLearnerProfile(userId: string): Promise<LearnerProfile | null> {
  const sql = getDatabase();
  const rows = await sql`SELECT experience_level AS "experienceLevel", experience_summary AS "experienceSummary",
    target_role AS "targetRole", focus_area AS "focusArea" FROM learning_profiles WHERE user_id = ${userId} LIMIT 1` as LearnerProfile[];
  return rows[0] ?? null;
}

export async function findActiveRoadmap(userId: string): Promise<LearningRoadmap | null> {
  const sql = getDatabase();
  const roadmaps = await sql`SELECT id, title, summary, target_role AS "targetRole",
    experience_level AS "experienceLevel" FROM roadmaps WHERE user_id = ${userId} AND status = 'active'
    ORDER BY created_at DESC LIMIT 1` as Array<Omit<LearningRoadmap, "stages">>;
  const roadmap = roadmaps[0];
  if (!roadmap) return null;
  const stages = await sql`SELECT id, position, title, summary FROM roadmap_stages
    WHERE roadmap_id = ${roadmap.id} ORDER BY position` as Array<{ id: string; position: number; title: string; summary: string }>;
  const tasks = await sql`SELECT id, stage_id AS "stageId", title, skill_area AS "skillArea",
    difficulty, duration_minutes AS "durationMinutes", objective, challenge, hint, status,
    completed_at AS "completedAt" FROM roadmap_tasks WHERE roadmap_id = ${roadmap.id}
    ORDER BY stage_id, position` as Array<RoadmapTask & { stageId: string; completedAt: string | Date | null }>;
  return {
    ...roadmap,
    stages: stages.map((stage) => ({
      ...stage,
      tasks: tasks.filter((task) => task.stageId === stage.id).map((task) => ({
        id: task.id, title: task.title, skillArea: task.skillArea, difficulty: task.difficulty,
        durationMinutes: task.durationMinutes, objective: task.objective, challenge: task.challenge,
        hint: task.hint, status: task.status, completedAt: task.completedAt ? new Date(task.completedAt).toISOString() : null,
      })),
    })),
  };
}

export async function listUserRoadmaps(userId: string): Promise<RoadmapOption[]> {
  const sql = getDatabase();
  return await sql`SELECT id, title, target_role AS "targetRole", status FROM roadmaps
    WHERE user_id = ${userId} ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END, created_at DESC` as RoadmapOption[];
}

export async function activateRoadmap(userId: string, roadmapId: string) {
  const sql = getDatabase();
  const rows = await sql`WITH chosen AS (
      SELECT id, target_role, experience_level FROM roadmaps WHERE id = ${roadmapId} AND user_id = ${userId}
    ), archived AS (
      UPDATE roadmaps SET status = 'archived'
      WHERE user_id = ${userId} AND status = 'active' AND id <> ${roadmapId}
        AND EXISTS (SELECT 1 FROM chosen)
      RETURNING id
    ), activated AS (
      UPDATE roadmaps AS r SET status = 'active'
      FROM chosen AS c WHERE r.id = c.id AND r.user_id = ${userId}
      RETURNING r.target_role AS "targetRole", r.experience_level AS "experienceLevel"
    )
    UPDATE learning_profiles AS p SET target_role = a."targetRole",
      experience_level = a."experienceLevel", focus_area = a."targetRole", updated_at = NOW()
    FROM activated AS a WHERE p.user_id = ${userId} RETURNING p.user_id`;
  return rows.length > 0;
}

export async function completeRoadmapTask(userId: string, taskId: string) {
  const sql = getDatabase();
  const completed = await sql`UPDATE roadmap_tasks SET status = 'completed', completed_at = NOW()
    WHERE id = ${taskId} AND user_id = ${userId} AND status = 'available'
      AND EXISTS (SELECT 1 FROM roadmaps r WHERE r.id = roadmap_tasks.roadmap_id AND r.user_id = ${userId} AND r.status = 'active')
    RETURNING roadmap_id AS "roadmapId", id`;
  if (completed.length === 0) throw new Error("La tarea no está disponible o ya se completó.");
  const unlocked = await sql`UPDATE roadmap_tasks SET status = 'available'
    WHERE id = (SELECT t.id FROM roadmap_tasks t JOIN roadmap_stages s ON s.id = t.stage_id
      WHERE t.user_id = ${userId} AND t.roadmap_id = ${completed[0].roadmapId} AND t.status = 'locked'
      ORDER BY s.position, t.position LIMIT 1)
    RETURNING id`;
  return { completedTaskId: taskId, nextTaskId: unlocked[0]?.id ?? null };
}

export async function listRoadmapActivity(userId: string): Promise<SessionRecord[]> {
  const sql = getDatabase();
  const rows = await sql`SELECT t.id, t.title AS "routineTitle", t.skill_area AS skill,
    t.completed_at AS "completedAt", t.duration_minutes AS "durationMinutes",
    1::int AS "completedExercises", 1::int AS "totalExercises"
    FROM roadmap_tasks t WHERE t.user_id = ${userId} AND t.status = 'completed'
    ORDER BY t.completed_at DESC` as Array<Omit<SessionRecord, "completedAt"> & { completedAt: string | Date }>;
  return rows.map((row) => ({ ...row, completedAt: new Date(row.completedAt).toISOString() }));
}
