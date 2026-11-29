import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { SessionState } from "@/lib/types";
import { config } from "./config";

// In-memory session store. Transcripts and audio are never stored: only the extracted facts
// live here, for 30 minutes.

const TTL_MS = 30 * 60 * 1000;

interface Entry {
  state: SessionState;
  updatedAt: number;
  alerts: number;
}

const store = new Map<string, Entry>();

export function tokenFor(id: string): string {
  return createHmac("sha256", config.tokenSecret).update(id).digest("base64url");
}

export function createSession(state: SessionState): { sessionId: string; sessionToken: string } {
  sweep();
  const sessionId = randomUUID();
  store.set(sessionId, { state, updatedAt: Date.now(), alerts: 0 });
  return { sessionId, sessionToken: tokenFor(sessionId) };
}

/** Check the bearer token and return the session, or null. */
export function getSession(id: string, request: Request): Entry | null {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const expected = tokenFor(id);
  if (token.length !== expected.length || !timingSafeEqual(Buffer.from(token), Buffer.from(expected))) return null;
  const entry = store.get(id);
  if (!entry || Date.now() - entry.updatedAt > TTL_MS) {
    store.delete(id);
    return null;
  }
  return entry;
}

export function saveSession(id: string, state: SessionState) {
  const entry = store.get(id);
  if (entry) {
    entry.state = state;
    entry.updatedAt = Date.now();
  }
}

/** A maximum of 3 alerts for each session. */
export function takeAlertSlot(id: string): boolean {
  const entry = store.get(id);
  if (!entry || entry.alerts >= 3) return false;
  entry.alerts += 1;
  return true;
}

function sweep() {
  const now = Date.now();
  for (const [id, e] of store) if (now - e.updatedAt > TTL_MS) store.delete(id);
}

/** Simple fixed-window rate limit per key (IP + route). */
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimited(request: Request, route: string, perMinute: number): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${ip}:${route}`;
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now > h.reset) {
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
