import "server-only";
import { createHash, randomBytes } from "node:crypto";

// All keys are optional. Without them Ruko still starts and works in the browser:
// Web Speech for listening, speechSynthesis for speaking, keyword rules for facts.
// Keys are read from the server environment only (Docker env, or a Vercel "Sensitive"
// environment variable). Nothing here is ever sent to the browser.

const env = (k: string) => {
  const v = process.env[k]?.trim();
  return v ? v : undefined;
};

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export type LlmProvider = { kind: "openai-compatible" | "groq"; key: string; baseUrl: string; model: string };

/** Which LLM to use. An explicit LLM_API_KEY wins; GROQ_API_KEY is the judged-demo default. */
export function resolveLlm(e: (k: string) => string | undefined = env): LlmProvider | null {
  const key = e("LLM_API_KEY") ?? e("OPENAI_API_KEY");
  if (key) {
    return { kind: "openai-compatible", key, baseUrl: e("LLM_BASE_URL") ?? "https://api.openai.com/v1", model: e("LLM_MODEL") ?? "gpt-4.1" };
  }
  const groq = e("GROQ_API_KEY");
  if (groq) return { kind: "groq", key: groq, baseUrl: GROQ_BASE_URL, model: e("GROQ_MODEL") ?? "openai/gpt-oss-120b" };
  return null;
}

export type SttProvider = "sarvam" | "groq" | "browser";

export function resolveStt(e: (k: string) => string | undefined = env): SttProvider {
  if (e("SARVAM_API_KEY")) return "sarvam";
  if (e("GROQ_API_KEY")) return "groq";
  return "browser";
}

/**
 * Key for sealing session tokens. On Vercel every function instance must agree, so a fixed
 * SESSION_SECRET is best; otherwise we derive one from the server keys (stable across
 * instances, never exposed); otherwise a random key per process (fine for one Docker container).
 */
export function sessionKey(e: (k: string) => string | undefined = env): Buffer {
  const secret = e("SESSION_SECRET") ?? e("TOKEN_SECRET");
  if (secret) return createHash("sha256").update(`ruko-session:${secret}`).digest();
  const keys = ["GROQ_API_KEY", "LLM_API_KEY", "OPENAI_API_KEY", "SARVAM_API_KEY", "TELEGRAM_BOT_TOKEN"]
    .map((k) => e(k))
    .filter(Boolean);
  if (keys.length) return createHash("sha256").update(`ruko-session-derived:${keys.join("|")}`).digest();
  return randomBytes(32);
}

const llm = resolveLlm();

export const config = {
  sarvamKey: env("SARVAM_API_KEY"),
  sarvamBaseUrl: env("SARVAM_BASE_URL") ?? "https://api.sarvam.ai",
  sarvamSpeaker: env("SARVAM_TTS_SPEAKER") ?? "priya",
  sarvamSttModel: env("SARVAM_STT_MODEL") ?? "saaras:v3",
  sarvamTtsModel: env("SARVAM_TTS_MODEL") ?? "bulbul:v3",
  llm,
  groqKey: env("GROQ_API_KEY"),
  groqSttModel: env("GROQ_STT_MODEL") ?? "whisper-large-v3",
  stt: resolveStt(),
  telegramToken: env("TELEGRAM_BOT_TOKEN"),
  telegramChatId: env("TELEGRAM_CHAT_ID"),
  sessionKey: sessionKey(),
};

export type Capabilities = {
  stt: SttProvider;
  tts: "sarvam" | "browser";
  llm: "openai-compatible" | "groq" | "keywords";
  telegram: boolean;
  llmModel: string | null;
};

export function capabilities(): Capabilities {
  return {
    stt: config.stt,
    tts: config.sarvamKey ? "sarvam" : "browser",
    llm: config.llm?.kind ?? "keywords",
    telegram: Boolean(config.telegramToken && config.telegramChatId),
    llmModel: config.llm?.model ?? null,
  };
}

export function keyNotSet(feature: string) {
  return Response.json({ error: "key_not_set", feature, message: `${feature} key not set` }, { status: 501 });
}
