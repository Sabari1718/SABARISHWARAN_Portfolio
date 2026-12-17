import "server-only";
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/*
 * Password hashing with scrypt (memory-hard, built into Node — no extra dependency).
 * Stored format: scrypt$<N>$<r>$<p>$<salt base64>$<hash base64>
 * scripts/create-admin.mjs writes the same format; keep the two in step.
 */

const N = 32768;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 96 * 1024 * 1024;

function derive(password: string, salt: Buffer, options: ScryptOptions & { N: number; r: number; p: number }, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, keyLength, { ...options, maxmem: MAX_MEMORY }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, { N, r: R, p: P }, KEY_LENGTH);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [n, r, p] = parts.slice(1, 4).map(Number);
  if (![n, r, p].every((x) => Number.isInteger(x) && x > 0) || n > 1 << 20) return false;
  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");
  if (!salt.length || !expected.length) return false;
  const key = await derive(password, salt, { N: n, r, p }, expected.length);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** Spends the same time as a real check, so a wrong e-mail address cannot be told apart from a wrong password. */
const DUMMY_HASH = "scrypt$32768$8$1$c2FiYXJpLXBvcnRmb2xpbw==$Mt3QGn2GDs2Ii4Hy0y2wGqZnJ6eQ0bH4p5rN1mVb9cE+KwI2vQ8f9b6nHn7E0c2v4yJmX8q1T5u3s7w9z0A1Bg==";
export async function verifyDummy(password: string): Promise<void> {
  await verifyPassword(password, DUMMY_HASH).catch(() => false);
}

/** Minimum rules for admin passwords (also enforced by scripts/create-admin.mjs). */
export function passwordProblem(password: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (password.length > 200) return "Use at most 200 characters.";
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (classes < 3) return "Mix at least three of: lowercase letters, uppercase letters, numbers and symbols.";
  return null;
}
