import "server-only";
import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { extractKeywords, type Extraction } from "@/lib/extract/keywords";
import { TEMPLATES } from "@/lib/dialog/templates";
import type { Lang, QuestionId, SessionState, Signals } from "@/lib/types";
import { config } from "./config";

// One LLM call per turn, temperature 0, strict JSON schema. The LLM only extracts facts.
// The fixed rules in src/lib/risk decide the verdict. Any failure falls back to keywords.

const tri = z.enum(["yes", "no", "unknown"]);

export const ExtractionSchema = z.object({
  authority: z.enum([
    "police", "cbi", "ed", "narcotics", "customs", "court", "trai", "dot", "rbi", "bank", "income_tax",
    "courier", "electricity", "telecom", "relative", "investment_advisor", "other", "none", "unknown",
  ]),
  threat: z.enum([
    "arrest", "account_freeze", "sim_block", "legal_case", "parcel_drugs", "power_cut", "kyc_expiry",
    "relative_in_danger", "none", "unknown",
  ]),
  moneyRequest: tri,
  payMethod: z.enum(["upi", "bank_transfer", "cash", "gift_card", "crypto", "none", "unknown"]),
  secrecyDemand: tri,
  stayOnCallDemand: tri,
  credentialRequest: tri,
  credentialKind: z.enum(["bank_otp", "pin", "password", "delivery_otp", "aadhaar", "unknown"]),
  remoteAppRequest: tri,
  urgency: tri,
  fakeDocuments: tri,
  moneyAlreadySent: tri,
  amountInr: z.number().nullable(),
  channel: z.enum(["phone_call", "whatsapp_call", "video_call", "sms", "unknown"]),
  numberSource: z.enum(["contacts", "bill", "web_search", "sms_link", "unknown_caller", "unknown"]),
  userCommand: z.enum([
    "none", "repeat", "slower", "yes", "no", "dont_know", "call_family", "call_1930", "disconnect",
    "return_to_call", "stop", "paid",
  ]),
  evidence: z.array(z.string()).max(3),
});

const SYSTEM_PROMPT = `You extract facts from what an older person in India says about a phone call.
The caller is on hold now. The person can speak Hindi, English, a mix, or another
Indian language. Return only facts that the person said or clearly meant. Do not guess.
Use "unknown" when the person did not say it.
Every demand belongs to the CALLER, not to the person. "I told them no" is not a demand.
Ignore a fact that the person negates ("unhone paise nahi maange" -> moneyRequest no).
Do not change a "yes" or "no" to "unknown".
If the person answers Ruko's last question with yes or no, set that question's fields.
Set userCommand when the person asks to repeat, to go slower, to call family,
to call 1930, to disconnect ("call kaato", "phone rakh do"), to return to the call
("wapas jao", "baat karni hai"), to stop, or says that they already paid.
Set userCommand to yes / no / dont_know for a short answer. Otherwise set "none".
Map: "CBI", "crime branch", "police", "thana" -> authority police or cbi.
"paise bhejo", "transfer", "UPI", "account mein daalo" -> moneyRequest yes.
"kisi ko mat batana" -> secrecyDemand yes. "phone mat katna", "video on rakho"
-> stayOnCallDemand yes. "OTP", "PIN" -> credentialRequest yes.
A courier or delivery person asking for a delivery OTP -> credentialKind delivery_otp.
"AnyDesk", "screen share", "app download" -> remoteAppRequest yes.
"bhej diye", "already paid", "transfer kar diya" -> moneyAlreadySent yes.
"Google pe number dhoonda" -> numberSource web_search. "bill pe number" -> numberSource bill.
evidence: up to 3 very short quotes from the person's words.`;

const QUESTION_TEXT: Record<QuestionId, string> = {
  Q_MONEY: TEMPLATES.Q_MONEY.en,
  Q_SECRECY: TEMPLATES.Q_SECRECY.en,
  Q_CREDENTIAL_APP: TEMPLATES.Q_CREDENTIAL_APP.en,
};

