import "server-only";
import { randomBytes } from "node:crypto";

// All keys are optional. Without them Ruko still starts and works in the browser:
// Web Speech for listening, speechSynthesis for speaking, keyword rules for facts.

const env = (k: string) => {
  const v = process.env[k]?.trim();
  return v ? v : undefined;
};

export const config = {
  sarvamKey: env("SARVAM_API_KEY"),
  sarvamBaseUrl: env("SARVAM_BASE_URL") ?? "https://api.sarvam.ai",
  sarvamSpeaker: env("SARVAM_TTS_SPEAKER") ?? "priya",
  sarvamSttModel: env("SARVAM_STT_MODEL") ?? "saaras:v3",
  sarvamTtsModel: env("SARVAM_TTS_MODEL") ?? "bulbul:v3",
  llmKey: env("LLM_API_KEY") ?? env("OPENAI_API_KEY"),
  llmBaseUrl: env("LLM_BASE_URL") ?? "https://api.openai.com/v1",
  llmModel: env("LLM_MODEL") ?? "gpt-4.1",
  telegramToken: env("TELEGRAM_BOT_TOKEN"),
  telegramChatId: env("TELEGRAM_CHAT_ID"),
  // A random secret per process is fine for a prototype: sessions live in memory anyway.
  tokenSecret: env("TOKEN_SECRET") ?? randomBytes(32).toString("hex"),
};

export type Capabilities = {
  stt: "sarvam" | "browser";
  tts: "sarvam" | "browser";
  llm: "llm" | "keywords";
  telegram: boolean;
  llmModel: string | null;
};

export function capabilities(): Capabilities {
  return {
    stt: config.sarvamKey ? "sarvam" : "browser",
    tts: config.sarvamKey ? "sarvam" : "browser",
    llm: config.llmKey ? "llm" : "keywords",
    telegram: Boolean(config.telegramToken && config.telegramChatId),
    llmModel: config.llmKey ? config.llmModel : null,
  };
}

export function keyNotSet(feature: string) {
  return Response.json({ error: "key_not_set", feature, message: `${feature} key not set` }, { status: 501 });
}
