import { NextResponse } from "next/server";
import { z } from "zod";
import { createAnonymousUserId, readAnonymousUserId, setAnonymousUserCookie } from "@/lib/anonymousUser";
import { saveSession } from "@/features/routines/services/routineRepository";

const sessionSchema = z.object({
  routineId: z.string().uuid(),
  startedAt: z.string().datetime(),
  completedExercises: z.number().int().min(0),
});

export async function POST(request: Request) {
  const parsed = sessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Los datos de la sesión no son válidos." }, { status: 400 });
  try {
    const userId = await readAnonymousUserId() ?? createAnonymousUserId();
    const session = await saveSession(userId, parsed.data);
    const response = NextResponse.json(session, { status: 201 });
    setAnonymousUserCookie(response, userId);
    return response;
  } catch {
    return NextResponse.json({ error: "No se pudo guardar la sesión." }, { status: 500 });
  }
}
