import { NextResponse } from "next/server";
import { z } from "zod";
import { CodewarsRepositoryError } from "@/features/codewars/services/codewarsRepository";
import { CodewarsVerificationError, verifyCodewarsChallenge } from "@/features/codewars/services/codewarsService";
import { readAnonymousUserId } from "@/lib/anonymousUser";

const verifySchema = z.object({ username: z.string().trim().min(1).max(50), challengeUrl: z.string().url().max(500) });

export async function POST(request: Request) {
  const userId = await readAnonymousUserId();
  if (!userId) return NextResponse.json({ error: "Inicia sesión o continúa como invitado para guardar tus puntos." }, { status: 401 });
  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisa el usuario y el enlace de Codewars." }, { status: 400 });
  try {
    const result = await verifyCodewarsChallenge(userId, parsed.data.username, parsed.data.challengeUrl);
    return NextResponse.json({ ...result, message: result.awarded ? `Reto verificado: +${result.points} puntos.` : "Ese reto ya estaba verificado; no se han sumado puntos otra vez." });
  } catch (error) {
    if (error instanceof CodewarsVerificationError) {
      const status = error.code === "INVALID_INPUT" ? 400 : error.code === "NOT_FOUND" ? 404 : error.code === "NOT_COMPLETED" || error.code === "UNRANKED" ? 422 : 502;
      return NextResponse.json({ error: error.message }, { status });
    }
    if (error instanceof CodewarsRepositoryError) return NextResponse.json({ error: error.message }, { status: 409 });
    if (error instanceof Error && "code" in error && error.code === "23505") {
      return NextResponse.json({ error: "Ese usuario de Codewars ya está vinculado a otro perfil de Repwise." }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo guardar la verificación. Inténtalo otra vez." }, { status: 500 });
  }
}
