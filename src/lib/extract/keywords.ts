// Keyword extractor: the no-key fallback for the LLM, and the offline extractor in the browser.
// It reads Devanagari, Roman Hindi (Hinglish), English, and common romanised forms of
// other Indian languages. A keyword is ignored if a negation word is within 4 words of it.

import type { Authority, Channel, CredentialKind, NumberSource, PayMethod, QuestionId, Signals, Threat, UserCommand } from "../types";

export interface Extraction {
  signals: Partial<Signals>;
  command: UserCommand;
  /** Up to 3 short phrases that triggered facts (kept in the session only). */
  evidence: string[];
}

const NEGATIONS = new Set([
  "nahi", "nahin", "nai", "nhi", "mat", "na", "not", "never", "no", "dont", "don't", "didn't", "didnt",
  "नहीं", "नही", "मत", "ना", "न", "illa", "illai", "nako", "naka", "na-hi", "kabhi",
]);
// "kabhi nahi" is covered by "nahi"; "kabhi" alone is not a negation — remove it.
NEGATIONS.delete("kabhi");
const STRONG_NO = new Set(["nahi", "nahin", "nhi", "nai", "नहीं", "नही", "no", "nope", "illa", "illai", "nako"]);

/** Normalise: lower case, keep letters of all scripts, digits and spaces. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[.,!?;:।|]+/g, " | ")
    .replace(/[^\p{L}\p{M}\p{N}'|\s]/gu, " ")
    .replace(/\s(aur|and|but|lekin|फिर|और|लेकिन|then)\s/g, " | $1 ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Clause boundary token. Negation never crosses it. */
const BOUNDARY = "|";

type Rule<T> = { value: T; words: string[] };

const AUTHORITY: Rule<Authority>[] = [
  { value: "cbi", words: ["cbi", "सीबीआई", "central bureau", "crime branch", "क्राइम ब्रांच", "cyber cell", "cyber crime", "साइबर"] },
  { value: "ed", words: ["enforcement directorate", "ईडी", "ed", "ed officer", "ed wala", "money laundering", "मनी लॉन्ड्रिंग"] },
  { value: "narcotics", words: ["narcotics", "ncb", "नारकोटिक्स", "anti narcotics"] },
  { value: "customs", words: ["customs", "कस्टम", "कस्टम्स", "custom department", "custom office"] },
  { value: "court", words: ["court", "कोर्ट", "अदालत", "judge", "जज", "adalat", "supreme court", "magistrate"] },
  { value: "trai", words: ["trai", "ट्राई", "telecom regulatory"] },
  { value: "dot", words: ["dot", "department of telecom", "दूरसंचार विभाग", "telecom department"] },
  { value: "police", words: ["police", "पुलिस", "thana", "थाना", "inspector", "इंस्पेक्टर", "constable", "daroga", "polis", "poleese", "si sahab", "officer bol"] },
  { value: "rbi", words: ["rbi", "reserve bank", "आरबीआई", "रिज़र्व बैंक"] },
  { value: "bank", words: ["bank", "बैंक", "sbi", "hdfc", "icici", "axis", "pnb", "bank manager", "customer care", "kyc", "केवाईसी", "atm card", "debit card", "credit card"] },
  { value: "income_tax", words: ["income tax", "इनकम टैक्स", "आयकर", "tax department"] },
  { value: "courier", words: ["courier", "कूरियर", "fedex", "dhl", "blue dart", "delivery", "डिलीवरी", "parcel", "पार्सल", "amazon", "flipkart", "delivery boy"] },
  { value: "electricity", words: ["electricity", "बिजली", "bijli", "light bill", "power department", "बिजली विभाग", "meter", "electricity board"] },
  { value: "telecom", words: ["jio", "airtel", "vodafone", "bsnl", "sim card", "सिम", "mobile company"] },
  { value: "relative", words: ["beta", "बेटा", "beti", "बेटी", "son", "daughter", "grandson", "pota", "पोता", "nephew", "bhatija", "दामाद", "damad", "my son", "mera beta"] },
  { value: "investment_advisor", words: ["trading", "ट्रेडिंग", "share market", "शेयर", "investment", "निवेश", "stock tips", "ipo", "double money", "paisa double"] },
];

