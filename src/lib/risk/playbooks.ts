import type { Lang, PlaybookId, Signals } from "../types";

/**
 * Which written language to show a playbook's fact, label and signal chips in.
 * Hindi, English and Punjabi are hand-written; every other language reads the English, the
 * same Tier 1 / Tier 2 split `src/lib/dialog/templates.ts` uses for the spoken reply.
 */
export function factLang(lang: Lang): "en" | "hi" | "pa" {
  return lang === "hi-IN" ? "hi" : lang === "pa-IN" ? "pa" : "en";
}

export interface Playbook {
  id: PlaybookId;
  label: { en: string; hi: string; pa: string };
  /** The one calm fact Ruko says with the verdict. */
  fact: { en: string; hi: string; pa: string };
  /** Official place to check or report. Verify each link before a public demo. */
  source: string;
  /** How many signals of this pattern are present. Used to pick the playbook. */
  match: (s: Signals) => number;
}

const POLICE_LIKE = new Set(["police", "cbi", "ed", "court"]);

const yes = (v: string) => (v === "yes" ? 1 : 0);
const is = (v: string, ...options: string[]) => (options.includes(v) ? 1 : 0);
/** Extra signals count only when the pattern's defining signal is present. */
const gate = (defining: number, extras: number) => (defining > 0 ? defining + extras : 0);

