import type { PlaybookId, Signals } from "../types";

export interface Playbook {
  id: PlaybookId;
  label: { en: string; hi: string };
  /** The one calm fact Ruko says with the verdict. */
  fact: { en: string; hi: string };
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
    label: { en: "Digital arrest (fake police / CBI)", hi: "डिजिटल अरेस्ट (नकली पुलिस / CBI)" },
    fact: {
      en: "Indian law has no digital arrest. Police never ask for money on a call.",
      hi: "भारतीय कानून में डिजिटल अरेस्ट नहीं होता। पुलिस कभी फ़ोन पर पैसे नहीं माँगती।",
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
    label: { en: "Fake bank / KYC block", hi: "नकली बैंक / KYC बंद" },
    fact: {
      en: "Banks never ask for an OTP, a PIN or a password on a call.",
      hi: "बैंक कभी फ़ोन पर OTP, PIN या पासवर्ड नहीं माँगता।",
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
    label: { en: "Drugs in a parcel (fake customs)", hi: "पार्सल में ड्रग्स (नकली कस्टम्स)" },
    fact: {
      en: "Customs and police do not settle a parcel case on a phone call.",
      hi: "कस्टम्स और पुलिस पार्सल का केस फ़ोन पर नहीं निपटाते।",
    },
    source: "https://cybercrime.gov.in",
    match: (s) =>
      gate(is(s.threat, "parcel_drugs") * 3 + is(s.authority, "customs", "narcotics") * 2, yes(s.moneyRequest) + is(s.authority, "courier")),
  },
  electricity_disconnection: {
    id: "electricity_disconnection",
    label: { en: "Electricity cut threat", hi: "बिजली कटने की धमकी" },
    fact: {
      en: "The electricity company does not cut power after one call. Check the bill on the official app.",
      hi: "बिजली कंपनी एक फ़ोन के बाद बिजली नहीं काटती। बिल आधिकारिक ऐप पर देखिए।",
    },
    source: "https://sancharsaathi.gov.in",
    match: (s) =>
      gate(is(s.authority, "electricity") * 2 + is(s.threat, "power_cut") * 2, yes(s.urgency) + yes(s.remoteAppRequest)),
  },
  relative_emergency: {
    id: "relative_emergency",
    label: { en: "Relative in trouble", hi: "रिश्तेदार मुसीबत में" },
    fact: {
      en: "Fraudsters can copy a voice. Call your relative on the number you know.",
      hi: "धोखेबाज़ आवाज़ की नकल कर सकते हैं। अपने रिश्तेदार को उनके जाने-पहचाने नंबर पर फ़ोन कीजिए।",
    },
    source: "https://cybercrime.gov.in",
    match: (s) =>
      gate(is(s.authority, "relative") * 2 + is(s.threat, "relative_in_danger") * 3, yes(s.moneyRequest) + yes(s.urgency)),
  },
  sim_block_trai: {
    id: "sim_block_trai",
    label: { en: "SIM block (fake TRAI / DoT)", hi: "SIM बंद (नकली TRAI / DoT)" },
    fact: {
      en: "TRAI does not block SIM cards by phone call.",
      hi: "TRAI फ़ोन करके SIM बंद नहीं करता।",
    },
    source: "https://sancharsaathi.gov.in",
    match: (s) => is(s.authority, "trai", "dot", "telecom") * 2 + is(s.threat, "sim_block") * 3,
  },
  investment_trading: {
    id: "investment_trading",
    label: { en: "Investment / trading profit", hi: "निवेश / ट्रेडिंग मुनाफ़ा" },
    fact: {
      en: "Nobody can promise fixed high profit. Do not send money to a stranger's app.",
      hi: "कोई भी पक्का बड़ा मुनाफ़ा नहीं दे सकता। किसी अनजान के ऐप में पैसे मत डालिए।",
    },
    source: "https://sachet.rbi.org.in",
    match: (s) =>
      gate(is(s.authority, "investment_advisor") * 3, yes(s.moneyRequest) + is(s.payMethod, "crypto") * 2),
  },
  refund_wrong_transfer: {
    id: "refund_wrong_transfer",
    label: { en: "Refund / wrong transfer", hi: "रिफ़ंड / गलत ट्रांसफ़र" },
    fact: {
      en: "Nobody needs your PIN to send you money.",
      hi: "आपको पैसे भेजने के लिए किसी को आपका PIN नहीं चाहिए।",
    },
    source: "https://rbikehtahai.rbi.org.in",
    match: (s) => (s.credentialKind === "pin" ? 2 + is(s.payMethod, "upi") + yes(s.urgency) : 0),
  },
  delivery_otp: {
    id: "delivery_otp",
    label: { en: "Courier asking for an OTP", hi: "कूरियर OTP माँग रहा है" },
    fact: {
      en: "Give a delivery OTP only at your door. Never give a bank OTP.",
      hi: "डिलीवरी OTP सिर्फ़ दरवाज़े पर दीजिए। बैंक का OTP कभी मत दीजिए।",
    },
    source: "https://cybercrime.gov.in",
    // Only chosen by the explicit delivery-OTP rule in the engine.
    match: () => 0,
  },
  generic: {
    id: "generic",
    label: { en: "Pressure scam", hi: "दबाव वाला धोखा" },
    fact: {
      en: "A real officer never asks you to keep a secret from your family.",
      hi: "असली अफ़सर कभी नहीं कहता कि परिवार से बात छुपाओ।",
    },
    source: "https://cybercrime.gov.in",
    match: () => 0,
  },
};

/** Plain words for the family alert and the verdict card. */
export const SIGNAL_WORDS: Record<string, { en: string; hi: string }> = {
  authority: { en: "named an office or company", hi: "किसी दफ़्तर या कंपनी का नाम लिया" },
  threat: { en: "made a threat", hi: "धमकी दी" },
  moneyRequest: { en: "asked for money", hi: "पैसे माँगे" },
  payMethod: { en: "asked for gift card / crypto", hi: "गिफ़्ट कार्ड / क्रिप्टो माँगा" },
  secrecyDemand: { en: "said to tell nobody", hi: "किसी को न बताने को कहा" },
  stayOnCallDemand: { en: "said not to disconnect", hi: "फ़ोन न काटने को कहा" },
  credentialRequest: { en: "asked for OTP / PIN", hi: "OTP / PIN माँगा" },
  remoteAppRequest: { en: "asked to install an app", hi: "ऐप डाउनलोड करवाया" },
  urgency: { en: "said it is urgent", hi: "जल्दी करने को कहा" },
  fakeDocuments: { en: "showed a 'warrant' or ID", hi: "'वारंट' या ID दिखाया" },
  international: { en: "international number", hi: "विदेशी नंबर" },
  notInContacts: { en: "number not in contacts", hi: "नंबर संपर्कों में नहीं" },
  videoCall: { en: "video call", hi: "वीडियो कॉल" },
  riskyNumberSource: { en: "number from a web search or SMS link", hi: "नंबर इंटरनेट/SMS लिंक से मिला" },
  moneyAlreadySent: { en: "money already sent", hi: "पैसे भेज दिए" },
};