// Specific threats first; the generic "case" last.
const THREAT: Rule<Threat>[] = [
  { value: "parcel_drugs", words: ["drugs", "ड्रग्स", "ड्रग", "drug", "narcotic", "mdma", "ganja", "गांजा", "illegal parcel", "parcel mein", "पार्सल में"] },
  { value: "arrest", words: ["arrest", "अरेस्ट", "गिरफ्तार", "giraftar", "giraftaar", "jail", "जेल", "warrant", "वारंट", "custody", "हिरासत", "digital arrest", "डिजिटल अरेस्ट", "pakad"] },
  { value: "sim_block", words: ["sim block", "sim band", "सिम बंद", "number band", "नंबर बंद", "mobile band", "sim deactivate", "number block"] },
  { value: "power_cut", words: ["bijli kat", "बिजली कट", "power cut", "light kat", "connection cut", "बिजली काट", "disconnect electricity", "electricity cut"] },
  { value: "relative_in_danger", words: ["accident", "एक्सीडेंट", "hospital", "अस्पताल", "pakda gaya", "पकड़ा गया", "police station mein", "musibat", "मुसीबत", "trouble", "jail mein hai", "बचा लो", "bacha lo"] },
  { value: "account_freeze", words: ["account block", "account band", "खाता बंद", "account freeze", "freeze", "account suspend", "khata band", "account closed"] },
  { value: "kyc_expiry", words: ["kyc", "केवाईसी", "kyc update", "kyc expire", "pan update", "kyc pending"] },
  { value: "legal_case", words: ["case", "केस", "मुकदमा", "fir", "एफआईआर", "complaint", "money laundering", "मनी लॉन्ड्रिंग", "aadhaar misuse", "illegal", "गैरकानूनी"] },
];

const PAY_METHOD: Rule<PayMethod>[] = [
  { value: "gift_card", words: ["gift card", "गिफ्ट कार्ड", "google play card", "amazon voucher", "gift voucher", "play store card"] },
  { value: "crypto", words: ["crypto", "क्रिप्टो", "bitcoin", "बिटकॉइन", "usdt", "binance"] },
  { value: "upi", words: ["upi", "यूपीआई", "gpay", "google pay", "phonepe", "phone pe", "paytm", "qr code", "scan karo", "qr"] },
  { value: "bank_transfer", words: ["rtgs", "neft", "imps", "account mein daalo", "account number", "transfer", "ट्रांसफर", "khate mein", "खाते में"] },
  { value: "cash", words: ["cash", "कैश", "nakad", "नकद"] },
];

const MONEY_REQUEST = [
  "paise bhejo", "paisa bhejo", "paise maang", "paisa maang", "पैसे भेज", "पैसे माँग", "पैसे मांग", "paise do",
  "transfer karo", "transfer kar do", "send money", "pay now", "payment karo", "fine bharo", "जुर्माना", "jurmana",
  "penalty", "security deposit", "deposit karo", "रुपये भेज", "rupaye bhejo",
  "ask for money", "asked for money", "asked me for money", "wants money", "money transfer", "pay money", "send the money", "ट्रांसफर करो", "taka pathan",
  "panam anuppu", "dabbulu pampu", "paise pathva", "verification amount", "refundable", "rbi account",
];

/** Amount words: a request only when the elder did not say that money already went. */
const AMOUNT_WORDS = ["paise", "paisa", "पैसे", "lakh", "लाख", "hazaar", "hazar", "हज़ार", "हजार", "rupaye", "रुपये", "rupees"];

const SECRECY = [
  "kisi ko mat batana", "kisi ko na batana", "kisiko mat", "किसी को मत बताना", "किसी को मत", "किसी को न बताना",
  "tell nobody", "tell no one", "don't tell", "do not tell", "keep it secret", "secret", "गुप्त", "gupt",
  "family ko mat", "ghar wale ko mat", "bete ko mat", "confidential", "national secret", "kaunko sangu naka",
  "yarukkum sollatha",
];

const STAY_ON_CALL = [
  "phone mat katna", "phone mat kaatna", "call mat kaatna", "फ़ोन मत काटना", "फोन मत काटना", "फ़ोन मत काट",
  "don't disconnect", "do not disconnect", "stay on the line", "stay on call", "line par rahiye", "video on rakho",
  "camera on", "video call on", "स्काइप", "skype", "lagatar", "phone band mat", "call on rakho", "keep the call",
  "don't cut", "do not cut", "phone mat rakhna", "phone na kaatna", "line mat chhodna", "online raho",
];

const CREDENTIAL: Rule<CredentialKind>[] = [
  { value: "delivery_otp", words: ["delivery otp", "delivery ka otp", "parcel otp", "order otp", "डिलीवरी ओटीपी", "otp for delivery", "delivery code"] },
  { value: "pin", words: ["pin", "पिन", "upi pin", "atm pin", "mpin"] },
  { value: "password", words: ["password", "पासवर्ड", "net banking", "login id"] },
  { value: "aadhaar", words: ["aadhaar number", "aadhar number", "आधार नंबर", "pan number", "card number", "cvv"] },
  { value: "bank_otp", words: ["otp", "ओटीपी", "code bata", "code batao", "verification code", "six digit", "6 digit", "message mein code"] },
];

