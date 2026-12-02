import { NextResponse } from "next/server";
import { z } from "zod";
import { CoachServiceError, startCoachReply } from "@/features/coach/services/coachService";
import { readAnonymousUserId } from "@/lib/anonymousUser";

const schema = z.object({
  message: z.string().trim().min(1).max(2000),
  conversationId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  const userId = await readAnonymousUserId();
  if (!userId) return NextResponse.json({ error: "Completa primero tu perfil de aprendizaje." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Escribe un mensaje de hasta 2000 caracteres." }, { status: 400 });
  try {
    const { result, conversationId } = await startCoachReply(userId, parsed.data.message, parsed.data.conversationId);
    return result.toTextStreamResponse({ headers: { "X-Conversation-Id": conversationId } });
  } catch (error) {
    if (error instanceof CoachServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.code === "AI_NOT_CONFIGURED" ? 503 : 502 });
    }
    return NextResponse.json({ error: "No se pudo iniciar la conversación." }, { status: 500 });
  }
}
