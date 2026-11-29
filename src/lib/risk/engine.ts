// The Ruko risk engine. Pure function: no network, no randomness, no LLM.
// Fixed rules decide the verdict. The LLM (or keyword fallback) only extracts facts.

import { PLAYBOOK_IDS, type CallContext, type PlaybookId, type RiskResult, type Signals } from "../types";
import { PLAYBOOKS } from "./playbooks";

const LAW_AUTHORITIES = new Set(["police", "cbi", "ed", "narcotics", "customs", "court", "trai", "dot"]);
const NEUTRAL_AUTHORITIES = new Set(["none", "unknown", "relative"]);

export const SCORE_HIGH = 6;
export const SCORE_MEDIUM = 3;

export function emptySignals(): Signals {
  return {
    authority: "unknown",
    threat: "unknown",
    moneyRequest: "unknown",
    payMethod: "unknown",
    secrecyDemand: "unknown",
    stayOnCallDemand: "unknown",
    credentialRequest: "unknown",
    credentialKind: "unknown",
    remoteAppRequest: "unknown",
    urgency: "unknown",
    fakeDocuments: "unknown",
    moneyAlreadySent: "unknown",
    amountInr: null,
    channel: "unknown",
    numberSource: "unknown",
  };
}

export function defaultCallContext(): CallContext {
  return { inContacts: null, international: null, videoCall: false, numberSource: "unknown" };
}

/** The source of the number: what the elder said wins over the phone's guess. */
export function effectiveNumberSource(s: Signals, ctx: CallContext) {
  return s.numberSource !== "unknown" ? s.numberSource : ctx.numberSource;
}

/** Pick the playbook with the most matched signals. Ties go to PLAYBOOK_IDS order. */
export function pickPlaybook(s: Signals, fallback: PlaybookId = "generic"): PlaybookId {
  let best: PlaybookId = fallback;
  // A playbook needs a defining signal (2 points or more); one weak signal is "generic".
  let bestScore = 1;
  for (const id of PLAYBOOK_IDS) {
    const score = PLAYBOOKS[id].match(s);
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

/**
 * A courier who asks for the delivery OTP is normal in India. Round 1.2 correction:
 * this case is MEDIUM, never HIGH, as long as nothing else looks like a scam.
 */
export function isPlainDeliveryOtp(s: Signals): boolean {
  if (s.credentialRequest !== "yes" || s.credentialKind !== "delivery_otp") return false;
  if (!["courier", "unknown", "none", "other"].includes(s.authority)) return false;
  const otherRedFlags =
    s.moneyRequest === "yes" ||
    s.secrecyDemand === "yes" ||
    s.stayOnCallDemand === "yes" ||
    s.remoteAppRequest === "yes" ||
    s.payMethod === "gift_card" ||
    s.payMethod === "crypto" ||
    !["none", "unknown"].includes(s.threat);
  return !otherRedFlags;
}

interface HardRule {
  id: string;
  test: (s: Signals) => boolean;
  playbook: (s: Signals) => PlaybookId;
}

const HARD_RULES: HardRule[] = [
  {
    id: "H1",
    test: (s) =>
      LAW_AUTHORITIES.has(s.authority) &&
      (s.moneyRequest === "yes" || s.secrecyDemand === "yes" || s.stayOnCallDemand === "yes"),
    playbook: (s) => {
      if (s.threat === "parcel_drugs" || s.authority === "customs" || s.authority === "narcotics") return "parcel_drugs_customs";
      if (s.authority === "trai" || s.authority === "dot") return "sim_block_trai";
      if (s.threat === "relative_in_danger") return "relative_emergency";
      return "digital_arrest";
    },
  },
  {
    id: "H2",
    test: (s) => s.credentialRequest === "yes" && !isPlainDeliveryOtp(s),
    playbook: (s) =>
      s.authority === "bank" || s.authority === "rbi" ? "bank_kyc_block" : pickPlaybook(s, "bank_kyc_block"),
  },
  { id: "H3", test: (s) => s.remoteAppRequest === "yes", playbook: (s) => pickPlaybook(s) },
  {
    id: "H4",
    test: (s) => s.payMethod === "gift_card" || s.payMethod === "crypto",
    playbook: (s) => pickPlaybook(s),
  },
  { id: "H5", test: (s) => s.threat === "parcel_drugs", playbook: () => "parcel_drugs_customs" },
  {
    id: "H6",
    test: (s) => s.threat === "relative_in_danger" && s.moneyRequest === "yes",
    playbook: () => "relative_emergency",
  },
];

/** Score table (Plan.MD 8.11, with the round 1.2 number-source correction). */
export function scoreSignals(s: Signals, ctx: CallContext): { score: number; fired: string[] } {
  const fired: string[] = [];
  let score = 0;
  const add = (points: number, key: string, when: boolean) => {
    if (!when) return;
    score += points;
    if (points > 0) fired.push(key);
  };

  add(3, "moneyRequest", s.moneyRequest === "yes");
  add(3, "secrecyDemand", s.secrecyDemand === "yes");
  add(3, "stayOnCallDemand", s.stayOnCallDemand === "yes");
  add(2, "threat", !["none", "unknown"].includes(s.threat));
  add(2, "fakeDocuments", s.fakeDocuments === "yes");
  add(2, "international", ctx.international === true);
  add(1, "urgency", s.urgency === "yes");
  add(1, "authority", !NEUTRAL_AUTHORITIES.has(s.authority));
  add(1, "videoCall", s.channel === "video_call" || ctx.videoCall);
  add(1, "notInContacts", ctx.inContacts === false);
  add(-1, "inContacts", ctx.inContacts === true);

  const source = effectiveNumberSource(s, ctx);
  add(2, "riskyNumberSource", source === "web_search" || source === "sms_link");
  add(-2, "trustedNumberSource", source === "contacts" || source === "bill");

  return { score, fired };
}

export function bandFor(score: number) {
  if (score >= SCORE_HIGH) return "HIGH" as const;
  if (score >= SCORE_MEDIUM) return "MEDIUM" as const;
  return "LOW" as const;
}

export function evaluate(s: Signals, ctx: CallContext): RiskResult {
  const { score, fired } = scoreSignals(s, ctx);

  for (const rule of HARD_RULES) {
    if (rule.test(s)) {
      const firedSignals = [...fired];
      if (s.credentialRequest === "yes") firedSignals.push("credentialRequest");
      if (s.remoteAppRequest === "yes") firedSignals.push("remoteAppRequest");
      if (s.payMethod === "gift_card" || s.payMethod === "crypto") firedSignals.push("payMethod");
      return {
        risk: "HIGH",
        score,
        hardRule: rule.id,
        playbook: rule.playbook(s),
        firedSignals: unique(firedSignals),
      };
    }
  }

  if (isPlainDeliveryOtp(s)) {
    // Never HIGH, never lower than MEDIUM: the elder still needs the "bank OTP" warning.
    return { risk: "MEDIUM", score, hardRule: "D1", playbook: "delivery_otp", firedSignals: ["credentialRequest", ...fired] };
  }

  const risk = bandFor(score);
  return { risk, score, hardRule: null, playbook: risk === "LOW" ? "generic" : pickPlaybook(s), firedSignals: fired };
}

function unique<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}