const REMOTE_APP = [
  "anydesk", "any desk", "एनीडेस्क", "teamviewer", "team viewer", "quick support", "quicksupport", "screen share",
  "screen sharing", "स्क्रीन शेयर", "app download", "app install", "ऐप डाउनलोड", "apk", "rustdesk", "download karo",
  "install karo", "link par click", "link pe click", "click the link", "लिंक पर क्लिक",
];

const URGENCY = [
  "abhi ke abhi", "abhi bhejo", "abhi karo", "turant", "तुरंत", "jaldi", "जल्दी", "immediately", "right now", "urgent", "अर्जेंट", "2 ghante",
  "do ghante", "aaj hi", "आज ही", "within an hour", "ek ghante", "last chance", "foran", "फ़ौरन",
];

const FAKE_DOCS = [
  "warrant", "वारंट", "id card dikhaya", "letter bheja", "notice", "नोटिस", "court order", "arrest warrant",
  "fir copy", "document bheja", "whatsapp pe letter", "uniform", "वर्दी", "logo", "stamp", "official letter",
];

const MONEY_SENT = [
  "bhej diye", "bhej diya", "भेज दिए", "भेज दिया", "already paid", "i paid", "i have paid", "paid already",
  "transfer kar diya", "transfer kar diye", "ट्रांसफर कर दिया", "de diye", "दे दिए", "pay kar diya", "paise chale gaye",
  "पैसे चले गए", "money sent", "i sent money", "sent the money", "kat gaye", "पैसे कट गए",
];

const VIDEO = ["video call", "वीडियो कॉल", "video pe", "camera", "कैमरा", "skype", "स्काइप", "whatsapp video"];
const WHATSAPP = ["whatsapp", "व्हाट्सएप", "whatsapp call"];

const NUMBER_SOURCE: Rule<NumberSource>[] = [
  { value: "web_search", words: ["google pe", "google par", "internet se", "search kiya", "searched", "google search", "गूगल", "online number", "website pe"] },
  { value: "sms_link", words: ["sms link", "sms mein link", "message mein number", "link in sms", "message ke link"] },
  { value: "bill", words: ["bill pe", "bill par", "बिल पर", "card ke peeche", "back of the card", "passbook"] },
  { value: "contacts", words: ["saved number", "contact mein", "जाना पहचाना नंबर", "known number"] },
];

const COMMANDS: Rule<UserCommand>[] = [
  { value: "paid", words: MONEY_SENT },
  { value: "disconnect", words: ["call kaato", "call kaat do", "phone kaato", "phone kaat do", "फ़ोन काटो", "फोन काट दो", "phone rakh do", "disconnect", "hang up", "cut the call", "phone band karo", "kaat do"] },
  { value: "return_to_call", words: ["wapas jao", "wapas le chalo", "वापस जाओ", "baat karni hai", "return to call", "go back to the call", "back to call", "वापस ले चलो"] },
  { value: "call_family", words: ["ko phone karo", "को फ़ोन करो", "call my son", "call my daughter", "call family", "beta ko phone", "bete ko phone", "family ko phone", "ghar pe phone"] },
  { value: "call_1930", words: ["1930", "उन्नीस सौ तीस", "police helpline", "cyber helpline"] },
  { value: "repeat", words: ["phir se", "फिर से", "repeat", "say again", "dobara", "दोबारा", "kya bola", "samjha nahi"] },
  { value: "slower", words: ["dhire", "धीरे", "slowly", "slower", "aaram se", "आराम से"] },
  { value: "stop", words: ["band karo ruko", "stop ruko", "bas karo", "बस करो", "stop"] },
];

const YES = ["haan", "han", "haa", "ha", "हाँ", "हां", "हा", "ji haan", "jee", "ji", "yes", "yeah", "yup", "bilkul", "बिल्कुल", "sahi", "हाँ जी", "aamaa", "avunu", "hoy", "haan bola", "bola tha"];
const NO = ["nahi", "nahin", "नहीं", "नही", "no", "nope", "na", "ना", "bilkul nahi", "nai", "illa", "illai", "nako", "kuch nahi"];
const DONT_KNOW = ["pata nahi", "पता नहीं", "maloom nahi", "मालूम नहीं", "don't know", "do not know", "not sure", "yaad nahi", "याद नहीं", "i don't remember"];

