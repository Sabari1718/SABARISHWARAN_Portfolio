import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import type { AdminSession, AdminUser } from "@/generated/prisma/client";
import { db, hasDatabase } from "./db";

/*
 * ADMIN SESSIONS
 *
 * - The browser holds a random 256-bit token in an HttpOnly, SameSite=Strict cookie (Secure + "__Host-" prefix over
 *   HTTPS). The database stores only its SHA-256 hash, so a database leak does not leak usable sessions.
 * - Sessions expire after 8 hours without activity and 7 days at most; logout deletes the row.
 * - Every write request must also carry the session's CSRF token (X-CSRF-Token header) and come from this site's
 *   own origin.
 */

export const IDLE_TIMEOUT_MS = 8 * 60 * 60 * 1000;
export const ABSOLUTE_TIMEOUT_MS = 7 * 24 * 60 * 60 * 1000;
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;
const SECURE_COOKIE = "__Host-sabari_admin";
const PLAIN_COOKIE = "sabari_admin";

export type AdminAuth = { user: Pick<AdminUser, "id" | "email" | "name" | "lastLoginAt" | "passwordChangedAt">; session: AdminSession };

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Whether this request reached us over HTTPS (directly or through the host's proxy). */
export function isHttps(request: { url: string; headers: Headers }): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return forwarded ? forwarded === "https" : new URL(request.url).protocol === "https:";
}

export function clientIp(h: Headers): string {
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().slice(0, 64) || "unknown";
}

async function readToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(SECURE_COOKIE)?.value ?? jar.get(PLAIN_COOKIE)?.value ?? null;
}

export function sessionCookie(token: string, secure: boolean) {
  return {
    name: secure ? SECURE_COOKIE : PLAIN_COOKIE,
    value: token,
    httpOnly: true,
    secure,
    sameSite: "strict" as const,
    path: "/",
    maxAge: Math.floor(ABSOLUTE_TIMEOUT_MS / 1000),
  };
}

export function clearedSessionCookies() {
  return [SECURE_COOKIE, PLAIN_COOKIE].map((name) => ({
    name,
    value: "",
    httpOnly: true,
    secure: name === SECURE_COOKIE,
    sameSite: "strict" as const,
    path: "/",
    maxAge: 0,
  }));
}

export async function createSession(userId: string, meta: { ip: string; userAgent: string }) {
  const token = randomToken();
  const now = Date.now();
  const session = await db().adminSession.create({
    data: {
      tokenHash: sha256(token),
      csrfToken: randomToken(),
      userId,
      expiresAt: new Date(now + IDLE_TIMEOUT_MS),
      ip: meta.ip,
      userAgent: meta.userAgent.slice(0, 300),
    },
  });
  return { token, session };
}

/** The signed-in admin for the current request, or null. Slides the idle expiry forward while the admin is active. */
export async function getAdminAuth(): Promise<AdminAuth | null> {
  if (!hasDatabase()) return null;
  const token = await readToken();
  if (!token || token.length > 100) return null;
  const session = await db().adminSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { select: { id: true, email: true, name: true, lastLoginAt: true, passwordChangedAt: true } } },
  });
  if (!session) return null;
  const now = Date.now();
  if (session.expiresAt.getTime() <= now || session.createdAt.getTime() + ABSOLUTE_TIMEOUT_MS <= now) {
    await db().adminSession.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  if (now - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
    const expiresAt = new Date(Math.min(now + IDLE_TIMEOUT_MS, session.createdAt.getTime() + ABSOLUTE_TIMEOUT_MS));
    await db().adminSession.update({ where: { id: session.id }, data: { lastSeenAt: new Date(now), expiresAt } }).catch(() => undefined);
  }
  const { user, ...rest } = session;
  return { user, session: rest };
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

/** Same-origin check for write requests (on top of SameSite=Strict cookies and the CSRF token). */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  if (!origin) return site === "same-origin" || site === "none" || site === null;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Authorises an admin API request. Every route under /api/admin calls this first: no session → 401; a write
 * (anything but GET/HEAD) without this site's origin and the session's CSRF token → 403.
 */
export async function requireAdmin(request: Request): Promise<AdminAuth> {
  const auth = await getAdminAuth();
  if (!auth) throw new HttpError(401, "Your session has ended. Please sign in again.");
  if (request.method !== "GET" && request.method !== "HEAD") {
    if (!sameOrigin(request)) throw new HttpError(403, "Request blocked: it did not come from this site.");
    const token = request.headers.get("x-csrf-token") ?? "";
    if (!token || !safeEqual(token, auth.session.csrfToken)) throw new HttpError(403, "Request blocked: missing or invalid security token. Reload the page and try again.");
  }
  return auth;
}

/** Whether the current page request comes from a signed-in admin (used for the draft preview). */
export async function isAdminRequest(): Promise<boolean> {
  try {
    return (await getAdminAuth()) !== null;
  } catch (error) {
    unstable_rethrow(error);
    return false;
  }
}

export async function requestMeta() {
  const h = await headers();
  return { ip: clientIp(h), userAgent: h.get("user-agent") ?? "" };
}
