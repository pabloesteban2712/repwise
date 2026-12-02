import { NextResponse } from "next/server";
import { z } from "zod";
import { CodeChallengeExecutionError } from "@/features/codeLab/services/codeChallengeRunner";
import { runCodeChallenge } from "@/features/codeLab/services/codeChallengeService";
import { readAnonymousUserId } from "@/lib/anonymousUser";

const runSchema = z.object({ challengeId: z.string().uuid(), sourceCode: z.string().min(1).max(12000) });

export async function POST(request: Request) {
  const userId = await readAnonymousUserId();
  if (!userId) return NextResponse.json({ error: "Inicia sesión para guardar los puntos de este reto." }, { status: 401 });
  const parsed = runSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "El código o el reto no tienen un formato válido." }, { status: 400 });
  try {
    return NextResponse.json(await runCodeChallenge(userId, parsed.data.challengeId, parsed.data.sourceCode));
  } catch (error) {
    if (error instanceof CodeChallengeExecutionError) {
      const status = error.code === "INVALID_INPUT" ? 400 : error.code === "NOT_FOUND" ? 404 : error.code === "RUNNER_BUSY" ? 503 : 502;
      return NextResponse.json({ error: error.message }, { status });
    }
    return NextResponse.json({ error: "No se pudo ejecutar el reto. Inténtalo otra vez." }, { status: 500 });
  }
}