/** Find a phrase in the token list. Returns the token index of each match. */
function findPhrase(tokens: string[], phrase: string): number[] {
  const p = normalise(phrase).split(" ").filter(Boolean);
  if (p.length === 0) return [];
  const hits: number[] = [];
  for (let i = 0; i + p.length <= tokens.length; i++) {
    let ok = true;
    for (let j = 0; j < p.length; j++) {
      // A single short Latin word must match exactly; longer words may be a prefix
      // ("arrest" matches "arrested"), Devanagari words may carry suffixes.
      const t = tokens[i + j];
      const w = p[j];
      const exact = t === w;
      const prefix = w.length >= 4 && t.startsWith(w);
      if (!exact && !prefix) {
        ok = false;
        break;
      }
    }
    if (ok) hits.push(i);
  }
  return hits;
}

/** True if a negation word sits within `window` words around the phrase. */
function negatedAt(ctx: Ctx, index: number, length: number, window = 4): boolean {
  const { tokens, consumed } = ctx;
  const isNeg = (i: number) => NEGATIONS.has(tokens[i]) && !consumed.has(i);
  for (let i = index - 1, n = 0; i >= 0 && n < window && tokens[i] !== BOUNDARY; i--, n++) if (isNeg(i)) return true;
  const end = index + length;
  for (let i = end, n = 0; i < tokens.length && n < window && tokens[i] !== BOUNDARY; i++, n++) if (isNeg(i)) return true;
  return false;
}

interface Ctx {
  tokens: string[];
  /** Negation words that belong to a "don't tell" style phrase: they do not negate neighbours. */
  consumed: Set<number>;
}

/**
 * True if the phrase occurs at least once without a negation nearby.
 * Phrases that contain a negation themselves ("kisi ko mat batana") are never "negated".
 */
function isSelfNegating(phrase: string): boolean {
  return normalise(phrase).split(" ").some((w) => NEGATIONS.has(w));
}

function present(ctx: Ctx, phrase: string): boolean {
  const len = normalise(phrase).split(" ").length;
  const selfNegating = isSelfNegating(phrase);
  for (const i of findPhrase(ctx.tokens, phrase)) {
    if (selfNegating || !negatedAt(ctx, i, len)) return true;
  }
  return false;
}

function anyPresent(ctx: Ctx, phrases: string[]): string | null {
  for (const p of phrases) if (present(ctx, p)) return p;
  return null;
}

function firstRule<T>(ctx: Ctx, rules: Rule<T>[]): { value: T; word: string } | null {
  for (const r of rules) {
    const w = anyPresent(ctx, r.words);
    if (w) return { value: r.value, word: w };
  }
  return null;
}

let selfNegatingPhrases: string[] | null = null;

function buildCtx(text: string): Ctx {
  const tokens = normalise(text).split(" ").filter(Boolean);
  const consumed = new Set<number>();
  selfNegatingPhrases ??= [...SECRECY, ...STAY_ON_CALL].filter(isSelfNegating);
  for (const p of selfNegatingPhrases) {
    const len = normalise(p).split(" ").length;
    for (const i of findPhrase(tokens, p)) for (let j = i; j < i + len; j++) if (NEGATIONS.has(tokens[j])) consumed.add(j);
  }
  return { tokens, consumed };
}

/** Extract an amount in rupees: "50,000", "2 lakh", "दो लाख" (digits only for Devanagari). */
export function extractAmount(text: string): number | null {
  const t = text.toLowerCase().replace(/,/g, "");
  const lakh = t.match(/(\d+(?:\.\d+)?)\s*(lakh|lac|लाख)/);
  if (lakh) return Math.round(parseFloat(lakh[1]) * 100000);
  const crore = t.match(/(\d+(?:\.\d+)?)\s*(crore|करोड़)/);
  if (crore) return Math.round(parseFloat(crore[1]) * 10000000);
  const hazar = t.match(/(\d+)\s*(hazaar|hazar|हज़ार|हजार|thousand)/);
  if (hazar) return parseInt(hazar[1], 10) * 1000;
  const rupees = t.match(/(?:₹|rs\.?|rupees?|रुपये)\s*(\d{3,})|(\d{3,})\s*(?:₹|rs|rupees?|रुपये|rupaye)/);
  if (rupees) return parseInt(rupees[1] ?? rupees[2], 10);
  return null;
}

