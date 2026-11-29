// Shared types for Ruko. These run on the server AND in the browser (offline mode),
// so this folder must stay free of Node-only imports.

export const LANGS = [
  "hi-IN", "en-IN", "bn-IN", "gu-IN", "kn-IN", "ml-IN",
  "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN",
] as const;
export type Lang = (typeof LANGS)[number];

export type SessionMode = "in_call_hold" | "after_call" | "touch_only";

/** How the elder got this number. Round 1.2 correction: replaces "elder initiated contact". */
export type NumberSource =
  | "contacts"      // saved contact: lowers risk
  | "bill"          // number printed on a bill / card: lowers risk
  | "web_search"    // fake helplines live here: raises risk
  | "sms_link"      // number from an SMS link: raises risk
  | "unknown_caller"
  | "unknown";

export interface CallContext {
  /** null when we do not know (after a call, simulator without a number). */
  inContacts: boolean | null;
  international: boolean | null;
  videoCall: boolean;
  numberSource: NumberSource;
}

export type Authority =
  | "police" | "cbi" | "ed" | "narcotics" | "customs" | "court" | "trai" | "dot"
  | "rbi" | "bank" | "income_tax" | "courier" | "electricity" | "telecom"
  | "relative" | "investment_advisor" | "other" | "none" | "unknown";

export type Threat =
  | "arrest" | "account_freeze" | "sim_block" | "legal_case" | "parcel_drugs"
  | "power_cut" | "kyc_expiry" | "relative_in_danger" | "none" | "unknown";

export type PayMethod =
  | "upi" | "bank_transfer" | "cash" | "gift_card" | "crypto" | "none" | "unknown";

export type CredentialKind = "bank_otp" | "pin" | "password" | "delivery_otp" | "aadhaar" | "unknown";

export type Channel = "phone_call" | "whatsapp_call" | "video_call" | "sms" | "unknown";

export type Tri = "yes" | "no" | "unknown";

/** The 14 facts from the builder prompt. Every demand is something the CALLER did. */
export interface Signals {
  authority: Authority;
  threat: Threat;
  moneyRequest: Tri;
  payMethod: PayMethod;
  secrecyDemand: Tri;
  stayOnCallDemand: Tri;
  credentialRequest: Tri;
  credentialKind: CredentialKind;
  remoteAppRequest: Tri;
  urgency: Tri;
  fakeDocuments: Tri;
  moneyAlreadySent: Tri;
  amountInr: number | null;
  channel: Channel;
  numberSource: NumberSource;
}

export type UserCommand =
  | "none" | "repeat" | "slower" | "yes" | "no" | "dont_know" | "call_family" | "call_1930"
  | "disconnect" | "return_to_call" | "stop" | "paid";

export type Risk = "HIGH" | "MEDIUM" | "LOW";

export const PLAYBOOK_IDS = [
  "digital_arrest", "bank_kyc_block", "parcel_drugs_customs",
  "electricity_disconnection", "relative_emergency", "sim_block_trai",
  "investment_trading", "refund_wrong_transfer", "delivery_otp", "generic",
] as const;
export type PlaybookId = (typeof PLAYBOOK_IDS)[number];

export interface RiskResult {
  risk: Risk;
  score: number;
  hardRule: string | null;
  playbook: PlaybookId;
  /** Plain keys of the signals that counted, e.g. "moneyRequest". */
  firedSignals: string[];
}

export type DialogState = "LISTEN" | "ASK" | "VERDICT" | "ALERT_OFFER" | "GOLDEN_HOUR" | "CLOSE";
export type QuestionId = "Q_MONEY" | "Q_SECRECY" | "Q_CREDENTIAL_APP";

/** Touch-mode (Flow E) questions. Answers become signals with full confidence. */
export type TouchQuestionId = "T_AUTHORITY" | "T_MONEY" | "T_SECRECY" | "T_CREDENTIAL" | "T_PAID";

export interface SessionState {
  mode: SessionMode;
  lang: Lang;
  callContext: CallContext;
  elderName: string;
  familyName: string | null;
  hasFamily: boolean;
  autoAlert: boolean;
  signals: Signals;
  state: DialogState;
  asked: QuestionId[];
  lastQuestion: QuestionId | null;
  turns: number;
  emptyTurns: number;
  lastReply: string;
  pace: number;
  result: RiskResult | null;
  alertSent: boolean;
}

export type RukoEvent =
  | { type: "verdict"; risk: Risk; playbook: PlaybookId; firedSignals: string[]; factText: string }
  | { type: "command"; command: "disconnect" | "return_to_call" | "call_family" | "call_1930" }
  | { type: "send_alert"; moneySent: boolean }
  | { type: "golden_hour" }
  | { type: "pace"; pace: number }
  | { type: "show_language" }
  | { type: "show_touch_mode" }
  /** The elder spoke another language. The reply, the voice and the screen all follow them. */
  | { type: "lang"; lang: Lang };

export interface TurnOutput {
  state: SessionState;
  reply: string;
  events: RukoEvent[];
  question: QuestionId | null;
  /** Which extractor produced the facts this turn. */
  extractor: "llm" | "keywords" | "answers" | "none";
}
