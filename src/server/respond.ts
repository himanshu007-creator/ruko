import "server-only";
import type { TurnOutput } from "@/lib/types";
import { translateReply } from "./llm";
import { hashId, saveSession } from "./sessions";

/** Save the new state, translate the reply for Tier 2 languages, log one line (no text). */
export async function respond(
  id: string,
  out: TurnOutput,
  extra: { transcript?: string; sttMs?: number; llmMs?: number } = {},
) {
  saveSession(id, out.state);
  const reply = await translateReply(out.reply, out.state.lang);
  console.log(
    JSON.stringify({
      ruko: "turn",
      session: hashId(id),
      mode: out.state.mode,
      lang: out.state.lang,
      turn: out.state.turns,
      state: out.state.state,
      risk: out.state.result?.risk ?? null,
      playbook: out.state.result?.playbook ?? null,
      extractor: out.extractor,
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
  });
}

export function unauthorized() {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
