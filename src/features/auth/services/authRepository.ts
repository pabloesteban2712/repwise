import { getDatabase } from "@/lib/database";

export type AuthUser = { id: string; email: string; passwordHash: string };

export async function findUserByEmail(email: string): Promise<AuthUser | null> {
  const sql = getDatabase();
  const rows = await sql`SELECT id, email, password_hash AS "passwordHash"
    FROM auth_users WHERE email = ${email} LIMIT 1` as AuthUser[];
  return rows[0] ?? null;
}

export async function createUser(email: string, passwordHash: string): Promise<AuthUser | null> {
  const sql = getDatabase();
  const rows = await sql`INSERT INTO auth_users (email, password_hash)
    VALUES (${email}, ${passwordHash}) ON CONFLICT (email) DO NOTHING
    RETURNING id, email, password_hash AS "passwordHash"` as AuthUser[];
  return rows[0] ?? null;
}
