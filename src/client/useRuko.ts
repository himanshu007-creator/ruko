"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { buildAlertText, buildChoiceUpdate, type ElderChoice } from "@/lib/alert";
import { handleAnswers, handleCallEvent, handleSilence, handleTurn, newSession } from "@/lib/dialog/manager";
import { t } from "@/lib/dialog/templates";
import { extractKeywords } from "@/lib/extract/keywords";
import { browserLang } from "@/lib/i18n";
import { PLAYBOOKS } from "@/lib/risk/playbooks";
import type { Lang, PlaybookId, QuestionId, Risk, RukoEvent, SessionState, Signals, TurnOutput } from "@/lib/types";
import { browserSpeak, stopBrowserSpeech } from "./browserSpeech";
import { startListener, type Listener, type ListenerKind } from "./listener";
import { DEFAULT_CALL, type CallerLine, type CallSetup } from "./scenarios";
import type { ListenState, TurnPayload } from "./turnAssembler";
import { encodeWav } from "./vad";

export type Phase = "home" | "incoming" | "in_call" | "hold_message" | "ruko" | "golden" | "ended" | "dialing";
export type Activity = "idle" | "speaking" | "listening" | "thinking";
export type CallerHears = "elder" | "hold_message" | "hold_silence" | "nothing";

export interface Caption {
  id: number;
  who: "ruko" | "elder" | "caller" | "system";
  text: string;
}

export interface Profile {
  elderName: string;
  familyName: string;
  familyPhone: string;
  bankPhone: string;
  lang: Lang;
  autoAlert: boolean;
}

export const DEFAULT_PROFILE: Profile = {
  elderName: "Kamla Devi",
  familyName: "Rahul",
  familyPhone: "+91 90XXX XXX45",
  bankPhone: "",
  lang: "hi-IN",
  autoAlert: true,
};

export interface Capabilities {
  stt: "sarvam" | "groq" | "browser";
  tts: "sarvam" | "browser";
  llm: "openai-compatible" | "groq" | "keywords";
  telegram: boolean;
  llmModel: string | null;
}

export interface Verdict {
  risk: Risk;
  playbook: PlaybookId;
  fact: string;
  firedSignals: string[];
}

export interface AlertMessage {
  id: number;
  text: string;
  at: string;
  status: "sending" | "sent" | "key_not_set" | "failed" | "queued" | "limit";
}

interface ApiResult {
  reply: string;
  events: RukoEvent[];
  question: QuestionId | null;
  session: SessionState;
  transcript: string | null;
  sessionToken?: string;
}

const QUEUE_KEY = "ruko.alertQueue";

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
}

