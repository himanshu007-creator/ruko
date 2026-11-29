"use client";

import { useCallback, useEffect, useState } from "react";
import { t } from "@/lib/dialog/templates";
import { browserLang, ui } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { browserSpeak } from "@/client/browserSpeech";
import type { Profile, useRuko } from "@/client/useRuko";
import { Icon } from "./Icon";
import {
  ActivityIndicator, BigButton, Captions, ChoiceBar, LanguagePicker, TouchMode, TypeBox, VerdictCard,
} from "./RukoParts";

type Ruko = ReturnType<typeof useRuko>;

function useTimer(startedAt: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  if (!startedAt) return "0:00";
  const s = Math.max(0, Math.floor((now - startedAt) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The elder's phone: a dark in-call screen with the Ruko panel on top. */
export function Phone({ r, profile, onLang }: { r: Ruko; profile: Profile; onLang: (l: Lang) => void }) {
  const lang = r.sessionLang();
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-[44px] border-[10px] border-[#2a2d34] bg-[#2a2d34] shadow-2xl">
      <div
        className="phone-screen relative flex h-[min(820px,calc(100dvh-24px))] min-h-[640px] flex-col overflow-hidden rounded-[34px]"
        aria-label="Elder's phone"
        role="region"
      >
        <StatusBar offline={r.offline} />
        <div className="flex min-h-0 flex-1 flex-col">
          {r.phase === "home" && <Home r={r} profile={profile} onLang={onLang} />}
          {r.phase === "incoming" && <Incoming r={r} lang={profile.lang} />}
          {r.phase === "in_call" && <InCall r={r} lang={profile.lang} />}
          {r.phase === "hold_message" && <HoldMessage r={r} lang={profile.lang} />}
          {r.phase === "ruko" && <RukoPanel r={r} profile={profile} lang={lang} />}
          {r.phase === "golden" && <GoldenHour r={r} profile={profile} lang={lang} />}
          {r.phase === "ended" && <Ended r={r} lang={lang} />}
          {r.phase === "dialing" && <Dialing r={r} lang={lang} />}
        </div>
      </div>
    </div>
  );
}

function StatusBar({ offline }: { offline: boolean }) {
  return (
    <div className="flex items-center justify-between px-6 pt-3 pb-1 text-[16px] text-muted" aria-hidden="true">
      <span>Ruko</span>
      <span className="flex items-center gap-2">{offline ? <Icon name="wifiOff" size={18} /> : "4G"} ▮▮▮</span>
    </div>
  );
}

function Home({ r, profile, onLang }: { r: Ruko; profile: Profile; onLang: (l: Lang) => void }) {
  const [picking, setPicking] = useState(false);
  const lang = profile.lang;
  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
      <div className="mt-6 flex flex-col items-center gap-3 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-risk-high-bg text-risk-high">
          <Icon name="shield" size={52} />
        </span>
        <h2 className="text-[28px] font-bold">{ui("protected", lang)}</h2>
        <p className="text-[20px] text-muted">{profile.elderName}</p>
      </div>
      <BigButton tone="danger" icon="mic" onClick={() => void r.actions.checkACall()} className="min-h-[96px] text-[24px]">
        {ui("checkACall", lang)}
      </BigButton>
      <p className="text-center text-[20px] text-muted">
        {lang === "hi-IN"
          ? "कॉल खत्म हो गई? या WhatsApp कॉल थी? यहाँ बताइए कि क्या कहा गया।"
          : "Call over, or a WhatsApp call? Tell Ruko what was said."}
      </p>
      {picking ? (
        <LanguagePicker current={lang} onPick={(l) => { onLang(l); setPicking(false); }} onClose={() => setPicking(false)} />
      ) : (
        <BigButton tone="outline" icon="globe" onClick={() => setPicking(true)} size="md">
          {ui("language", lang)}
        </BigButton>
      )}
    </div>
  );
}

function Incoming({ r, lang }: { r: Ruko; lang: Lang }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-between p-6">
      <div className="mt-10 text-center">
        <p className="text-[20px] text-muted">{ui("incoming", lang)}</p>
        <p className="mt-3 text-[32px] font-bold">{r.call.callerName ?? r.call.callerNumber}</p>
        {!r.call.inContacts && <p className="mt-2 text-[20px] text-risk-medium">{ui("unknownNumber", lang)}</p>}
        {r.call.videoCall && (
          <p className="mt-2 flex items-center justify-center gap-2 text-[20px]"><Icon name="video" /> Video</p>
        )}
      </div>
      <div className="grid w-full grid-cols-2 gap-4">
        <BigButton tone="danger" icon="phoneOff" onClick={r.actions.decline}>{ui("decline", lang)}</BigButton>
        <BigButton tone="info" icon="phone" onClick={r.actions.answer}>{ui("answer", lang)}</BigButton>
      </div>
    </div>
  );
}

function InCall({ r, lang }: { r: Ruko; lang: Lang }) {
  const time = useTimer(r.callStartedAt);
  const unknown = !r.call.inContacts;
  const isBlocked = r.blocked.includes(r.call.callerNumber);
  const lastCaller = [...r.captions].reverse().find((c) => c.who === "caller");
  return (
    <div className="flex flex-1 flex-col gap-4 p-5">
      <div className="text-center">
        <p className="text-[28px] font-bold">{r.call.callerName ?? r.call.callerNumber}</p>
        <p className="text-[20px] text-muted">
          {time} {unknown && `· ${ui("unknownNumber", lang)}`}
        </p>
      </div>

      {r.returnedAfterVerdict && (
        <section className="rounded-2xl border-2 border-risk-medium bg-risk-medium-bg p-4">
          <p className="text-[20px] text-muted">{ui("sayThis", lang)}</p>
          <p className="mt-1 text-[26px] font-bold">“{t("RETURN_SENTENCE", lang)}”</p>
          <BigButton tone="outline" icon="ban" size="md" className="mt-3 w-full" onClick={r.actions.block}>
            {isBlocked ? ui("blocked", lang) : ui("block", lang)}
          </BigButton>
        </section>
      )}

      {lastCaller && (
        <p className="rounded-2xl bg-surface px-4 py-3 text-[20px] leading-snug" aria-live="polite">
          <span className="block font-bold text-muted">Caller</span>
          {lastCaller.text}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-4">
        <button
          type="button"
          onClick={() => void r.actions.touchRuko()}
          className={`flex w-full flex-col items-center justify-center rounded-3xl bg-primary font-extrabold text-black ${
            unknown ? "min-h-[200px] text-[48px] animate-breathe" : "min-h-[120px] text-[36px]"
          } ${r.pulse90 ? "animate-shake" : ""}`}
          aria-describedby="ruko-hint"
        >
          <span className="flex items-center gap-3">
            <Icon name="pause" size={unknown ? 48 : 36} /> {ui("ruko", lang)}
          </span>
          <span id="ruko-hint" className="text-[20px] font-semibold">{ui("rukoHint", lang)}</span>
        </button>
        <div className="grid grid-cols-4 gap-2 text-[16px]" aria-label="Call controls">
          {(["mic", "repeat", "dialpad"] as const).map((n, i) => (
            <button key={n} type="button" className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl bg-surface">
              <Icon name={n} />
              {["Mute", "Speaker", "Keypad"][i]}
            </button>
          ))}
          <button
            type="button"
            onClick={r.actions.disconnect}
            className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl bg-risk-high font-bold text-black"
          >
            <Icon name="phoneOff" />
            End
          </button>
        </div>
      </div>
    </div>
  );
}

function HoldMessage({ r, lang }: { r: Ruko; lang: Lang }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center" role="status">
      <span className="relative flex h-32 w-32 items-center justify-center">
        <span className="animate-ring absolute inset-0 rounded-full border-4 border-primary" aria-hidden="true" />
        <Icon name="pause" size={64} className="text-primary" />
      </span>
      <p className="text-[26px] font-bold">
        {r.call.videoCall ? ui("videoSilent", lang) : ui("holdMessagePlaying", lang)}
      </p>
      {!r.call.videoCall && (
        <p className="text-[20px] text-muted">
          “{t("HOLD_MESSAGE", "hi-IN")} {t("HOLD_MESSAGE", "en-IN")}”
        </p>
      )}
    </div>
  );
}

function RukoPanel({ r, profile, lang }: { r: Ruko; profile: Profile; lang: Lang }) {
  const inCall = Boolean(r.callStartedAt) && r.callerHears !== "nothing";
  const speakTouch = useCallback(
    (text: string) => {
      if (!r.call.videoCall) void browserSpeak(text, browserLang(lang));
    },
    [lang, r.call.videoCall],
  );
  const busy = r.activity === "thinking";
  const [typing, setTyping] = useState(false);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {inCall ? (
        <div className="mx-3 flex items-center gap-2 rounded-xl bg-risk-low-bg px-3 py-2 text-[18px] font-semibold text-risk-low" role="status">
          <Icon name="pause" /> {ui("holdBadge", lang)}
        </div>
      ) : null}
      {r.offline && (
        <div className="mx-3 mt-2 flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-[18px]" role="status">
          <Icon name="wifiOff" /> {ui("offline", lang)}
        </div>
      )}
      {r.call.videoCall && inCall && (
        <div className="mx-3 mt-2 flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-[18px]">
          <Icon name="video" /> {ui("videoSilent", lang)}
        </div>
      )}

      {r.verdict && (
        <div className="px-3 pt-2">
          <VerdictCard verdict={r.verdict} lang={lang} />
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <Captions captions={r.captions} interim={r.interim} lang={lang} />
        {r.showLanguage && <LanguagePicker current={lang} onPick={r.actions.changeLanguage} />}
        {r.touchMode && !r.verdict && <TouchMode lang={lang} onDone={(a) => void r.actions.submitAnswers(a)} speak={speakTouch} />}
        {r.confirmReturn && (
          <section role="alertdialog" aria-labelledby="confirm-return" className="rounded-2xl border-4 border-risk-high p-4">
            <p id="confirm-return" className="text-[24px] font-bold">{ui("confirmReturn", lang)}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <BigButton tone="danger" onClick={r.actions.cancelReturn}>{ui("no", lang)}</BigButton>
              <BigButton tone="outline" onClick={() => r.actions.returnToCall(true)}>{ui("yesReturn", lang)}</BigButton>
            </div>
          </section>
        )}
      </div>

      <div className="space-y-3 border-t-2 border-surface p-3">
        <div className="flex items-center justify-between gap-2">
          <ActivityIndicator activity={r.activity} level={r.level} lang={lang} />
          <div className="ml-auto flex gap-2">
            {r.verdict && (
              <button type="button" onClick={() => setTyping((v) => !v)} aria-expanded={typing}
                className="min-h-12 rounded-xl border-2 border-border px-3 text-[18px]">
                {lang === "hi-IN" ? "लिखें" : "Type"}
              </button>
            )}
            <button type="button" onClick={() => void r.actions.runTurn("repeat")} disabled={busy}
              className="min-h-12 rounded-xl border-2 border-border px-3 text-[18px]">
              {ui("repeat", lang)}
            </button>
            <button type="button" onClick={() => void r.actions.runTurn("slower")} disabled={busy}
              className="min-h-12 rounded-xl border-2 border-border px-3 text-[18px]">
              {ui("slower", lang)}
            </button>
          </div>
        </div>
        {r.micState === "unavailable" && <p className="text-[18px] text-risk-medium">{ui("micOff", lang)}</p>}

        {r.question && !r.verdict && (
          <div className="grid grid-cols-3 gap-2">
            <BigButton tone="neutral" size="md" onClick={() => void r.actions.runTurn("yes")}>{ui("yes", lang)}</BigButton>
            <BigButton tone="outline" size="md" onClick={() => void r.actions.runTurn("no")}>{ui("no", lang)}</BigButton>
            <BigButton tone="outline" size="md" onClick={() => void r.actions.runTurn("I don't know")}>{ui("notSure", lang)}</BigButton>
          </div>
        )}

        {r.verdict && r.dialogState === "ALERT_OFFER" && (
          <div className="grid grid-cols-[2fr_1fr] gap-2">
            <BigButton tone="neutral" icon="users" size="md" onClick={() => void r.actions.runTurn("yes")}>
              {lang === "hi-IN" ? `हाँ, ${profile.familyName} को खबर भेजें` : `Yes, tell ${profile.familyName}`}
            </BigButton>
            <BigButton tone="outline" size="md" onClick={() => void r.actions.runTurn("no")}>{ui("no", lang)}</BigButton>
          </div>
        )}

        {r.verdict && typing && <TypeBox lang={lang} onSend={(text) => void r.actions.runTurn(text)} disabled={busy} />}
        {r.verdict ? (
          <ChoiceBar
            lang={lang}
            familyName={profile.familyName}
            canReturn={inCall}
            disconnectLabel={inCall ? undefined : ui("backHome", lang)}
            onDisconnect={inCall ? r.actions.disconnect : r.actions.goHome}
            onReturn={() => r.actions.returnToCall(false)}
            onFamily={() => r.actions.dial("family")}
            on1930={() => r.actions.dial("1930")}
            onPaid={() => void r.actions.runTurn("I already paid")}
          />
        ) : (
          <>
            <TypeBox lang={lang} onSend={(text) => void r.actions.runTurn(text)} disabled={busy} />
            <div className="grid grid-cols-2 gap-2">
              {!r.touchMode && (
                <BigButton
                  tone="outline" icon="hand" size="md"
                  className={r.nudgeButtons || r.micState === "unavailable" ? "border-risk-low text-risk-low" : ""}
                  onClick={() => r.actions.setTouchMode(true)}
                >
                  {ui("useButtons", lang)}
                </BigButton>
              )}
              <BigButton tone="info" icon="phone" size="md" onClick={() => r.actions.dial("1930")}>
                1930
              </BigButton>
              {inCall && (
                <BigButton tone="danger" icon="phoneOff" size="md" onClick={r.actions.disconnect} className={r.touchMode ? "" : "col-span-2"}>
                  {ui("disconnect", lang)}
                </BigButton>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Works offline: no fetch, only tel: links and fixed text. */
function GoldenHour({ r, profile, lang }: { r: Ruko; profile: Profile; lang: Lang }) {
  const last = [...r.captions].reverse().find((c) => c.who === "ruko");
  return (
    <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
      <h2 className="flex items-center gap-2 text-[30px] font-extrabold text-risk-high" role="alert">
        <Icon name="shieldAlert" size={40} /> {ui("goldenTitle", lang)}
      </h2>
      {last && <p className="text-[24px] leading-snug">{last.text}</p>}
      <a href="tel:1930" onClick={(e) => { e.preventDefault(); r.actions.dial("1930"); }}
        className="flex min-h-[88px] items-center justify-center gap-3 rounded-2xl bg-risk-high text-[28px] font-extrabold text-black">
        <Icon name="phone" size={32} /> {ui("goldenCall1930", lang)}
      </a>
      {profile.bankPhone ? (
        <a href={`tel:${profile.bankPhone.replace(/\s/g, "")}`} onClick={(e) => { e.preventDefault(); r.actions.dial("bank"); }}
          className="flex min-h-[72px] items-center justify-center gap-3 rounded-2xl border-2 border-border text-[22px] font-bold">
          <Icon name="bank" /> {ui("goldenCallBank", lang)}
        </a>
      ) : (
        <p className="flex items-center gap-3 rounded-2xl border-2 border-border p-4 text-[22px] font-semibold">
          <Icon name="bank" /> {ui("goldenNoBank", lang)}
        </p>
      )}
      <BigButton tone="outline" icon="users" onClick={() => r.actions.dial("family")}>
        {ui("callFamily", lang, { family: profile.familyName || "family" })}
      </BigButton>
      <p className="rounded-2xl bg-surface p-4 text-[20px] leading-relaxed">{ui("goldenSteps", lang)}</p>
    </div>
  );
}

function Ended({ r, lang }: { r: Ruko; lang: Lang }) {
  const isBlocked = r.blocked.includes(r.call.callerNumber);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
      <Icon name="phoneOff" size={64} className="text-risk-high" />
      <p className="text-[30px] font-bold">{ui("callEnded", lang)}</p>
      <p className="text-[20px] text-muted">{r.call.callerNumber}</p>
      {r.verdict && r.verdict.risk !== "LOW" && (
        <BigButton tone="outline" icon="ban" className="w-full" onClick={r.actions.block}>
          {isBlocked ? ui("blocked", lang) : ui("block", lang)}
        </BigButton>
      )}
      <BigButton tone="neutral" className="w-full" onClick={r.actions.goHome}>{ui("backHome", lang)}</BigButton>
    </div>
  );
}

function Dialing({ r, lang }: { r: Ruko; lang: Lang }) {
  const target = r.dialTarget;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center" role="status">
      <span className="relative flex h-28 w-28 items-center justify-center">
        <span className="animate-ring absolute inset-0 rounded-full border-4 border-risk-low" aria-hidden="true" />
        <Icon name="phone" size={52} className="text-risk-low" />
      </span>
      <p className="text-[20px] text-muted">{ui("dialing", lang)}…</p>
      <p className="text-[30px] font-bold">{target?.label}</p>
      {target?.number && (
        <a className="text-[22px] underline" href={`tel:${target.number.replace(/\s/g, "")}`}>{target.number}</a>
      )}
      <BigButton tone="danger" icon="phoneOff" className="w-full" onClick={r.actions.goHome}>End</BigButton>
    </div>
  );
}
