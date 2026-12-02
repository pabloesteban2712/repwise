import { z } from "zod";
import { saveCodewarsCompletion } from "@/features/codewars/services/codewarsRepository";

const userSchema = z.object({ username: z.string() }).passthrough();
const challengeSchema = z.object({
  id: z.string(), slug: z.string(), name: z.string(), url: z.string().url(),
  rank: z.object({ id: z.number().int() }).nullable().optional(),
}).passthrough();
const completedChallengesSchema = z.object({
  totalPages: z.number().int().nonnegative(),
  data: z.array(z.object({
    id: z.string(), slug: z.string(), completedAt: z.string().datetime(),
  }).passthrough()),
}).passthrough();

export class CodewarsVerificationError extends Error {
  constructor(message: string, public readonly code: "INVALID_INPUT" | "NOT_FOUND" | "NOT_COMPLETED" | "UNRANKED" | "UPSTREAM") {
    super(message);
    this.name = "CodewarsVerificationError";
  }
}

function parseChallengeSlug(challengeUrl: string) {
  let url: URL;
  try { url = new URL(challengeUrl); } catch { throw new CodewarsVerificationError("Pega el enlace de una kata de Codewars.", "INVALID_INPUT"); }
  if (!["codewars.com", "www.codewars.com"].includes(url.hostname) || url.protocol !== "https:") {
    throw new CodewarsVerificationError("El enlace debe pertenecer a codewars.com.", "INVALID_INPUT");
  }
  const slug = url.pathname.match(/^\/kata\/([a-z0-9-]+)(?:\/|$)/i)?.[1];
  if (!slug) throw new CodewarsVerificationError("El enlace no parece una kata de Codewars.", "INVALID_INPUT");
  return slug;
}

async function fetchCodewars(path: string) {
  let response: Response;
  try {
    response = await fetch(`https://www.codewars.com/api/v1${path}`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  } catch {
    throw new CodewarsVerificationError("Codewars no responde ahora. Inténtalo de nuevo en un momento.", "UPSTREAM");
  }
  if (response.status === 404) throw new CodewarsVerificationError("No encontramos el usuario o la kata en Codewars.", "NOT_FOUND");
  if (!response.ok) throw new CodewarsVerificationError("Codewars no pudo verificar el reto ahora. Inténtalo de nuevo.", "UPSTREAM");
  try { return await response.json() as unknown; } catch {
    throw new CodewarsVerificationError("Codewars devolvió una respuesta no válida.", "UPSTREAM");
  }
}

function pointsForRank(rankId: number) {
  return rankId < 0 ? 10 + (8 - Math.abs(rankId)) * 10 : 80 + rankId * 10;
}

export async function verifyCodewarsChallenge(userId: string, username: string, challengeUrl: string) {
  const normalizedUsername = username.trim();
  if (!/^[a-zA-Z0-9._-]{1,50}$/.test(normalizedUsername)) {
    throw new CodewarsVerificationError("Escribe un nombre de usuario de Codewars válido.", "INVALID_INPUT");
  }
  const slug = parseChallengeSlug(challengeUrl);
  const userResult = userSchema.safeParse(await fetchCodewars(`/users/${encodeURIComponent(normalizedUsername)}`));
  const challengeResult = challengeSchema.safeParse(await fetchCodewars(`/code-challenges/${encodeURIComponent(slug)}`));
  if (!userResult.success || !challengeResult.success) {
    throw new CodewarsVerificationError("Codewars devolvió datos que no hemos podido validar.", "UPSTREAM");
  }
  const rankId = challengeResult.data.rank?.id;
  if (rankId === undefined) throw new CodewarsVerificationError("Esta kata todavía no tiene rango aprobado y no puede dar puntos.", "UNRANKED");

  let totalPages = 1;
  let completedAt: Date | null = null;
  for (let page = 0; page < Math.min(totalPages, 10); page += 1) {
    const result = completedChallengesSchema.safeParse(await fetchCodewars(
      `/users/${encodeURIComponent(normalizedUsername)}/code-challenges/completed?page=${page}`,
    ));
    if (!result.success) throw new CodewarsVerificationError("Codewars devolvió un historial de retos no válido.", "UPSTREAM");
    totalPages = result.data.totalPages;
    const completion = result.data.data.find((item) => item.id === challengeResult.data.id || item.slug === challengeResult.data.slug);
    if (completion) {
      completedAt = new Date(completion.completedAt);
      break;
    }
  }
  if (!completedAt) throw new CodewarsVerificationError("Esa kata no aparece entre los retos completados de ese perfil público de Codewars.", "NOT_COMPLETED");

  const points = pointsForRank(rankId);
  const awarded = await saveCodewarsCompletion({
    userId, username: userResult.data.username, challengeId: challengeResult.data.id,
    challengeSlug: challengeResult.data.slug, challengeName: challengeResult.data.name,
    challengeUrl: challengeResult.data.url, rankId, points, completedAt,
  });
  return { awarded, points: awarded ? points : 0, challengeName: challengeResult.data.name };
}
