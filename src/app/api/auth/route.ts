import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthServiceError, registerWithPassword, signInWithPassword } from "@/features/auth/services/authService";
import { setAnonymousUserCookie } from "@/lib/anonymousUser";

const credentialsSchema = z.object({
  mode: z.enum(["login", "register"]),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(10).max(128),
});

export async function POST(request: Request) {
  const parsed = credentialsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Escribe un email válido y una contraseña de al menos 10 caracteres." }, { status: 400 });
  }

  try {
    const user = parsed.data.mode === "register"
      ? await registerWithPassword(parsed.data.email, parsed.data.password)
      : await signInWithPassword(parsed.data.email, parsed.data.password);
    const response = NextResponse.json({ ok: true });
    setAnonymousUserCookie(response, user.id);
    return response;
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.code === "EMAIL_IN_USE" ? 409 : 401 });
    }
    return NextResponse.json({ error: "No se pudo completar el acceso. Inténtalo otra vez." }, { status: 500 });
  }
}
