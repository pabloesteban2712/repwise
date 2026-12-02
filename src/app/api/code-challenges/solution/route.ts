import { NextResponse } from "next/server";
import { z } from "zod";
import { getSharedPointsBalance } from "@/features/points/services/pointsRepository";
import { unlockCodeChallengeSolutionForUser } from "@/features/codeLab/services/codeChallengeService";
import { readAnonymousUserId } from "@/lib/anonymousUser";

const unlockSchema = z.object({ challengeId: z.string().uuid() });

export async function POST(request: Request) {
  const userId = await readAnonymousUserId();
  if (!userId) return NextResponse.json({ error: "Inicia sesión para consultar tus puntos." }, { status: 401 });
  const parsed = unlockSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "El reto no tiene un formato válido." }, { status: 400 });

  try {
    const result = await unlockCodeChallengeSolutionForUser(userId, parsed.data.challengeId);
    if (result.error_code === "NOT_FOUND") return NextResponse.json({ error: "No se encontró este reto." }, { status: 404 });
    if (result.error_code === "SOLUTION_UNAVAILABLE") return NextResponse.json({ error: "Este reto antiguo no tiene una solución guardada. Genera uno nuevo para usar esta opción." }, { status: 409 });
    if (result.error_code === "INSUFFICIENT_POINTS") {
      const currentBalance = await getSharedPointsBalance(userId);
      if (currentBalance >= 25) {
        return NextResponse.json({ error: "Tu saldo sí incluye puntos, pero la base de datos aún no aplica la migración 009_roadmap_task_points.sql. Ejecútala en Neon para poder canjearlos." }, { status: 503 });
      }
      return NextResponse.json({ error: `Necesitas 25 puntos para desbloquear la solución. Tienes ${currentBalance}.` }, { status: 402, headers: { "X-Code-Points": String(currentBalance) } });
    }
    return NextResponse.json({ solution: result.solution, pointsBalance: result.points_balance, pointsSpent: result.points_spent, completed: true });
  } catch {
    return NextResponse.json({ error: "No se pudo desbloquear la solución. Ejecuta la migración 007_code_lab_solutions.sql." }, { status: 500 });
  }
}