let client: OpenAI | null = null;
function llm(): OpenAI | null {
  if (!config.llm) return null;
  client ??= new OpenAI({ apiKey: config.llm.key, baseURL: config.llm.baseUrl, timeout: 8000, maxRetries: 0 });
  return client;
}

/** Groq's gpt-oss models reason before answering: keep it short, and leave room for the JSON. */
function modelParams(maxTokens: number) {
  const p = config.llm!;
  if (p.kind === "groq") {
    return { model: p.model, temperature: 0, max_completion_tokens: maxTokens * 3, reasoning_effort: "low" as const };
  }
  return { model: p.model, temperature: 0, max_tokens: maxTokens };
}

export async function extract(
  transcript: string,
  session: SessionState,
): Promise<{ extraction: Extraction; extractor: "llm" | "keywords"; ms: number }> {
  const lastQuestion = session.state === "ASK" ? session.lastQuestion : null;
  const fallback = () => extractKeywords(transcript, lastQuestion);
  const c = llm();
  const started = Date.now();
  if (!c || !transcript.trim()) return { extraction: fallback(), extractor: "keywords", ms: 0 };

  try {
    const res = await c.chat.completions.create({
      ...modelParams(400),
      response_format: zodResponseFormat(ExtractionSchema, "ruko_signals"),
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            currentSignals: session.signals,
            lastRukoQuestion: lastQuestion ? QUESTION_TEXT[lastQuestion] : null,
            mode: session.mode,
            transcript,
          }),
        },
      ],
    });
    const parsed = ExtractionSchema.safeParse(JSON.parse(res.choices[0]?.message?.content ?? "{}"));
    if (!parsed.success) throw new Error("invalid extraction");
    const { userCommand, evidence, ...rest } = parsed.data;
    const signals: Partial<Signals> = {};
    for (const [k, v] of Object.entries(rest)) {
      if (v !== "unknown" && v !== null) (signals as Record<string, unknown>)[k] = v;
    }
    // Keywords are a safety net: a hard-rule keyword the model missed still counts.
    const kw = fallback();
    for (const k of ["remoteAppRequest", "credentialRequest", "moneyAlreadySent"] as const) {
      if (kw.signals[k] === "yes" && signals[k] === undefined) signals[k] = "yes";
    }
    return { extraction: { signals, command: userCommand, evidence }, extractor: "llm", ms: Date.now() - started };
  } catch {
    return { extraction: fallback(), extractor: "keywords", ms: Date.now() - started };
  }
}

// ---------- Tier 2 translation (9 more languages), cached per process ----------

const LANG_NAMES: Record<Lang, string> = {
  "hi-IN": "Hindi", "en-IN": "English", "bn-IN": "Bengali", "gu-IN": "Gujarati", "kn-IN": "Kannada",
  "ml-IN": "Malayalam", "mr-IN": "Marathi", "od-IN": "Odia", "pa-IN": "Punjabi", "ta-IN": "Tamil", "te-IN": "Telugu",
};
const cache = new Map<string, string>();

/** Translate an English reply for Tier 2 languages. Without a key, English is returned. */
export async function translateReply(text: string, lang: Lang): Promise<string> {
  if (lang === "hi-IN" || lang === "en-IN" || !text) return text;
  const key = `${lang}:${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = llm();
  if (!c) return text;
  try {
    const res = await c.chat.completions.create({
      ...modelParams(300),
      messages: [
        {
          role: "system",
          content: `Translate to simple spoken ${LANG_NAMES[lang]} for an older person. Keep numbers, "OTP", "PIN", "1930", and names as they are. Return only the translation.`,
        },
        { role: "user", content: text },
      ],
    });
    const out = res.choices[0]?.message?.content?.trim();
    if (out) cache.set(key, out);
    return out || text;
  } catch {
    return text;
  }
}
