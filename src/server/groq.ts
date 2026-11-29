import "server-only";
import type { Lang } from "@/lib/types";
import { config, GROQ_BASE_URL } from "./config";

// Groq Whisper speech-to-text (OpenAI-compatible /audio/transcriptions).
// Used when GROQ_API_KEY is set and no Sarvam key is. Audio is held for one request only.

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

/** Whisper wants ISO-639-1. Odia is "or". */
export function whisperLanguage(lang: Lang): string {
  const base = lang.slice(0, 2);
  return base === "od" ? "or" : base;
}

/**
 * Whisper's prompt nudges spelling and vocabulary. We list the words scammers use,
 * in the elder's language, so "CBI", "OTP" and "AnyDesk" come out right in Hinglish.
 */
export function whisperPrompt(lang: Lang): string {
  if (lang === "hi-IN") {
    return "Ye CBI wala bol raha hai, police, OTP, AnyDesk, Aadhaar, paise bhejo, kisi ko mat batana, phone mat kaatna. मैंने पैसे भेज दिए।";
  }
  return "CBI, police, customs, OTP, PIN, AnyDesk, Aadhaar, UPI, digital arrest, don't tell anyone, don't disconnect.";
}

export function buildGroqForm(audio: Blob, lang: Lang, autoDetect: boolean, model = config.groqSttModel): FormData {
  const form = new FormData();
  form.append("file", audio, "turn.wav");
  form.append("model", model);
  form.append("temperature", "0");
  form.append("response_format", "json");
  if (!autoDetect) form.append("language", whisperLanguage(lang));
  form.append("prompt", whisperPrompt(lang));
  return form;
}

export async function transcribeGroq(
  audio: Blob,
  lang: Lang,
  autoDetect = false,
  fetchImpl: typeof fetch = fetch,
  key = config.groqKey,
): Promise<{ text: string; ms: number; language: string | null }> {
  if (!key) throw new Error("key_not_set");
  if (audio.size > MAX_AUDIO_BYTES) throw new Error("audio_too_large");
  const started = Date.now();
  const call = () =>
    fetchImpl(`${GROQ_BASE_URL}/audio/transcriptions`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}` },
      body: buildGroqForm(audio, lang, autoDetect),
      signal: AbortSignal.timeout(10_000),
    });
  let res = await call();
  if (res.status === 429 || res.status >= 500) {
    await new Promise((r) => setTimeout(r, 400));
    res = await call();
  }
  if (!res.ok) return { text: "", ms: Date.now() - started, language: null };
  const body = (await res.json()) as { text?: string };
  // Whisper reports the language only with verbose_json; detectLang falls back to the script.
  return { text: cleanWhisper(body.text ?? ""), ms: Date.now() - started, language: null };
}

/** Whisper sometimes "hears" its own prompt or stock phrases in silence. Drop those. */
export function cleanWhisper(text: string): string {
  const t = text.trim();
  if (!t) return "";
  const junk = [/^thank(s| you)( for watching)?[.!]*$/i, /^(subtitles|transcribed) by/i, /^\.+$/, /^you$/i];
  return junk.some((r) => r.test(t)) ? "" : t;
}
