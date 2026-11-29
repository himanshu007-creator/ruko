import "server-only";
import type { TurnOutput } from "@/lib/types";
import { translateReply } from "./llm";
import { hashId, sealSession, type Entry } from "./sessions";

/** Seal the new state, translate the reply for Tier 2 languages, log one line (no text). */
export async function respond(
  entry: Entry,
  out: TurnOutput,
  extra: { transcript?: string; sttMs?: number; llmMs?: number; stt?: string } = {},
) {
  const sessionToken = sealSession({ id: entry.id, state: out.state, alerts: entry.alerts });
  const reply = await translateReply(out.reply, out.state.lang);
  console.log(
    JSON.stringify({
      ruko: "turn",
      session: hashId(entry.id),
      mode: out.state.mode,
      lang: out.state.lang,
      turn: out.state.turns,
      state: out.state.state,
      risk: out.state.result?.risk ?? null,
      playbook: out.state.result?.playbook ?? null,
      extractor: out.extractor,
      stt: extra.stt ?? null,
      sttMs: extra.sttMs ?? null,
      llmMs: extra.llmMs ?? null,
    }),
  );
  return Response.json({
    transcript: extra.transcript ?? null,
    reply,
    events: out.events,
    question: out.question,
    extractor: out.extractor,
    session: out.state,
    sessionToken,
  });
}

export function unauthorized() {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
