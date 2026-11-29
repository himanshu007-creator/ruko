// Narration for the submission film. Cartesia sonic-3.6 -> one WAV per scene.
//   node scripts/film/voice.mjs audition      # same lines through 4 voices, to choose one
//   node scripts/film/voice.mjs generate <id> # all scenes with the chosen voice
// Cartesia /tts/bytes has NO continuation mechanism, so scenes are stitched by ffmpeg later.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const KEY = (readFileSync(".env", "utf8").match(/^CARTESIA_API_KEY=(.+)$/m) || [])[1]?.trim();
if (!KEY) throw new Error("CARTESIA_API_KEY missing from .env");

const VERSION = "2026-08-14";          // current; 2025-04-16 and older are pinned legacy
const MODEL = "sonic-3.6";             // sonic-2 / sonic-turbo were sunset 2026-10-20
const SPEED = 0.92;                    // float 0.6-1.5, NOT a string enum

const VOICES = {
  michelle: { id: "d7bf7d75-64b7-4c1e-86c0-79d647366587", note: "US, gentle and reassuring" },
  clive:    { id: "b24f41fd-00a3-4cd8-992a-a0c9f13f3ef1", note: "UK, composed and articulate" },
  nandi:    { id: "33d406dd-ff6f-4be7-a7f5-8b1ba183b3e4", note: "poised, documentary narration" },
  zander:   { id: "aa2cafe9-97ba-4052-ac3c-875000f95212", note: "measured, calm, reassuring" },
};

async function say(text, voiceId, out, emotion) {
  const body = {
    model_id: MODEL,
    transcript: text,
    voice: { id: voiceId },
    language: "en",
    output_format: { container: "wav", encoding: "pcm_s16le", sample_rate: 44100 },
    generation_config: { speed: SPEED, ...(emotion ? { emotion } : {}) },
  };
  const res = await fetch("https://api.cartesia.ai/tts/bytes", {
    method: "POST",
    headers: { authorization: `Bearer ${KEY}`, "Cartesia-Version": VERSION, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${out}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  return out;
}

const mode = process.argv[2] ?? "audition";

if (mode === "audition") {
  mkdirSync("media/vo/audition", { recursive: true });
  const line =
    "She is sixty-eight. She is alone. And the voice on the phone says she is under arrest. " +
    "It is not true. India has no such thing as a digital arrest.";
  for (const [name, v] of Object.entries(VOICES)) {
    const out = `media/vo/audition/${name}.wav`;
    try { await say(line, v.id, out); console.log(`ok   ${name.padEnd(9)} ${v.note}`); }
    catch (e) { console.log(`FAIL ${name}: ${e.message}`); }
  }
} else {
  const pick = process.argv[3];
  const v = VOICES[pick];
  if (!v) throw new Error(`unknown voice "${pick}". one of: ${Object.keys(VOICES).join(", ")}`);
  mkdirSync("media/vo", { recursive: true });
  const { scenes } = JSON.parse(readFileSync("scripts/film/script.json", "utf8"));
  for (const s of scenes) {
    // emotion is English-only and beta; harmless to pass, ignored if unsupported.
    await say(s.text, v.id, `media/vo/${s.id}.wav`, s.emotion);
    console.log(`ok  media/vo/${s.id}.wav`);
  }
}