export function useRuko(profile: Profile) {
  const [caps, setCaps] = useState<Capabilities | null>(null);
  const [phase, setPhase] = useState<Phase>("home");
  const [call, setCall] = useState<CallSetup>(DEFAULT_CALL);
  const [callStartedAt, setCallStartedAt] = useState<number | null>(null);
  const [activity, setActivity] = useState<Activity>("idle");
  const [callerHears, setCallerHears] = useState<CallerHears>("nothing");
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [interim, setInterim] = useState("");
  const [question, setQuestion] = useState<QuestionId | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [confirmReturn, setConfirmReturn] = useState(false);
  const [returnedAfterVerdict, setReturnedAfterVerdict] = useState(false);
  const [touchMode, setTouchMode] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);
  const [nudgeButtons, setNudgeButtons] = useState(false);
  const [micState, setMicState] = useState<"off" | "on" | "unavailable">("off");
  const [level, setLevel] = useState(0);
  const [offline, setOffline] = useState(false);
  const [alerts, setAlerts] = useState<AlertMessage[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [dialTarget, setDialTarget] = useState<{ label: string; number: string } | null>(null);
  const [endChoice, setEndChoice] = useState<ElderChoice | null>(null);
  const [pulse90, setPulse90] = useState(false);
  const [dialogState, setDialogState] = useState<SessionState["state"]>("LISTEN");
  // The language the elder is actually speaking. A ref alone would not re-render the screen.
  const [spokenLang, setSpokenLang] = useState<Lang>(profile.lang);
  const [listenState, setListenState] = useState<{ state: ListenState; waitMs: number; at: number }>({ state: "idle", waitMs: 0, at: 0 });
  const [listenerKind, setListenerKind] = useState<ListenerKind | null>(null);
  const [callerLine, setCallerLine] = useState<CallerLine | null>(null);
  const [scriptDone, setScriptDone] = useState(false);

  // Mutable refs: async flows must read the latest values, not stale closures.
  const sessionRef = useRef<SessionState | null>(null);
  const idRef = useRef<{ id: string; token: string } | null>(null);
  const listenerRef = useRef<Listener | null>(null);
  const listenStartRef = useRef<Promise<void> | null>(null);
  const scriptRef = useRef<CallerLine[]>([]);
  const scriptRunRef = useRef(0);
  const speakDoneRef = useRef<(() => void) | null>(null);
  const wakeLockRef = useRef<{ release(): Promise<void> } | null>(null);
  const capsRef = useRef<Capabilities | null>(null);
  const profileRef = useRef(profile);
  const callRef = useRef(call);
  const phaseRef = useRef(phase);
  const busyRef = useRef(false);
  const alertSentRef = useRef(false);
  const autoDetectRef = useRef(false);
  const silenceTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const captionId = useRef(0);
  const verdictRef = useRef<Verdict | null>(null);
  const callStartedRef = useRef<number | null>(null);
  const sessionCallRef = useRef<number | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    callRef.current = call;
  }, [call]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Which features have keys? Without the server we stay fully in the browser.
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((c: Capabilities) => {
        capsRef.current = c;
        setCaps(c);
      })
      .catch(() => {
        const c: Capabilities = { stt: "browser", tts: "browser", llm: "keywords", telegram: false, llmModel: null };
        capsRef.current = c;
        setCaps(c);
        setOffline(true);
      });
  }, []);

  const addCaption = useCallback((who: Caption["who"], text: string) => {
    if (!text) return;
    captionId.current += 1;
    const id = captionId.current;
    setCaptions((c) => [...c.slice(-30), { id, who, text }]);
  }, []);

  // ---------------- speech out ----------------

  const stopSpeaking = useCallback(() => {
    stopBrowserSpeech();
    audioRef.current?.pause();
    audioRef.current = null;
    speakDoneRef.current?.();
    speakDoneRef.current = null;
  }, []);

  /**
   * Play one line through Sarvam Bulbul. Returns false when Sarvam is not available, so every
   * caller can fall back to the browser voice. `voice` is a role, not a speaker id: the server
   * maps "caller" to its own deep voice for the demo's fake officer.
   */
  const playTts = useCallback(
    async (text: string, lang: string, pace: number, voice: "ruko" | "caller") => {
      if (capsRef.current?.tts !== "sarvam") return false;
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, lang, pace, voice }),
      }).catch(() => null);
      if (!res?.ok) return false;
      const url = URL.createObjectURL(await res.blob());
      const audio = new Audio(url);
      audioRef.current = audio;
      await new Promise<void>((resolve) => {
        speakDoneRef.current = resolve;
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        audio.play().catch(() => resolve());
      });
      URL.revokeObjectURL(url);
      return true;
    },
    [],
  );

  const speak = useCallback(async (text: string, lang?: Lang) => {
    if (!text) return;
    const l = lang ?? sessionRef.current?.lang ?? profileRef.current.lang;
    const pace = sessionRef.current?.pace ?? 0.85;
    // Video call: the caller watches the elder. Ruko does not speak: captions and vibration only.
    if (callRef.current.videoCall && phaseRef.current !== "home") {
      vibrate(150);
      await new Promise((r) => setTimeout(r, Math.min(4000, 800 + text.length * 30)));
      return;
    }
    listenerRef.current?.setPaused(true);
    setActivity("speaking");
    try {
      if (await playTts(text, l, pace, "ruko")) return;
      await browserSpeak(text, browserLang(l), { rate: pace + 0.1, prefer: "female" });
    } catch {
      /* TTS fails: the caption is already on screen */
    } finally {
      speakDoneRef.current = null;
      listenerRef.current?.setPaused(false);
    }
  }, [playTts]);

  // ---------------- listening ----------------

  const clearSilence = useCallback(() => {
    silenceTimers.current.forEach(clearTimeout);
    silenceTimers.current = [];
  }, []);

  const stopListening = useCallback(() => {
    clearSilence();
    listenerRef.current?.stop();
    listenerRef.current = null;
    listenStartRef.current = null;
    setListenerKind(null);
    setMicState((m) => (m === "unavailable" ? m : "off"));
    setLevel(0);
    setInterim("");
    setListenState({ state: "idle", waitMs: 0, at: Date.now() });
  }, [clearSilence]);

  // Forward declaration through a ref, because turns and listening call each other.
  const turnRef = useRef<(text: string) => Promise<void>>(async () => {});
  const audioTurnRef = useRef<(wav: Blob) => Promise<void>>(async () => {});
  const silenceRef = useRef<() => Promise<void>>(async () => {});

  const armSilence = useCallback(() => {
    clearSilence();
    // 10 s of silence: one yes/no question. 20 s: show the buttons. Never a time limit.
    silenceTimers.current.push(setTimeout(() => void silenceRef.current(), 10_000));
    silenceTimers.current.push(setTimeout(() => setNudgeButtons(true), 20_000));
  }, [clearSilence]);

  const onTurn = useCallback((turn: TurnPayload) => {
    if (turn.audio) void audioTurnRef.current(encodeWav(turn.audio));
    else if (turn.text) void turnRef.current(turn.text);
  }, []);

  const startListening = useCallback(async () => {
    if (listenerRef.current) return;
    if (listenStartRef.current) return listenStartRef.current;
    const lang = sessionRef.current?.lang ?? profileRef.current.lang;
    const audio = capsRef.current?.stt === "sarvam" || capsRef.current?.stt === "groq";
    const run = (async () => {
      const l = await startListener(audio, browserLang(lang), {
        onTurn,
        onState: (state, waitMs) => {
          setListenState({ state, waitMs, at: Date.now() });
          if (state !== "idle") clearSilence();
        },
        onLevel: (v) => setLevel(v),
        onInterim: (text) => setInterim(text),
        onNoise: () => addCaption("ruko", t("NOISE", lang)),
        onError: (kind) => {
          if (kind === "denied" || kind === "unavailable") setMicState("unavailable");
        },
      }).catch(() => null);
      listenerRef.current = l;
      setListenerKind(l?.kind ?? null);
      setMicState(l ? "on" : "unavailable");
      armSilence();
    })();
    listenStartRef.current = run;
    await run;
    listenStartRef.current = null;
  }, [addCaption, armSilence, clearSilence, onTurn]);

  /** "Done / बस": the elder has finished; answer now instead of waiting. */
  const finishTurn = useCallback(() => listenerRef.current?.finishNow(), []);

  // ---------------- server calls with offline fallback ----------------

  const local = useCallback((out: TurnOutput, transcript: string | null = null): ApiResult => {
    return { reply: out.reply, events: out.events, question: out.question, session: out.state, transcript };
  }, []);

  const api = useCallback(
    async (path: string, body: BodyInit | object, fallback: () => ApiResult): Promise<ApiResult> => {
      const ids = idRef.current;
      if (!ids) return fallback();
      try {
        const isForm = body instanceof FormData;
        const res = await fetch(`/api/session/${ids.id}/${path}`, {
          method: "POST",
          headers: { authorization: `Bearer ${ids.token}`, ...(isForm ? {} : { "content-type": "application/json" }) },
          body: isForm ? body : JSON.stringify(body),
          signal: AbortSignal.timeout(15_000),
        });
        if (!res.ok) throw new Error(String(res.status));
        setOffline(false);
        const data = (await res.json()) as ApiResult;
        // Sessions are sealed into the token: keep the newest one.
        if (data.sessionToken && idRef.current?.id === ids.id) idRef.current = { id: ids.id, token: data.sessionToken };
        return data;
      } catch {
        // No internet or server error: run the same rules in the browser.
        setOffline(true);
        return fallback();
      }
    },
    [],
  );

  // ---------------- alerts ----------------

  const postAlert = useCallback(
    async (kind: "alert" | "choice_update", moneySent: boolean, choice: ElderChoice) => {
      const s = sessionRef.current;
      const v = verdictRef.current;
      const p = profileRef.current;
      const c = callRef.current;
      const result = s?.result;
      const risk: Risk = result?.risk ?? v?.risk ?? "HIGH";
      const payload = {
        sessionId: idRef.current?.id ?? "00000000-0000-4000-8000-000000000000",
        kind,
        risk,
        elderName: p.elderName || "Your parent",
        callerNumber: s?.mode === "after_call" && !callStartedAt ? "Unknown (checked after the call)" : c.callerNumber,
        inContacts: c.inContacts,
        playbook: result?.playbook ?? v?.playbook ?? "generic",
        firedSignals: [...(result?.firedSignals ?? []), ...(moneySent ? ["moneyAlreadySent"] : [])],
        moneySent,
        elderChoice: choice,
        at: new Date().toISOString(),
      };
      const preview =
        kind === "alert" ? buildAlertText({ ...payload, at: new Date(payload.at) }) : buildChoiceUpdate(payload.elderName, choice);
      const id = Date.now() + Math.random();
      setAlerts((a) => [...a, { id, text: preview, at: payload.at, status: "sending" }]);
      const setStatus = (status: AlertMessage["status"]) =>
        setAlerts((a) => a.map((m) => (m.id === id ? { ...m, status } : m)));

      if (!idRef.current || (typeof navigator !== "undefined" && !navigator.onLine)) {
        // Offline: keep the alert and send it when the internet returns.
        const q = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "[]") as unknown[];
        localStorage.setItem(QUEUE_KEY, JSON.stringify([...q, { payload, token: idRef.current?.token }]));
        setStatus("queued");
        return "queued" as const;
      }
      try {
        const res = await fetch("/api/alert", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${idRef.current.token}` },
          body: JSON.stringify(payload),
        });
        const body = (await res.json()) as { sent: boolean; reason?: string; sessionToken?: string };
        if (body.sessionToken && idRef.current) idRef.current = { ...idRef.current, token: body.sessionToken };
        const status: AlertMessage["status"] = body.sent ? "sent" : body.reason === "key_not_set" ? "key_not_set" : body.reason === "limit" ? "limit" : "failed";
        setStatus(status);
        return status;
      } catch {
        setStatus("failed");
        return "failed" as const;
      }
    },
    [callStartedAt],
  );

  // Send queued alerts when the browser is back online.
  useEffect(() => {
    const flush = async () => {
      const q = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "[]") as { payload: { sessionId: string }; token?: string }[];
      if (!q.length) return;
      localStorage.removeItem(QUEUE_KEY);
      for (const item of q) {
        if (!item.token) continue;
        await fetch("/api/alert", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${item.token}` },
          body: JSON.stringify(item.payload),
        }).catch(() => undefined);
      }
      setAlerts((a) => a.map((m) => (m.status === "queued" ? { ...m, status: "sent" } : m)));
    };
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, []);

  const sendAlert = useCallback(
    async (moneySent: boolean) => {
      alertSentRef.current = true;
      const lang = sessionRef.current?.lang ?? profileRef.current.lang;
      const family = profileRef.current.familyName || "family";
      const status = await postAlert("alert", moneySent, "on_hold");
      if (status === "sent") addCaption("ruko", t("ALERT_SENT", lang, { family }));
      else if (status === "key_not_set") addCaption("system", `Telegram key not set: the alert to ${family} is shown as a preview.`);
      else if (status === "queued") addCaption("system", "No internet: the alert will be sent when the internet returns.");
      else if (status === "failed") {
        addCaption("ruko", t("ALERT_FAILED", lang, { family }));
        vibrate([300, 100, 300]);
      }
    },
    [addCaption, postAlert],
  );

  const reportChoice = useCallback(
    (choice: ElderChoice) => {
      setEndChoice(choice);
      if (alertSentRef.current) void postAlert("choice_update", false, choice);
    },
    [postAlert],
  );

  // ---------------- call actions ----------------

  const teardown = useCallback(() => {
    scriptRunRef.current += 1;
    setCallerLine(null);
    stopListening();
    stopSpeaking();
    setActivity("idle");
    setQuestion(null);
    setConfirmReturn(false);
    setTouchMode(false);
    setNudgeButtons(false);
    setShowLanguage(false);
  }, [stopListening, stopSpeaking]);

  const disconnect = useCallback(() => {
    teardown();
    setCallerHears("nothing");
    reportChoice("disconnected");
    setPhase("ended");
  }, [reportChoice, teardown]);

  const dial = useCallback(
    (target: "family" | "1930" | "bank") => {
      teardown();
      setCallerHears("nothing");
      const p = profileRef.current;
      if (target === "family") {
        reportChoice("called_family");
        setDialTarget({ label: p.familyName || "Family", number: p.familyPhone });
      } else if (target === "1930") {
        reportChoice("called_1930");
        setDialTarget({ label: "1930 Cyber Crime Helpline", number: "1930" });
      } else {
        setDialTarget({ label: "My bank", number: p.bankPhone });
      }
      setPhase("dialing");
    },
    [reportChoice, teardown],
  );

  const returnToCall = useCallback(
    (confirmed = false) => {
      // After a HIGH verdict, returning needs a second touch. Voice can never do it.
      if (verdictRef.current?.risk === "HIGH" && !confirmed) {
        setConfirmReturn(true);
        return;
      }
      teardown();
      const ids = idRef.current;
      if (ids) {
        void fetch(`/api/session/${ids.id}/event`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${ids.token}` },
          body: JSON.stringify({ event: "returned_to_call" }),
        }).catch(() => undefined);
      }
      setReturnedAfterVerdict(Boolean(verdictRef.current && verdictRef.current.risk !== "LOW"));
      reportChoice("returned");
      setCallerHears("elder");
      setPhase("in_call");
    },
    [reportChoice, teardown],
  );

  // ---------------- turn handling ----------------

  const applyResult = useCallback(
    async (r: ApiResult) => {
      sessionRef.current = r.session;
      setDialogState(r.session.state);
      setSpokenLang(r.session.lang);
      setQuestion(r.question);
      let command: Extract<RukoEvent, { type: "command" }>["command"] | null = null;
      let alertMoney: boolean | null = null;
      for (const e of r.events) {
        if (e.type === "verdict") {
          const v = { risk: e.risk, playbook: e.playbook, fact: e.factText, firedSignals: e.firedSignals };
          verdictRef.current = v;
          setVerdict(v);
          setTouchMode(false);
          if (e.risk === "HIGH") vibrate([400, 200, 400]);
        } else if (e.type === "golden_hour") {
          setPhase("golden");
        } else if (e.type === "show_language") {
          setShowLanguage(true);
          autoDetectRef.current = true;
        } else if (e.type === "lang") {
          // The next startListening() reads the new language from the session, so
          // recognition, replies, voice and screen all move together.
          setSpokenLang(e.lang);
        } else if (e.type === "show_touch_mode") {
          setTouchMode(true);
        } else if (e.type === "send_alert") {
          alertMoney = e.moneySent;
        } else if (e.type === "command") {
          command = e.command;
        }
      }
      addCaption("ruko", r.reply);
      const speaking = speak(r.reply);
      if (alertMoney !== null) void sendAlert(alertMoney);
      await speaking;
      if (command === "disconnect") return disconnect();
      if (command === "return_to_call") return returnToCall(true);
      if (command === "call_family") return dial("family");
      if (command === "call_1930") return dial("1930");
      if (phaseRef.current === "ruko" || phaseRef.current === "golden") {
        setActivity("listening");
        await startListening();
        armSilence();
      }
    },
    [addCaption, armSilence, dial, disconnect, returnToCall, sendAlert, speak, startListening],
  );

  const runTurn = useCallback(
    async (text: string) => {
      const s = sessionRef.current;
      if (!s || busyRef.current) return;
      busyRef.current = true;
      clearSilence();
      setNudgeButtons(false);
      if (text.trim()) addCaption("elder", text.trim());
      setActivity("thinking");
      try {
        const r = await api("turn", { transcript: text }, () => {
          const lastQ = s.state === "ASK" ? s.lastQuestion : null;
          return local(handleTurn(s, text, extractKeywords(text, lastQ)), text);
        });
        await applyResult(r);
      } finally {
        busyRef.current = false;
      }
    },
    [addCaption, api, applyResult, clearSilence, local],
  );

  const runAudioTurn = useCallback(
    async (wav: Blob) => {
      const s = sessionRef.current;
      if (!s || busyRef.current) return;
      busyRef.current = true;
      clearSilence();
      setActivity("thinking");
      try {
        const form = new FormData();
        form.append("file", wav, "turn.wav");
        form.append("autoDetect", String(autoDetectRef.current));
        // Offline we cannot transcribe: treat it as "not heard" and offer typing/buttons.
        const r = await api("turn", form, () => local(handleTurn(s, "", extractKeywords("")), ""));
        if (r.transcript) addCaption("elder", r.transcript);
        await applyResult(r);
      } finally {
        busyRef.current = false;
      }
    },
    [addCaption, api, applyResult, clearSilence, local],
  );

  const runSilence = useCallback(async () => {
    const s = sessionRef.current;
    if (!s || busyRef.current || phaseRef.current !== "ruko") return;
    busyRef.current = true;
    try {
      const r = await api("event", { event: "silence" }, () => local(handleSilence(s)));
      await applyResult(r);
    } finally {
      busyRef.current = false;
    }
  }, [api, applyResult, local]);

  useEffect(() => {
    turnRef.current = runTurn;
    audioTurnRef.current = runAudioTurn;
    silenceRef.current = runSilence;
  }, [runTurn, runAudioTurn, runSilence]);

  const submitAnswers = useCallback(
    async (answers: Partial<Signals>) => {
      const s = sessionRef.current;
      if (!s) return;
      setActivity("thinking");
      const r = await api("answers", { answers }, () => local(handleAnswers(s, answers)));
      await applyResult(r);
    },
    [api, applyResult, local],
  );

  // ---------------- session start ----------------

  const openSession = useCallback(async (mode: SessionState["mode"]) => {
    const p = profileRef.current;
    const c = callRef.current;
    const init = {
      mode,
      lang: p.lang,
      callContext: {
        inContacts: mode === "after_call" ? null : c.inContacts,
        international: mode === "after_call" ? null : c.international,
        videoCall: mode === "after_call" ? false : c.videoCall,
        numberSource: mode === "after_call" ? ("unknown" as const) : c.numberSource,
      },
      elderName: p.elderName,
      familyName: p.familyName || null,
      autoAlert: p.autoAlert,
    };
    sessionRef.current = newSession({ ...init, hasFamily: Boolean(p.familyName) });
    setSpokenLang(p.lang);
    idRef.current = null;
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(init),
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { sessionId: string; sessionToken: string; session: SessionState };
      idRef.current = { id: body.sessionId, token: body.sessionToken };
      sessionRef.current = body.session;
      setSpokenLang(body.session.lang);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);

  const resetRuko = useCallback(() => {
    setCaptions([]);
    setVerdict(null);
    verdictRef.current = null;
    setQuestion(null);
    setConfirmReturn(false);
    setReturnedAfterVerdict(false);
    setTouchMode(false);
    setShowLanguage(false);
    setNudgeButtons(false);
    setEndChoice(null);
    alertSentRef.current = false;
    autoDetectRef.current = false;
  }, []);

  /** The elder touches RUKO: hold message to the caller, hold, greeting, listen. */
  const touchRuko = useCallback(async () => {
    scriptRunRef.current += 1;
    setCallerLine(null);
    stopBrowserSpeech();
    // A second touch in the same call continues the same session: Ruko keeps what it learned.
    const resume = sessionRef.current !== null && sessionCallRef.current !== null && sessionCallRef.current === callStartedRef.current;
    if (resume) {
      setConfirmReturn(false);
      setReturnedAfterVerdict(false);
    } else {
      resetRuko();
    }
    setPhase("hold_message");
    const sessionReady = resume
      ? Promise.resolve()
      : openSession("in_call_hold").then(() => {
          sessionCallRef.current = callStartedRef.current;
        });
    const video = callRef.current.videoCall;
    if (!video) {
      setCallerHears("hold_message");
      // Hindi, a short pause, then English. Never says "fraud".
      await browserOrServerSpeakHold(speak);
    }
    setCallerHears("hold_silence");
    await sessionReady;
    setPhase("ruko");
    const lang = profileRef.current.lang;
    const greet = video ? t("GREET_VIDEO", lang) : t("GREET_HOLD", lang);
    addCaption("ruko", greet);
    if (sessionRef.current) sessionRef.current = { ...sessionRef.current, lastReply: greet };
    await speak(greet);
    setActivity("listening");
    await startListening();
  }, [addCaption, openSession, resetRuko, speak, startListening]);

  /** Flow F: check a call after it ended (or a WhatsApp call). No call control. */
  const checkACall = useCallback(async () => {
    resetRuko();
    setAlerts([]);
    setCallStartedAt(null);
    setPhase("ruko");
    await openSession("after_call");
    const greet = t("GREET_AFTER", profileRef.current.lang);
    addCaption("ruko", greet);
    await speak(greet);
    setActivity("listening");
    await startListening();
  }, [addCaption, openSession, resetRuko, speak, startListening]);

  // ---------------- the simulated caller ----------------

  const startCall = useCallback((setup: CallSetup, script: CallerLine[] = []) => {
    setCall(setup);
    callRef.current = setup;
    scriptRef.current = script;
    setScriptDone(false);
    setCaptions([]);
    setAlerts([]);
    setPhase("incoming");
    vibrate([600, 400, 600, 400, 600]);
  }, []);

  const callerSays = useCallback(
    async (line: CallerLine) => {
      if (phaseRef.current !== "in_call") return;
      addCaption("caller", line.text);
      setCallerLine(line);
      // A real voice makes the pressure land. Browser speech only if Sarvam is not configured.
      if (!(await playTts(line.text, line.lang, 1, "caller"))) {
        await browserSpeak(line.text, line.lang, { rate: 1.05, pitch: 0.7, prefer: "male" });
      }
      setCallerLine((cur) => (cur?.id === line.id ? null : cur));
    },
    [addCaption, playTts],
  );

  /** The scripted scammer: speaks each line in turn while the call is live. */
  const playScript = useCallback(async () => {
    const run = ++scriptRunRef.current;
    await new Promise((r) => setTimeout(r, 900));
    for (const line of scriptRef.current) {
      if (run !== scriptRunRef.current || phaseRef.current !== "in_call") return;
      await callerSays(line);
      await new Promise((r) => setTimeout(r, 700));
    }
    if (run === scriptRunRef.current) setScriptDone(true);
  }, [callerSays]);

  const answer = useCallback(() => {
    const now = Date.now();
    callStartedRef.current = now;
    setCallStartedAt(now);
    setCallerHears("elder");
    setPulse90(false);
    setPhase("in_call");
    phaseRef.current = "in_call";
    vibrate(0);
    // iOS only lets a page speak after a tap: "unlock" speech inside this tap.
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
    }
    // Keep the screen on during the call, like a real phone.
    const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
    wl?.request("screen").then((l) => (wakeLockRef.current = l)).catch(() => undefined);
    if (scriptRef.current.length) void playScript();
  }, [playScript]);

  /** Tap the orb while Ruko talks: skip to listening. */
  const skipSpeech = useCallback(() => stopSpeaking(), [stopSpeaking]);

  const callerHangsUp = useCallback(async () => {
    setCallerHears("nothing");
    if (phaseRef.current === "ruko") {
      // Ruko continues: "The caller disconnected. Tell me the rest."
      const s = sessionRef.current;
      if (!s) return;
      const r = await api("event", { event: "caller_disconnected" }, () => local(handleCallEvent(s, "caller_disconnected")));
      await applyResult(r);
    } else if (phaseRef.current === "in_call" || phaseRef.current === "incoming") {
      teardown();
      setPhase("ended");
    }
  }, [api, applyResult, local, teardown]);

  const goHome = useCallback(() => {
    teardown();
    void wakeLockRef.current?.release().catch(() => undefined);
    wakeLockRef.current = null;
    setCallerHears("nothing");
    setCallStartedAt(null);
    callStartedRef.current = null;
    sessionCallRef.current = null;
    setDialTarget(null);
    setPhase("home");
  }, [teardown]);

  const block = useCallback(() => {
    setBlocked((b) => (b.includes(callRef.current.callerNumber) ? b : [...b, callRef.current.callerNumber]));
  }, []);

  // One vibration at 90 s on an unknown number, and the button grows.
  useEffect(() => {
    if (phase !== "in_call" || !callStartedAt || call.inContacts) return;
    const left = 90_000 - (Date.now() - callStartedAt);
    if (left <= 0) return;
    const timer = setTimeout(() => {
      vibrate(500);
      setPulse90(true);
    }, left);
    return () => clearTimeout(timer);
  }, [phase, callStartedAt, call.inContacts]);

  useEffect(() => () => teardown(), [teardown]);

  const changeLanguage = useCallback(
    (lang: Lang) => {
      if (sessionRef.current) sessionRef.current = { ...sessionRef.current, lang };
      setSpokenLang(lang);
      setShowLanguage(false);
      // Restart listening in the new language.
      stopListening();
      if (phaseRef.current === "ruko") {
        setActivity("listening");
        void startListening();
      }
    },
    [startListening, stopListening],
  );

  return {
    caps, phase, call, callStartedAt, activity, callerHears, captions, interim, question, verdict,
    confirmReturn, returnedAfterVerdict, touchMode, showLanguage, nudgeButtons, micState, level, offline,
    alerts, blocked, dialTarget, endChoice, pulse90, dialogState, listenState, listenerKind, callerLine, scriptDone,
    sessionLang: () => spokenLang,
    actions: {
      startCall, answer, decline: goHome, callerSays, finishTurn, skipSpeech, callerHangsUp, touchRuko, checkACall, runTurn,
      submitAnswers, disconnect, returnToCall, cancelReturn: () => setConfirmReturn(false), dial, goHome, block,
      setTouchMode, changeLanguage, setCall, playbookFact: (id: PlaybookId) => PLAYBOOKS[id].fact,
    },
  };
}

/** Play the hold message: Hindi, 400 ms pause, English (about 7 s). */
async function browserOrServerSpeakHold(speak: (text: string, lang?: Lang) => Promise<void>) {
  await speak(t("HOLD_MESSAGE", "hi-IN"), "hi-IN");
  await new Promise((r) => setTimeout(r, 400));
  await speak(t("HOLD_MESSAGE", "en-IN"), "en-IN");
}