/** Interpret a short answer to Ruko's yes/no question. */
export function answerKind(text: string): "yes" | "no" | "dont_know" | null {
  const ctx = buildCtx(text);
  const tokens = ctx.tokens.filter((t) => t !== BOUNDARY);
  if (tokens.length === 0) return null;
  if (DONT_KNOW.some((d) => findPhrase(tokens, d).length > 0)) return "dont_know";
  const head = tokens.slice(0, 4);
  if (head.some((t) => STRONG_NO.has(t))) return "no";
  if (YES.some((y) => findPhrase(head, y).length > 0)) return "yes";
  if (NO.some((n) => findPhrase(head, n).length > 0)) return "no";
  return null;
}

/** Fields that a yes/no answer sets, per question. */
export const QUESTION_FIELDS: Record<QuestionId, (keyof Signals)[]> = {
  Q_MONEY: ["moneyRequest"],
  Q_SECRECY: ["secrecyDemand", "stayOnCallDemand"],
  Q_CREDENTIAL_APP: ["credentialRequest", "remoteAppRequest"],
};

export function extractKeywords(text: string, lastQuestion: QuestionId | null = null): Extraction {
  const ctx = buildCtx(` ${text} `);
  const tokens = ctx.tokens.filter((t) => t !== BOUNDARY);
  const signals: Partial<Signals> = {};
  const evidence: string[] = [];
  const note = (w: string | null) => {
    if (w && evidence.length < 3 && !evidence.includes(w)) evidence.push(w);
  };

  const auth = firstRule(ctx, AUTHORITY);
  if (auth) {
    signals.authority = auth.value;
    note(auth.word);
  }
  const threat = firstRule(ctx, THREAT);
  if (threat) {
    signals.threat = threat.value;
    note(threat.word);
  }
  const pay = firstRule(ctx, PAY_METHOD);
  if (pay) signals.payMethod = pay.value;

  const sent = anyPresent(ctx, MONEY_SENT);
  const money = anyPresent(ctx, MONEY_REQUEST) ?? (sent ? null : anyPresent(ctx, AMOUNT_WORDS));
  if (money || (pay && !sent)) {
    signals.moneyRequest = "yes";
    note(money);
  }
  const secrecy = anyPresent(ctx, SECRECY);
  if (secrecy) {
    signals.secrecyDemand = "yes";
    note(secrecy);
  }
  const stay = anyPresent(ctx, STAY_ON_CALL);
  if (stay) {
    signals.stayOnCallDemand = "yes";
    note(stay);
  }
  const cred = firstRule(ctx, CREDENTIAL);
  if (cred) {
    signals.credentialRequest = "yes";
    signals.credentialKind = cred.value;
    note(cred.word);
  }
  const remote = anyPresent(ctx, REMOTE_APP);
  if (remote) {
    signals.remoteAppRequest = "yes";
    note(remote);
  }
  if (anyPresent(ctx, URGENCY)) signals.urgency = "yes";
  if (anyPresent(ctx, FAKE_DOCS)) signals.fakeDocuments = "yes";
  if (sent) signals.moneyAlreadySent = "yes";

  const amount = extractAmount(text);
  if (amount !== null) signals.amountInr = amount;

  let channel: Channel | null = null;
  if (anyPresent(ctx, VIDEO)) channel = "video_call";
  else if (anyPresent(ctx, WHATSAPP)) channel = "whatsapp_call";
  if (channel) signals.channel = channel;

  const source = firstRule(ctx, NUMBER_SOURCE);
  if (source) signals.numberSource = source.value;

  // A courier OTP with no other words is a delivery OTP, not a bank OTP.
  if (signals.credentialKind === "bank_otp" && signals.authority === "courier" && !/bank|बैंक/.test(text.toLowerCase())) {
    signals.credentialKind = "delivery_otp";
  }

  // Answer to Ruko's last question.
  // Commands: every negation counts ("don't disconnect" in a story is not a command).
  let command: UserCommand = firstRule({ tokens: ctx.tokens, consumed: new Set() }, COMMANDS)?.value ?? "none";
  if (lastQuestion) {
    const a = answerKind(text);
    if (a === "yes" || a === "no") {
      for (const f of QUESTION_FIELDS[lastQuestion]) {
        // A plain answer sets every field of the question; a detailed answer keeps what it said.
        if (signals[f] === undefined || a === "no") (signals as Record<string, unknown>)[f] = a;
      }
      if (command === "none") command = a;
    } else if (a === "dont_know" && command === "none") {
      command = "dont_know";
    }
  }
  // "Stop" inside a scam story (e.g. "stop the case") is not a command unless it is short.
  if (command === "stop" && tokens.length > 4) command = "none";

  return { signals, command, evidence };
}