export const PLAYBOOKS: Record<PlaybookId, Playbook> = {
  digital_arrest: {
    id: "digital_arrest",
    label: { en: "Digital arrest (fake police / CBI)", hi: "डिजिटल अरेस्ट (नकली पुलिस / CBI)", pa: "ਡਿਜ਼ੀਟਲ ਗ੍ਰਿਫ਼ਤਾਰੀ (ਨਕਲੀ ਪੁਲਿਸ / CBI)" },
    fact: {
      en: "Indian law has no digital arrest. Police never ask for money on a call.",
      hi: "भारतीय कानून में डिजिटल अरेस्ट नहीं होता। पुलिस कभी फ़ोन पर पैसे नहीं माँगती।",
      pa: "ਭਾਰਤੀ ਕਾਨੂੰਨ ਵਿੱਚ ਡਿਜ਼ੀਟਲ ਗ੍ਰਿਫ਼ਤਾਰੀ ਨਹੀਂ ਹੁੰਦੀ। ਪੁਲਿਸ ਕਦੇ ਵੀ ਫੋਨ 'ਤੇ ਪੈਸੇ ਨਹੀਂ ਮੰਗਦੀ।",
    },
    source: "https://cybercrime.gov.in",
    match: (s) =>
      (POLICE_LIKE.has(s.authority) ? 2 : 0) +
      is(s.threat, "arrest", "legal_case") * 2 +
      yes(s.secrecyDemand) + yes(s.stayOnCallDemand) + yes(s.fakeDocuments) +
      is(s.channel, "video_call"),
  },
  bank_kyc_block: {
    id: "bank_kyc_block",
    label: { en: "Fake bank / KYC block", hi: "नकली बैंक / KYC बंद", pa: "ਨਕਲੀ ਬੈਂਕ / KYC ਬਲੌਕ" },
    fact: {
      en: "Banks never ask for an OTP, a PIN or a password on a call.",
      hi: "बैंक कभी फ़ोन पर OTP, PIN या पासवर्ड नहीं माँगता।",
      pa: "ਬੈਂਕ ਕਦੇ ਵੀ ਫੋਨ 'ਤੇ OTP, PIN ਜਾਂ ਪਾਸਵਰਡ ਨਹੀਂ ਮੰਗਦੇ।",
    },
    source: "https://rbikehtahai.rbi.org.in",
    match: (s) =>
      is(s.authority, "bank", "rbi") * 2 +
      is(s.threat, "account_freeze", "kyc_expiry") * 2 +
      (s.credentialRequest === "yes" && s.credentialKind !== "delivery_otp" ? 2 : 0) +
      yes(s.remoteAppRequest),
  },
  parcel_drugs_customs: {
    id: "parcel_drugs_customs",
    label: { en: "Drugs in a parcel (fake customs)", hi: "पार्सल में ड्रग्स (नकली कस्टम्स)", pa: "ਪਾਰਸਲ ਵਿੱਚ ਨਸ਼ਾ (ਨਕਲੀ ਕਸਟਮਸ)" },
    fact: {
      en: "Customs and police do not settle a parcel case on a phone call.",
      hi: "कस्टम्स और पुलिस पार्सल का केस फ़ोन पर नहीं निपटाते।",
      pa: "ਕਸਟਮਸ ਅਤੇ ਪੁਲਿਸ ਫੋਨ 'ਤੇ ਪਾਰਸਲ ਕੇਸ ਨਹੀਂ ਸੁਲਝਾਉਂਦੇ।",
    },
    source: "https://cybercrime.gov.in",
    match: (s) =>
      gate(is(s.threat, "parcel_drugs") * 3 + is(s.authority, "customs", "narcotics") * 2, yes(s.moneyRequest) + is(s.authority, "courier")),
  },
  electricity_disconnection: {
    id: "electricity_disconnection",
    label: { en: "Electricity cut threat", hi: "बिजली कटने की धमकी", pa: "ਬਿਜਲੀ ਕੱਟਣ ਦੀ ਧਮਕੀ" },
    fact: {
      en: "The electricity company does not cut power after one call. Check the bill on the official app.",
      hi: "बिजली कंपनी एक फ़ोन के बाद बिजली नहीं काटती। बिल आधिकारिक ऐप पर देखिए।",
      pa: "ਬਿਜਲੀ ਕੰਪਨੀ ਇੱਕ ਕਾਲ ਤੋਂ ਬਾਅਦ ਬਿਜਲੀ ਨਹੀਂ ਕੱਟਦੀ। ਬਿੱਲ ਅਧਿਕਾਰਕ ਐਪ 'ਤੇ ਚੈੱਕ ਕਰੋ।",
    },
    source: "https://sancharsaathi.gov.in",
    match: (s) =>
      gate(is(s.authority, "electricity") * 2 + is(s.threat, "power_cut") * 2, yes(s.urgency) + yes(s.remoteAppRequest)),
  },
  relative_emergency: {
    id: "relative_emergency",
    label: { en: "Relative in trouble", hi: "रिश्तेदार मुसीबत में", pa: "ਰਿਸ਼ਤੇਦਾਰ ਮੁਸੀਬਤ ਵਿੱਚ" },
    fact: {
      en: "Fraudsters can copy a voice. Call your relative on the number you know.",
      hi: "धोखेबाज़ आवाज़ की नकल कर सकते हैं। अपने रिश्तेदार को उनके जाने-पहचाने नंबर पर फ़ोन कीजिए।",
      pa: "ਠੱਗ ਆਵਾਜ਼ ਦੀ ਨਕਲ ਕਰ ਸਕਦੇ ਹਨ। ਆਪਣੇ ਰਿਸ਼ਤੇਦਾਰ ਨੂੰ ਜਾਣ-ਪਛਾਣ ਦੇ ਨੰਬਰ 'ਤੇ ਕਾਲ ਕਰੋ।",
    },
    source: "https://cybercrime.gov.in",
    match: (s) =>
      gate(is(s.authority, "relative") * 2 + is(s.threat, "relative_in_danger") * 3, yes(s.moneyRequest) + yes(s.urgency)),
  },
  sim_block_trai: {
    id: "sim_block_trai",
    label: { en: "SIM block (fake TRAI / DoT)", hi: "SIM बंद (नकली TRAI / DoT)", pa: "SIM ਬਲੌਕ (ਨਕਲੀ TRAI / DoT)" },
    fact: {
      en: "TRAI does not block SIM cards by phone call.",
      hi: "TRAI फ़ोन करके SIM बंद नहीं करता।",
      pa: "TRAI ਫੋਨ ਕਾਲ ਦੁਆਰਾ SIM ਕਾਰਡ ਬਲੌਕ ਨਹੀਂ ਕਰਦਾ।",
    },
    source: "https://sancharsaathi.gov.in",
    match: (s) => is(s.authority, "trai", "dot", "telecom") * 2 + is(s.threat, "sim_block") * 3,
  },
  investment_trading: {
    id: "investment_trading",
    label: { en: "Investment / trading profit", hi: "निवेश / ट्रेडिंग मुनाफ़ा", pa: "ਨਿਵੇਸ਼ / ਟਰੇਡਿੰਗ ਲਾਭ" },
    fact: {
      en: "Nobody can promise fixed high profit. Do not send money to a stranger's app.",
      hi: "कोई भी पक्का बड़ा मुनाफ़ा नहीं दे सकता। किसी अनजान के ऐप में पैसे मत डालिए।",
      pa: "ਕੋਈ ਵੀ ਨਿਸ਼ਚਿਤ ਉੱਚਾ ਲਾਭ ਦਾ ਵਾਅਦਾ ਨਹੀਂ ਕਰ ਸਕਦਾ। ਕਿਸੇ ਅਣਜਾਣ ਦੇ ਐਪ ਨੂੰ ਪੈਸਾ ਨਾ ਭੇਜੋ।",
    },
    source: "https://sachet.rbi.org.in",
    match: (s) =>
      gate(is(s.authority, "investment_advisor") * 3, yes(s.moneyRequest) + is(s.payMethod, "crypto") * 2),
  },
  refund_wrong_transfer: {
    id: "refund_wrong_transfer",
    label: { en: "Refund / wrong transfer", hi: "रिफ़ंड / गलत ट्रांसफ़र", pa: "ਰਿਫੰਡ / ਗਲਤ ਟਰਾਂਸਫਰ" },
    fact: {
      en: "Nobody needs your PIN to send you money.",
      hi: "आपको पैसे भेजने के लिए किसी को आपका PIN नहीं चाहिए।",
      pa: "ਤੁਹਾਨੂੰ ਪੈਸਾ ਭੇਜਣ ਲਈ ਕਿਸੇ ਨੂੰ ਤੁਹਾਡਾ PIN ਨਹੀਂ ਚਾਹੀਦਾ।",
    },
    source: "https://rbikehtahai.rbi.org.in",
    match: (s) => (s.credentialKind === "pin" ? 2 + is(s.payMethod, "upi") + yes(s.urgency) : 0),
  },
  delivery_otp: {
    id: "delivery_otp",
    label: { en: "Courier asking for an OTP", hi: "कूरियर OTP माँग रहा है", pa: "ਕੂਰੀਅਰ OTP ਮੰਗ ਰਿਹਾ ਹੈ" },
    fact: {
      en: "Give a delivery OTP only at your door. Never give a bank OTP.",
      hi: "डिलीवरी OTP सिर्फ़ दरवाज़े पर दीजिए। बैंक का OTP कभी मत दीजिए।",
      pa: "ਡਿਲੀਵਰੀ OTP ਸਿਰਫ਼ ਦਰਵਾਜ਼ੇ 'ਤੇ ਦਿਓ। ਬੈਂਕ OTP ਕਦੇ ਨਾ ਦਿਓ।",
    },
    source: "https://cybercrime.gov.in",
    // Only chosen by the explicit delivery-OTP rule in the engine.
    match: () => 0,
  },
  generic: {
    id: "generic",
    label: { en: "Pressure scam", hi: "दबाव वाला धोखा", pa: "ਦਬਾਅ ਵਾਲਾ ਧੋਖਾ" },
    fact: {
      en: "A real officer never asks you to keep a secret from your family.",
      hi: "असली अफ़सर कभी नहीं कहता कि परिवार से बात छुपाओ।",
      pa: "ਅਸਲੀ ਅਧਿਕਾਰੀ ਕਦੇ ਵੀ ਤੁਹਾਨੂੰ ਆਪਣੇ ਪਰਿਵਾਰ ਤੋਂ ਗੁਪਤ ਰੱਖਣ ਲਈ ਨਹੀਂ ਕਹਿੰਦਾ।",
    },
    source: "https://cybercrime.gov.in",
    match: () => 0,
  },
};

