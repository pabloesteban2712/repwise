import { NextResponse } from "next/server";
import { createAnonymousUserId, setAnonymousUserCookie } from "@/lib/anonymousUser";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  setAnonymousUserCookie(response, createAnonymousUserId());
  return response;
}
