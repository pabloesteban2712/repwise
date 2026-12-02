import { NextResponse } from "next/server";
import { createAnonymousUserId, readAnonymousUserId, setAnonymousUserCookie } from "@/lib/anonymousUser";
import { routineRequestSchema } from "@/features/routines/routineSchema";
import {
  createRoutine,
  RoutineServiceError,
} from "@/features/routines/services/routineService";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la petición no es un JSON válido." },
      { status: 400 },
    );
  }

  const parsed = routineRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa la habilidad, el nivel, el tiempo y tu objetivo." },
      { status: 400 },
    );
  }

  try {
    const userId = await readAnonymousUserId() ?? createAnonymousUserId();
    const routine = await createRoutine(parsed.data, userId);
    const response = NextResponse.json(routine);
    setAnonymousUserCookie(response, userId);
    return response;
  } catch (error) {
    if (error instanceof RoutineServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.code === "AI_NOT_CONFIGURED" ? 503 : error.code === "SKILL_NOT_FOUND" ? 404 : 502 },
      );
    }

    return NextResponse.json(
      { error: "Ha ocurrido un error inesperado. Inténtalo de nuevo." },
      { status: 500 },
    );
  }
}
