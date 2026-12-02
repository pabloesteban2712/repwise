import { NextResponse } from "next/server";
import { listSkills } from "@/features/routines/services/routineRepository";

export async function GET() {
  try {
    return NextResponse.json(await listSkills());
  } catch {
    return NextResponse.json({ error: "No se pudo cargar el catálogo de habilidades." }, { status: 503 });
  }
}
