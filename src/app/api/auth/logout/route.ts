import { NextResponse } from "next/server";
import { clearAnonymousUserCookie } from "@/lib/anonymousUser";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  clearAnonymousUserCookie(response);
  return response;
}
