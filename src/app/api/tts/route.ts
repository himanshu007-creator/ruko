import { z } from "zod";
import { LANGS } from "@/lib/types";
import { capabilities, keyNotSet } from "@/server/config";
import { speak } from "@/server/sarvam";
import { rateLimited } from "@/server/sessions";

const Body = z.object({
  text: z.string().min(1).max(2500),
  lang: z.enum(LANGS),
  pace: z.number().min(0.5).max(2).default(0.85),
});

/** Sarvam Bulbul text-to-speech. Without a key: 501, and the browser speaks instead. */
export async function POST(request: Request) {
  if (capabilities().tts !== "sarvam") return keyNotSet("Sarvam text-to-speech");
  if (rateLimited(request, "tts", 60)) return Response.json({ error: "rate_limited" }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const wav = await speak(parsed.data.text, parsed.data.lang, parsed.data.pace).catch(() => null);
  if (!wav) return Response.json({ error: "tts_failed" }, { status: 502 });
  return new Response(wav, { headers: { "content-type": "audio/wav", "cache-control": "no-store" } });
}
