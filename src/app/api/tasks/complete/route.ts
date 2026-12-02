import { NextResponse } from "next/server";
import { z } from "zod";
import { completeRoadmapTask } from "@/features/roadmaps/services/roadmapRepository";
import { readAnonymousUserId } from "@/lib/anonymousUser";

const schema = z.object({ taskId: z.string().uuid() });

export async function POST(request: Request) {
  const userId = await readAnonymousUserId();
  if (!userId) return NextResponse.json({ error: "No se encontró tu perfil." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "La tarea seleccionada no es válida." }, { status: 400 });
  try {
    return NextResponse.json(await completeRoadmapTask(userId, parsed.data.taskId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo guardar el progreso." }, { status: 409 });
  }
}
