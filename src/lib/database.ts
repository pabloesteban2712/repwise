import { neon } from "@neondatabase/serverless";

export function getDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL. Configura la conexión PostgreSQL en .env.local.");
  return neon(url);
}