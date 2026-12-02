import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "repwise-user";
const USER_ID_PATTERN = /^[0-9a-f-]{36}$/i;

function signUserId(userId: string) {
  const secret = process.env.AUTH_SESSION_SECRET || process.env.DATABASE_URL || "repwise-local-development-secret";
  return createHmac("sha256", secret).update(userId).digest("base64url");
}

export async function readAnonymousUserId() {
  const cookieStore = await cookies();
  const [userId, signature, ...extra] = cookieStore.get(COOKIE_NAME)?.value.split(".") ?? [];
  if (!userId || !signature || extra.length > 0 || !USER_ID_PATTERN.test(userId)) return null;
  const expected = Buffer.from(signUserId(userId));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received) ? userId : null;
}

export function createAnonymousUserId() {
  return randomUUID();
}

export function setAnonymousUserCookie(response: import("next/server").NextResponse, userId: string) {
  response.cookies.set(COOKIE_NAME, `${userId}.${signUserId(userId)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 60 * 60 * 24 * 365,
  });
}

export function clearAnonymousUserCookie(response: import("next/server").NextResponse) {
  response.cookies.set(COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
}
