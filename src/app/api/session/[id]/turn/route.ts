import { handleTurn } from "@/lib/dialog/manager";
import { detectLang } from "@/lib/extract/language";
import { config } from "@/server/config";
import { transcribeGroq } from "@/server/groq";
import { extract } from "@/server/llm";
import { respond, unauthorized } from "@/server/respond";
import { transcribe } from "@/server/sarvam";
import { getSession, rateLimited } from "@/server/sessions";

// Speech-to-text and the LLM can take a few seconds on a cold start.
export const maxDuration = 30;

/**
 * One elder turn. Body is either JSON { transcript } (browser speech or typed text)
 * or multipart { file: WAV, autoDetect } (Sarvam or Groq Whisper speech-to-text, needs a key).
 */
export async function POST(request: Request, ctx: RouteContext<"/api/session/[id]/turn">) {
  const { id } = await ctx.params;
  if (rateLimited(request, "v1", 60)) return Response.json({ error: "rate_limited" }, { status: 429 });
  const entry = getSession(id, request);
  if (!entry) return unauthorized();
  const session = entry.state;

  let transcript = "";
  let sttMs: number | undefined;
  let sttLang: string | null = null;
  const type = request.headers.get("content-type") ?? "";
  if (type.startsWith("multipart/form-data")) {
    if (config.stt === "browser") return Response.json({ error: "key_not_set", feature: "Speech-to-text" }, { status: 501 });
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof Blob)) return Response.json({ error: "no_file" }, { status: 400 });
    const autoDetect = form.get("autoDetect") === "true";
    try {
      const r = config.stt === "sarvam" ? await transcribe(file, session.lang, autoDetect) : await transcribeGroq(file, session.lang, autoDetect);
      transcript = r.text;
      sttMs = r.ms;
      // Sarvam echoes back whatever language_code we sent, so its answer is only
      // evidence when we actually asked it to detect.
      sttLang = autoDetect ? r.language : null;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "stt_failed";
      if (msg === "audio_too_large") return Response.json({ error: "audio_too_large" }, { status: 413 });
      transcript = "";
    }
  } else {
    const body = (await request.json().catch(() => ({}))) as { transcript?: unknown };
    transcript = typeof body.transcript === "string" ? body.transcript.slice(0, 4000) : "";
  }

  // Answer in the language the elder actually spoke, not the one their family set up.
  // The switch happens before the turn runs, so the reply, the voice and the screen all match.
  const spoken = detectLang(transcript, session.lang, sttLang);
  const switched = spoken !== null && spoken !== session.lang;
  const turnSession = switched ? { ...session, lang: spoken } : session;

  const { extraction, extractor, ms } = await extract(transcript, turnSession);
  const out = handleTurn(turnSession, transcript, extraction, transcript.trim() ? extractor : "none");
  if (switched) out.events = [{ type: "lang", lang: spoken }, ...out.events];
  return respond(entry, out, { transcript, sttMs, llmMs: ms, stt: type.startsWith("multipart") ? config.stt : "text" });
}
