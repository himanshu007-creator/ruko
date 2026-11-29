import { handleTurn } from "@/lib/dialog/manager";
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
    } catch (e) {
      const msg = e instanceof Error ? e.message : "stt_failed";
      if (msg === "audio_too_large") return Response.json({ error: "audio_too_large" }, { status: 413 });
      transcript = "";
    }
  } else {
    const body = (await request.json().catch(() => ({}))) as { transcript?: unknown };
    transcript = typeof body.transcript === "string" ? body.transcript.slice(0, 4000) : "";
  }

  const { extraction, extractor, ms } = await extract(transcript, session);
  const out = handleTurn(session, transcript, extraction, transcript.trim() ? extractor : "none");
  return respond(entry, out, { transcript, sttMs, llmMs: ms, stt: type.startsWith("multipart") ? config.stt : "text" });
}
