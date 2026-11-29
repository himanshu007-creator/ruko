import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import type { SessionState } from "@/lib/types";
import { config } from "./config";
import { seal, unseal } from "./seal";

// Stateless sessions. The whole session (extracted facts only: no audio, no transcript) is
// sealed into the bearer token with AES-256-GCM. Every response returns a fresh token.
// This works the same in one Docker container and across Vercel function instances.

const TTL_MS = 30 * 60 * 1000;
export const MAX_ALERTS = 3;

export interface Entry {
  id: string;
  state: SessionState;
  alerts: number;
  exp: number;
}

export function sealSession(e: Omit<Entry, "exp">): string {
  return seal({ ...e, exp: Date.now() + TTL_MS }, config.sessionKey);
}

export function createSession(state: SessionState): { sessionId: string; sessionToken: string } {
  const sessionId = randomUUID();
  return { sessionId, sessionToken: sealSession({ id: sessionId, state, alerts: 0 }) };
}

/** Check the bearer token and return the session, or null. */
export function getSession(id: string, request: Request): Entry | null {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || token.length > 16_000) return null;
  const e = unseal<Entry>(token, config.sessionKey);
  if (!e || e.id !== id || typeof e.exp !== "number" || Date.now() > e.exp || !e.state) return null;
  return e;
}

/** Simple fixed-window rate limit per key (IP + route). Best effort per instance. */
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimited(request: Request, route: string, perMinute: number): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${ip}:${route}`;
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now > h.reset) {
    if (hits.size > 5000) hits.clear();
    hits.set(key, { n: 1, reset: now + 60_000 });
    return false;
  }
  h.n += 1;
  return h.n > perMinute;
}

/** Safe hash for logs: never log the raw session id. */
export function hashId(id: string): string {
  return createHmac("sha256", "log").update(id).digest("hex").slice(0, 10);
}
