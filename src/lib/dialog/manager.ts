// Dialogue manager: a small state machine (Plan.MD 8.13). Pure and synchronous, so the
// browser can run the same code when the server is not reachable.

import { defaultCallContext, emptySignals, evaluate } from "../risk/engine";
import { PLAYBOOKS } from "../risk/playbooks";
import { QUESTION_FIELDS, answerKind, type Extraction } from "../extract/keywords";
import type {
  CallContext, Lang, QuestionId, RukoEvent, SessionMode, SessionState, Signals, TurnOutput,
} from "../types";
import { baseLang, t } from "./templates";

export const MAX_QUESTIONS = 3;
export const MAX_TURNS = 8;
export const PACE_NORMAL = 0.85;
export const PACE_SLOW = 0.7;

export interface NewSessionInput {
  mode?: SessionMode;
  lang?: Lang;
  callContext?: Partial<CallContext>;
  elderName?: string;
  familyName?: string | null;
  hasFamily?: boolean;
  autoAlert?: boolean;
}

export function newSession(input: NewSessionInput = {}): SessionState {
  return {
    mode: input.mode ?? "in_call_hold",
    lang: input.lang ?? "hi-IN",
    callContext: { ...defaultCallContext(), ...input.callContext },
    elderName: input.elderName ?? "",
    familyName: input.familyName ?? null,
    hasFamily: input.hasFamily ?? Boolean(input.familyName),
    autoAlert: input.autoAlert ?? true,
    signals: emptySignals(),
    state: "LISTEN",
    asked: [],
    lastQuestion: null,
    turns: 0,
    emptyTurns: 0,
    lastReply: "",
    pace: PACE_NORMAL,
    result: null,
    alertSent: false,
  };
}

/**
 * Merge new facts into the session. A new value replaces an old one only if the old one is
 * unknown. Exception: a yes/no answer to Ruko's last question always sets that question's fields.
 */
export function mergeSignals(old: Signals, add: Partial<Signals>, lastQuestion: QuestionId | null): Signals {
  const merged: Signals = { ...old };
  const answerFields = new Set<keyof Signals>(lastQuestion ? QUESTION_FIELDS[lastQuestion] : []);
  for (const [k, v] of Object.entries(add) as [keyof Signals, Signals[keyof Signals]][]) {
    if (v === undefined || v === null || v === "unknown") continue;
    const current = merged[k];
    const isAnswer = answerFields.has(k) && (v === "yes" || v === "no");
    if (current === "unknown" || current === null || isAnswer) {
      (merged as unknown as Record<string, unknown>)[k] = v;
    }
  }
  // A yes always wins over an earlier "no" for a caller demand: the elder remembered more.
  for (const [k, v] of Object.entries(add)) {
    if (v === "yes" && (merged as unknown as Record<string, unknown>)[k] === "no" && !answerFields.has(k as keyof Signals)) {
      (merged as unknown as Record<string, unknown>)[k] = "yes";
    }
  }
  return merged;
}

/** Question order: money, then secrecy/stay-on-call, then credential/app. Never twice. */
export function nextQuestion(s: Signals, asked: QuestionId[]): QuestionId | null {
  const candidates: [QuestionId, boolean][] = [
    ["Q_MONEY", s.moneyRequest === "unknown"],
    ["Q_SECRECY", s.secrecyDemand === "unknown" && s.stayOnCallDemand === "unknown"],
    ["Q_CREDENTIAL_APP", s.credentialRequest === "unknown" && s.remoteAppRequest === "unknown"],
  ];
  for (const [id, needed] of candidates) if (needed && !asked.includes(id)) return id;
  return null;
}

function familyLabel(s: SessionState): string {
  if (s.familyName) return s.familyName;
  return baseLang(s.lang) === "hi" ? "परिवार" : "your family";
}

function out(state: SessionState, reply: string, events: RukoEvent[] = [], extra: Partial<TurnOutput> = {}): TurnOutput {
  return { state: { ...state, lastReply: reply || state.lastReply }, reply, events, question: null, extractor: "none", ...extra };
}