/** Plain words for the family alert and the verdict card. */
export const SIGNAL_WORDS: Record<string, { en: string; hi: string; pa: string }> = {
  authority: { en: "named an office or company", hi: "किसी दफ़्तर या कंपनी का नाम लिया", pa: "ਕਿਸੇ ਦਫ਼ਤਰ ਜਾਂ ਕੰਪਨੀ ਦਾ ਨਾਮ ਲਿਆ" },
  threat: { en: "made a threat", hi: "धमकी दी", pa: "ਧਮਕੀ ਦਿੱਤੀ" },
  moneyRequest: { en: "asked for money", hi: "पैसे माँगे", pa: "ਪੈਸਾ ਮੰਗਿਆ" },
  payMethod: { en: "asked for gift card / crypto", hi: "गिफ़्ट कार्ड / क्रिप्टो माँगा", pa: "ਗਿਫ਼ਟ ਕਾਰਡ / ਕ੍ਰਿਪਟੋ ਮੰਗਿਆ" },
  secrecyDemand: { en: "said to tell nobody", hi: "किसी को न बताने को कहा", pa: "ਕਿਸੇ ਨੂੰ ਨਾ ਦੱਸਣ ਕਿਹਾ" },
  stayOnCallDemand: { en: "said not to disconnect", hi: "फ़ोन न काटने को कहा", pa: "ਫੋਨ ਨਾ ਕੱਟਣ ਲਈ ਕਿਹਾ" },
  credentialRequest: { en: "asked for OTP / PIN", hi: "OTP / PIN माँगा", pa: "OTP / PIN ਮੰਗਿਆ" },
  remoteAppRequest: { en: "asked to install an app", hi: "ऐप डाउनलोड करवाया", pa: "ਐਪ ਇੰਸਟਾਲ ਕਰਨ ਲਈ ਕਿਹਾ" },
  urgency: { en: "said it is urgent", hi: "जल्दी करने को कहा", pa: "ਤੁਰੰਤ ਕਰਨ ਲਈ ਕਿਹਾ" },
  fakeDocuments: { en: "showed a 'warrant' or ID", hi: "'वारंट' या ID दिखाया", pa: "'ਵਾਰੰਟ' ਜਾਂ ID ਦਿਖਾਇਆ" },
  international: { en: "international number", hi: "विदेशी नंबर", pa: "ਅੰਤਰਰਾਸ਼ਟਰੀ ਨੰਬਰ" },
  notInContacts: { en: "number not in contacts", hi: "नंबर संपर्कों में नहीं", pa: "ਸੰਪਰਕਾਂ ਵਿੱਚ ਨਹੀਂ ਨੰਬਰ" },
  videoCall: { en: "video call", hi: "वीडियो कॉल", pa: "ਵੀਡੀਓ ਕਾਲ" },
  riskyNumberSource: { en: "number from a web search or SMS link", hi: "नंबर इंटरनेट/SMS लिंक से मिला", pa: "ਵੈੱਬ ਜਾਂ SMS ਲਿੰਕ ਤੋਂ ਨੰਬਰ" },
  moneyAlreadySent: { en: "money already sent", hi: "पैसे भेज दिए", pa: "ਪੈਸਾ ਪਹਿਲਾਂ ਹੀ ਭੇਜਿਆ" },
};
