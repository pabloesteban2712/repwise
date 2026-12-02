import { NextResponse } from "next/server";
import { z } from "zod";
import { renderCompletionCertificate } from "@/features/roadmaps/services/certificateRenderService";

const certificateSchema = z.object({
  title: z.string().trim().min(1).max(60),
  targetRole: z.string().trim().min(1).max(100),
  completedAt: z.string().datetime(),
});

export async function POST(request: Request) {
  const parsed = certificateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Los datos del certificado no son válidos." }, { status: 400 });
  try {
    const svg = await renderCompletionCertificate(parsed.data);
    return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo generar el certificado." }, { status: 500 });
  }
}
