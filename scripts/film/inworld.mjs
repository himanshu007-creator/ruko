// In-world voices for the film, via Sarvam Bulbul v3 (the engine Ruko actually ships with).
//   varun = deep, dramatic -> the fake CBI "Inspector Verma"
//   priya = the app's own configured speaker -> Ruko's verdict
// Cartesia has no Indian-English voice, and its 2 Hindi voices are both bright/friendly,
// which is wrong for a menacing fake officer. Sarvam is also the honest choice: this is
// literally the voice the product speaks with.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const KEY = (readFileSync(".env", "utf8").match(/^SARVAM_API_KEY=(.+)$/m) || [])[1]?.trim();
if (!KEY) throw new Error("SARVAM_API_KEY missing from .env");

const LINES = [
  // The fraudster, verbatim from src/client/scenarios.ts SCAM_SCRIPT.
  { id: "caller-1-cbi",    speaker: "varun", pace: 0.95, lang: "hi-IN",
    text: "Main CBI se Inspector Verma bol raha hoon. Aapke Aadhaar se money laundering ka case bana hai." },
  { id: "caller-2-arrest", speaker: "varun", pace: 0.95, lang: "hi-IN",
    text: "Aap digital arrest mein hain. Phone mat kaatiye, video on rakhiye." },
  { id: "caller-3-secret", speaker: "varun", pace: 0.92, lang: "hi-IN",
    text: "Ye national secret case hai. Apne bete ko bhi mat batana." },
  { id: "caller-4-money",  speaker: "varun", pace: 1.0,  lang: "hi-IN",
    text: "Verification ke liye do lakh rupaye RBI account mein abhi transfer kijiye." },

  // Kamla, the canonical retell used across every doc.
  { id: "elder-retell",    speaker: "ishita", pace: 0.82, lang: "hi-IN",
    text: "Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang raha hai." },

  // Ruko. priya is SARVAM_TTS_SPEAKER in .env, so this is the real product voice.
  { id: "ruko-hold",       speaker: "priya", pace: 0.85, lang: "hi-IN",
    text: "कृपया लाइन पर बने रहिए। जानकारी की जाँच हो रही है।" },
  { id: "ruko-verdict",    speaker: "priya", pace: 0.85, lang: "hi-IN",
    text: "यह धोखा है। भारतीय कानून में डिजिटल अरेस्ट नहीं होता। पुलिस कभी फ़ोन पर पैसे नहीं माँगती। लाल बटन दबाकर फ़ोन काटिए। पैसे मत भेजिए।" },

  // The Punjabi beat: Kamla answers in Gurmukhi, Ruko follows her.
  { id: "elder-punjabi",   speaker: "ishita", pace: 0.85, lang: "pa-IN",
    text: "ਮੈਨੂੰ ਪੁਲਿਸ ਵਾਲੇ ਨੇ ਫ਼ੋਨ ਕੀਤਾ ਤੇ ਕਿਹਾ ਪੈਸੇ ਭੇਜੋ।" },
  { id: "ruko-punjabi",    speaker: "priya", pace: 0.85, lang: "pa-IN",
    text: "ਇਹ ਠੱਗੀ ਹੈ। ਭਾਰਤੀ ਕਾਨੂੰਨ ਵਿੱਚ ਕੋਈ ਡਿਜ਼ੀਟਲ ਗਿਰਫ਼ਤਾਰੀ ਨਹੀਂ ਹੈ।" },
];

mkdirSync("media/audio", { recursive: true });
for (const l of LINES) {
  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": KEY, "content-type": "application/json" },
    body: JSON.stringify({
      text: l.text, language_code: l.lang, model: "bulbul:v3", speaker: l.speaker,
      pace: l.pace, speech_sample_rate: 22050, output_audio_codec: "wav",
    }),
  });
  if (!res.ok) { console.log(`FAIL ${l.id}: ${res.status} ${(await res.text()).slice(0, 200)}`); continue; }
  const b64 = (await res.json()).audios?.[0];
  if (!b64) { console.log(`FAIL ${l.id}: no audio in response`); continue; }
  writeFileSync(`media/audio/${l.id}.wav`, Buffer.from(b64, "base64"));
  console.log(`ok  media/audio/${l.id}.wav  (${l.speaker})`);
}
