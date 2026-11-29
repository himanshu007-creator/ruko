import { handleTurn } from "@/lib/dialog/manager";
import { extract } from "@/server/llm";
import { respond, unauthorized } from "@/server/respond";
import { transcribe } from "@/server/sarvam";
import { getSession, rateLimited } from "@/server/sessions";

/**
 * One elder turn. Body is either JSON { transcript } (browser speech or typed text)
 * or multipart { file: WAV, autoDetect } (Sarvam speech-to-text, needs a key).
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
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof Blob)) return Response.json({ error: "no_file" }, { status: 400 });
    try {
      const r = await transcribe(file, session.lang, form.get("autoDetect") === "true");
      transcript = r.text;
      sttMs = r.ms;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "stt_failed";
      if (msg === "key_not_set") return Response.json({ error: "key_not_set", feature: "Sarvam speech-to-text" }, { status: 501 });
      if (msg === "audio_too_large") return Response.json({ error: "audio_too_large" }, { status: 413 });
      transcript = "";
    }
  } else {
    const body = (await request.json().catch(() => ({}))) as { transcript?: unknown };
    transcript = typeof body.transcript === "string" ? body.transcript.slice(0, 4000) : "";
  }

  const { extraction, extractor, ms } = await extract(transcript, session);
  const out = handleTurn(session, transcript, extraction, transcript.trim() ? extractor : "none");
  return respond(id, out, { transcript, sttMs, llmMs: ms });
}