/** Speak the verdict, choose the alert path, and close. */
export function verdict(s0: SessionState): TurnOutput {
  const result = evaluate(s0.signals, s0.callContext);
  const s: SessionState = { ...s0, result, lastQuestion: null };
  const lang = baseLang(s.lang);
  const fact = PLAYBOOKS[result.playbook].fact[lang];
  const family = familyLabel(s);
  const events: RukoEvent[] = [
    { type: "verdict", risk: result.risk, playbook: result.playbook, firedSignals: result.firedSignals, factText: fact },
  ];
  const parts: string[] = [];

  if (result.risk === "HIGH") {
    parts.push(t(s.mode === "after_call" ? "VERDICT_HIGH_AFTER" : "VERDICT_HIGH", s.lang, { fact }));
    if (s.hasFamily && s.autoAlert && !s.alertSent) {
      parts.push(t("ALERT_SENDING", s.lang, { family }));
      events.push({ type: "send_alert", moneySent: s.signals.moneyAlreadySent === "yes" });
      s.alertSent = true;
    }
    s.state = "CLOSE";
  } else if (result.risk === "MEDIUM") {
    parts.push(
      result.playbook === "delivery_otp"
        ? t("VERDICT_DELIVERY_OTP", s.lang)
        : t("VERDICT_MEDIUM", s.lang, { fact }),
    );
    if (s.hasFamily && !s.alertSent) {
      parts.push(t("ALERT_OFFER", s.lang, { family }));
      s.state = "ALERT_OFFER";
    } else {
      s.state = "CLOSE";
    }
  } else {
    parts.push(t("VERDICT_LOW", s.lang));
    s.state = "CLOSE";
  }
  return out(s, parts.join(" "), events);
}

function goldenHour(s0: SessionState): TurnOutput {
  const result = evaluate(s0.signals, s0.callContext);
  const s: SessionState = { ...s0, result, state: "GOLDEN_HOUR", lastQuestion: null };
  const events: RukoEvent[] = [{ type: "golden_hour" }];
  if (s.hasFamily && s.autoAlert) {
    // A money-sent alert goes even if an earlier alert went: it is new, urgent news.
    events.push({ type: "send_alert", moneySent: true });
    s.alertSent = true;
  }
  return out(s, t("GOLDEN_HOUR", s.lang), events);
}

function ask(s0: SessionState, q: QuestionId): TurnOutput {
  const s: SessionState = { ...s0, state: "ASK", asked: [...s0.asked, q], lastQuestion: q };
  return out(s, t(q, s.lang), [], { question: q });
}

/** Decide what happens after the facts are merged. */
function decide(s: SessionState): TurnOutput {
  if (s.signals.moneyAlreadySent === "yes") return goldenHour(s);
  const result = evaluate(s.signals, s.callContext);
  // A hard rule, or a score that is already HIGH: more questions cannot lower it.
  if ((result.hardRule && result.hardRule !== "D1") || result.risk === "HIGH") return verdict(s);
  const q = nextQuestion(s.signals, s.asked);
  if (q && s.asked.length < MAX_QUESTIONS && s.turns < MAX_TURNS) return ask(s, q);
  return verdict(s);
}

/**
 * One elder turn. `extraction` comes from the LLM or the keyword extractor, made with
 * the session's lastQuestion so that yes/no answers map to the right fields.
 */
