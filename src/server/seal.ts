import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Stateless, tamper-proof session tokens: AES-256-GCM over a small JSON body.
// Works on serverless (Vercel), where an in-memory Map does not survive between instances.
// Pure Node crypto, no "server-only" import, so it can be unit tested.

const IV_BYTES = 12;
const TAG_BYTES = 16;

export function seal(payload: unknown, key: Buffer): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, body, cipher.getAuthTag()]).toString("base64url");
}

/** Returns the payload, or null if the token was changed, made with another key, or is garbage. */
export function unseal<T>(token: string, key: Buffer): T | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < IV_BYTES + TAG_BYTES + 2) return null;
    const iv = raw.subarray(0, IV_BYTES);
    const tag = raw.subarray(raw.length - TAG_BYTES);
    const body = raw.subarray(IV_BYTES, raw.length - TAG_BYTES);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const text = Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
