import { NextResponse } from "next/server";
import { z } from "zod";
import { roadmapRequestSchema } from "@/features/roadmaps/roadmapSchema";
import { createLearningRoadmap, RoadmapServiceError } from "@/features/roadmaps/services/roadmapService";
import { activateRoadmap } from "@/features/roadmaps/services/roadmapRepository";
import { createAnonymousUserId, readAnonymousUserId, setAnonymousUserCookie } from "@/lib/anonymousUser";

export async function POST(request: Request) {
  const parsed = roadmapRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Completa tu experiencia y el objetivo que quieres alcanzar." }, { status: 400 });
  const userId = await readAnonymousUserId() ?? createAnonymousUserId();
  try {
    await createLearningRoadmap(userId, parsed.data);
    const response = NextResponse.json({ ok: true }, { status: 201 });
    setAnonymousUserCookie(response, userId);
    return response;
  } catch (error) {
    if (error instanceof RoadmapServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.code === "AI_NOT_CONFIGURED" ? 503 : 502 });
    }
    return NextResponse.json({ error: "No se pudo guardar tu roadmap." }, { status: 500 });
  }
}

const switchRoadmapSchema = z.object({ roadmapId: z.string().uuid() });

export async function PATCH(request: Request) {
  const userId = await readAnonymousUserId();
  if (!userId) return NextResponse.json({ error: "Inicia sesión para cambiar de roadmap." }, { status: 401 });
  const parsed = switchRoadmapSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "El roadmap indicado no es válido." }, { status: 400 });
  try {
    const switched = await activateRoadmap(userId, parsed.data.roadmapId);
    if (!switched) return NextResponse.json({ error: "No se encontró ese roadmap." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo cambiar de roadmap." }, { status: 500 });
  }
}
