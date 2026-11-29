import "server-only";
import type { Lang } from "@/lib/types";
import { config } from "./config";

// Sarvam speech adapters. Audio is held in memory for one request only and never stored.

const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

async function withRetry(call: () => Promise<Response>): Promise<Response> {
  const first = await call();
  if (first.status !== 429 && first.status < 500) return first;
  await new Promise((r) => setTimeout(r, 500));
  return call();
}

/**
 * Speech to text. `mode: codemix` for Hindi keeps Hinglish as spoken.
 * `autoDetect` retries with language_code "unknown" after two bad transcripts.
 */
export async function transcribe(
  audio: Blob,
  lang: Lang,
  autoDetect = false,
): Promise<{ text: string; ms: number; language: string | null }> {
  if (!config.sarvamKey) throw new Error("key_not_set");
  if (audio.size > MAX_AUDIO_BYTES) throw new Error("audio_too_large");
  const started = Date.now();
  const res = await withRetry(() => {
    const form = new FormData();
    form.append("file", audio, "turn.wav");
    form.append("model", config.sarvamSttModel);
    form.append("language_code", autoDetect ? "unknown" : lang);
    form.append("mode", lang === "hi-IN" && !autoDetect ? "codemix" : "transcribe");
    return fetch(`${config.sarvamBaseUrl}/speech-to-text`, {
      method: "POST",
      headers: { "api-subscription-key": config.sarvamKey! },
      body: form,
      signal: AbortSignal.timeout(8000),
    });
  });
  if (!res.ok) return { text: "", ms: Date.now() - started, language: null };
  const body = (await res.json()) as { transcript?: string; language_code?: string | null };
  return { text: (body.transcript ?? "").trim(), ms: Date.now() - started, language: body.language_code ?? null };
}

/**
 * Text to speech: returns a WAV file. Pace 0.85 by default, 0.7 after "slower".
 * `speaker` overrides the configured voice, so the demo's scripted fraudster can sound
 * like a different person from Ruko instead of falling back to the browser voice.
 */
export async function speak(
  text: string,
  lang: Lang,
  pace = 0.85,
  speaker = config.sarvamSpeaker,
): Promise<ArrayBuffer | null> {
  if (!config.sarvamKey) throw new Error("key_not_set");
  const res = await withRetry(() =>
    fetch(`${config.sarvamBaseUrl}/text-to-speech`, {
      method: "POST",
      headers: { "api-subscription-key": config.sarvamKey!, "content-type": "application/json" },
      body: JSON.stringify({
        text: text.slice(0, 2500),
        language_code: lang,
        model: config.sarvamTtsModel,
        speaker,
        pace: Math.min(2, Math.max(0.5, pace)),
        speech_sample_rate: 22050,
        output_audio_codec: "wav",
      }),
      signal: AbortSignal.timeout(8000),
    }),
  );
  if (!res.ok) return null;
  const body = (await res.json()) as { audios?: string[] };
  const b64 = body.audios?.[0];
  if (!b64) return null;
  const buf = Buffer.from(b64, "base64");
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}