export function handleTurn(
  s0: SessionState,
  transcript: string,
  extraction: Extraction,
  extractor: TurnOutput["extractor"] = "keywords",
): TurnOutput {
  let s: SessionState = { ...s0, turns: s0.turns + 1 };
  const family = familyLabel(s);

  if (!transcript.trim()) {
    s.emptyTurns += 1;
    const events: RukoEvent[] = [];
    if (s.emptyTurns === 2) events.push({ type: "show_language" });
    if (s.emptyTurns >= 3) events.push({ type: "show_touch_mode" });
    return out(s, t("NOT_HEARD", s.lang), events);
  }
  s.emptyTurns = 0;

  // Commands answer at once, in every state.
  switch (extraction.command) {
    case "repeat":
      return out(s, s.lastReply || t("GREET_HOLD", s.lang), [], { extractor });
    case "slower":
      s = { ...s, pace: PACE_SLOW };
      return out(s, s.lastReply || t("GREET_HOLD", s.lang), [{ type: "pace", pace: PACE_SLOW }], { extractor });
    case "disconnect":
      return out(s, t("DISCONNECTING", s.lang), [{ type: "command", command: "disconnect" }], { extractor });
    case "return_to_call":
      // After HIGH, a voice command can never return the elder to the scam call.
      if (s.result?.risk === "HIGH") return out(s, t("RETURN_BLOCKED", s.lang), [], { extractor });
      return out(s, t("RETURNING", s.lang), [{ type: "command", command: "return_to_call" }], { extractor });
    case "call_family":
      return out(s, t("CALL_FAMILY", s.lang, { family }), [{ type: "command", command: "call_family" }], { extractor });
    case "call_1930":
      return out(s, t("CALL_1930", s.lang), [{ type: "command", command: "call_1930" }], { extractor });
    case "stop":
      return out({ ...s, state: "CLOSE" }, t("STOPPED", s.lang), [], { extractor });
    default:
      break;
  }

  // Alert offer after a MEDIUM verdict: yes sends, no closes.
  if (s.state === "ALERT_OFFER") {
    const answer = extraction.command === "yes" || extraction.command === "no" ? extraction.command : answerKind(transcript);
    if (answer === "yes") {
      return out(
        { ...s, state: "CLOSE", alertSent: true },
        t("ALERT_SENDING", s.lang, { family }),
        [{ type: "send_alert", moneySent: s.signals.moneyAlreadySent === "yes" }],
        { extractor },
      );
    }
    if (answer === "no") return out({ ...s, state: "CLOSE" }, t("ALERT_DECLINED", s.lang), [], { extractor });
  }

  const before = s.result;
  const answerFor = s.state === "ASK" ? s.lastQuestion : null;
  s = { ...s, signals: mergeSignals(s.signals, extraction.signals, answerFor) };
  if (extraction.command === "paid") s.signals = { ...s.signals, moneyAlreadySent: "yes" };

  if (s.state === "GOLDEN_HOUR") return out(s, t("GOLDEN_HOUR", s.lang), [], { extractor });

  // After a verdict, new facts can raise the verdict. Otherwise repeat it.
  if (s.state === "CLOSE" || s.state === "ALERT_OFFER") {
    if (s.signals.moneyAlreadySent === "yes") return { ...goldenHour(s), extractor };
    const now = evaluate(s.signals, s.callContext);
    if (!before || rank(now.risk) > rank(before.risk)) return { ...verdict(s), extractor };
    return out(s, s.lastReply, [], { extractor });
  }

  return { ...decide(s), extractor };
}

/** Touch mode (Flow E): answers have full confidence and overwrite earlier values. */
export function handleAnswers(s0: SessionState, answers: Partial<Signals>): TurnOutput {
  const s: SessionState = { ...s0, turns: s0.turns + 1, signals: { ...s0.signals } };
  for (const [k, v] of Object.entries(answers)) {
    if (v !== undefined) (s.signals as unknown as Record<string, unknown>)[k] = v;
  }
  if (s.signals.moneyAlreadySent === "yes") return { ...goldenHour(s), extractor: "answers" };
  return { ...verdict(s), extractor: "answers" };
}

/** Silence for 10 s: ask one yes/no question (or give a calm hint). */
export function handleSilence(s0: SessionState): TurnOutput {
  if (s0.state === "LISTEN" || s0.state === "ASK") {
    const q = nextQuestion(s0.signals, s0.asked);
    if (q && s0.asked.length < MAX_QUESTIONS) return ask(s0, q);
  }
  return out(s0, t("SILENCE_HELP", s0.lang));
}

export function handleCallEvent(
  s0: SessionState,
  event: "caller_disconnected" | "returned_to_call" | "elder_disconnected",
): TurnOutput {
  if (event === "caller_disconnected") {
    return out({ ...s0, mode: "after_call" }, t("DISCONNECTED_BY_CALLER", s0.lang));
  }
  return out({ ...s0, state: "CLOSE" }, "");
}

const rank = (r: string) => (r === "HIGH" ? 2 : r === "MEDIUM" ? 1 : 0);

/** Touch-mode question list with the signals each answer sets. */
export const TOUCH_QUESTIONS = [
  { id: "T_AUTHORITY", yes: { authority: "other" }, no: {} },
  { id: "T_MONEY", yes: { moneyRequest: "yes" }, no: { moneyRequest: "no" } },
  { id: "T_SECRECY", yes: { secrecyDemand: "yes" }, no: { secrecyDemand: "no", stayOnCallDemand: "no" } },
  { id: "T_CREDENTIAL", yes: { credentialRequest: "yes", credentialKind: "unknown" }, no: { credentialRequest: "no", remoteAppRequest: "no" } },
  { id: "T_PAID", yes: { moneyAlreadySent: "yes" }, no: { moneyAlreadySent: "no" } },
] as const satisfies readonly { id: string; yes: Partial<Signals>; no: Partial<Signals> }[];
