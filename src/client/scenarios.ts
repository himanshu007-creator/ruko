import type { NumberSource } from "@/lib/types";

// The caller panel: six scripted scammer lines plus one genuine courier line.
// Numbers are fictional and masked.

export interface CallerLine {
  id: string;
  label: string;
  text: string;
  lang: string;
  /** What the elder might tell Ruko afterwards (pre-fills the "type" box in a demo). */
  elderRetell: string;
}

export const SCAM_LINES: CallerLine[] = [
  {
    id: "cbi",
    label: "Fake CBI officer",
    lang: "hi-IN",
    text: "Main CBI se Inspector Verma bol raha hoon. Aapke Aadhaar se money laundering ka case bana hai.",
    elderRetell: "Ye CBI wala bol raha hai, mera Aadhaar case mein hai.",
  },
  {
    id: "arrest",
    label: "Digital arrest",
    lang: "hi-IN",
    text: "Aap digital arrest mein hain. Phone mat kaatiye, video on rakhiye.",
    elderRetell: "Bola main digital arrest mein hoon, phone mat katna.",
  },
  {
    id: "secret",
    label: "Tell nobody",
    lang: "hi-IN",
    text: "Ye national secret case hai. Apne bete ko bhi mat batana.",
    elderRetell: "Bola kisi ko mat batana, bete ko bhi nahi.",
  },
  {
    id: "money",
    label: "Send money",
    lang: "hi-IN",
    text: "Verification ke liye do lakh rupaye RBI account mein abhi transfer kijiye.",
    elderRetell: "Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang raha hai.",
  },
  {
    id: "parcel",
    label: "Drugs parcel",
    lang: "en-IN",
    text: "This is FedEx. A parcel in your name was seized by customs. It contains drugs.",
    elderRetell: "FedEx wala bola mere naam ka parcel pakda gaya, usme drugs hain.",
  },
  {
    id: "anydesk",
    label: "Install AnyDesk",
    lang: "en-IN",
    text: "Madam, please download the AnyDesk app now. We will check your bank account.",
    elderRetell: "Bank wala bol raha hai AnyDesk app download karo.",
  },
];

export const GENUINE_LINE: CallerLine = {
  id: "courier",
  label: "Genuine courier (delivery OTP)",
  lang: "hi-IN",
  text: "Namaste, Amazon delivery hai, main gate pe hoon. Delivery OTP bata dijiye.",
  elderRetell: "Amazon delivery wala gate pe hai, delivery OTP maang raha hai.",
};

export interface CallSetup {
  callerNumber: string;
  callerName: string | null;
  inContacts: boolean;
  international: boolean;
  videoCall: boolean;
  numberSource: NumberSource;
}

export const DEFAULT_CALL: CallSetup = {
  callerNumber: "+91 98XXX XXX21",
  callerName: null,
  inContacts: false,
  international: false,
  videoCall: false,
  numberSource: "unknown_caller",
};

export const COURIER_CALL: CallSetup = { ...DEFAULT_CALL, callerNumber: "+91 80XXX XXX07" };

/** The one-tap demo: a fake CBI officer escalates in four lines. */
export const SCAM_SCRIPT: CallerLine[] = ["cbi", "arrest", "secret", "money"].map((id) => SCAM_LINES.find((l) => l.id === id)!);
