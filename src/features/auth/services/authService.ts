import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createUser, findUserByEmail } from "@/features/auth/services/authRepository";

const scrypt = promisify(scryptCallback);
const HASH_BYTES = 64;

export class AuthServiceError extends Error {
  constructor(message: string, readonly code: "EMAIL_IN_USE" | "INVALID_CREDENTIALS") {
    super(message);
    this.name = "AuthServiceError";
  }
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, HASH_BYTES) as Buffer;
  return `${salt.toString("base64url")}:${hash.toString("base64url")}`;
}

async function passwordMatches(password: string, storedHash: string) {
  const [saltValue, hashValue] = storedHash.split(":");
  if (!saltValue || !hashValue) return false;
  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(hashValue, "base64url");
  if (expected.length !== HASH_BYTES) return false;
  const actual = await scrypt(password, salt, HASH_BYTES) as Buffer;
  return timingSafeEqual(actual, expected);
}

export async function registerWithPassword(email: string, password: string) {
  const user = await createUser(email, await hashPassword(password));
  if (!user) throw new AuthServiceError("Ya existe una cuenta con ese email.", "EMAIL_IN_USE");
  return user;
}

export async function signInWithPassword(email: string, password: string) {
  const user = await findUserByEmail(email);
  if (!user || !(await passwordMatches(password, user.passwordHash))) {
    throw new AuthServiceError("Email o contraseña incorrectos.", "INVALID_CREDENTIALS");
  }
  return user;
}
