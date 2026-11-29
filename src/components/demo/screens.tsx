"use client";

import { AnimatePresence, m, useMotionValue, useTransform, animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  Grid3x3, Heart, Landmark, Mic, MicOff, Package, Phone, PhoneIncoming, PhoneOff, Search, Settings, ShieldAlert, UserPlus, Users,
  Video, Volume2,
} from "lucide-react";
import { t } from "@/lib/dialog/templates";
import { ui } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { startRingtone } from "@/client/ringtone";
import { COURIER_CALL, DEFAULT_CALL, GENUINE_LINE, SCAM_SCRIPT } from "@/client/scenarios";
import type { Profile, useRuko } from "@/client/useRuko";
import { Lottie } from "@/components/motion/Lottie";
import { Mascot } from "@/components/motion/Mascot";
import { cn } from "@/lib/utils";
import { clock, elapsed, useNow } from "./hooks";
import { BigButton, BlockButton } from "./parts";

export type Ruko = ReturnType<typeof useRuko>;

const screen = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1.02 },
  transition: { duration: 0.22 },
};

// ---------------------------------------------------------------- Home

export function HomeScreen({ r, profile, onSettings }: { r: Ruko; profile: Profile; onSettings: () => void }) {
  const now = useNow(10_000);
  const lang = profile.lang;
  const first = profile.elderName.split(" ")[0] || profile.elderName;
  return (
    <m.div {...screen} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-4 no-scrollbar">
      <div className="pt-6 text-center">
        <p className="font-heading text-[64px] font-extralight leading-none tracking-tight tabular-nums" suppressHydrationWarning>
          {clock(now) || " "}
        </p>
        <p className="mt-2 text-[20px] text-muted-foreground">
          {ui("greeting", lang, { name: lang === "hi-IN" ? `${first} जी` : first })}
        </p>
      </div>

      <m.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass mt-6 flex items-center gap-3 rounded-[28px] p-3 pr-4"
      >
        <Mascot mood="idle" className="size-[88px] shrink-0" />
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[20px] font-bold">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber opacity-70" />
              <span className="relative inline-flex size-2.5 rounded-full bg-amber" />
            </span>
            {ui("rukoOn", lang)}
          </p>
          <p className="text-[17px] leading-snug text-muted-foreground">{ui("rukoOnSub", lang)}</p>
        </div>
      </m.section>

      <p className="mt-6 mb-2 px-1 text-[15px] font-bold uppercase tracking-widest text-muted-foreground">{ui("demoLabel", lang)}</p>
      <div className="grid gap-3">
        <m.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => r.actions.startCall({ ...r.call, callerNumber: r.call.international ? r.call.callerNumber : DEFAULT_CALL.callerNumber }, SCAM_SCRIPT)}
          className="relative flex min-h-[84px] items-center gap-4 overflow-hidden rounded-[26px] bg-gradient-to-br from-[#ff6b70] to-[#d8303a] px-5 text-left text-white shadow-[0_18px_40px_-16px_rgb(229_56_63/0.9)]"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-white/20">
            <PhoneIncoming className="size-6" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-[22px] font-bold leading-tight">{ui("demoScam", lang)}</span>
            <span className="block text-[16px] opacity-90">“CBI Inspector Verma”</span>
          </span>
          <ShieldAlert className="absolute -right-3 -bottom-4 size-24 opacity-15" aria-hidden="true" />
        </m.button>
        <m.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => r.actions.startCall({ ...COURIER_CALL, videoCall: false }, [GENUINE_LINE])}
          className="glass flex min-h-[72px] items-center gap-4 rounded-[26px] px-5 text-left"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10">
            <Package className="size-6" aria-hidden="true" />
          </span>
          <span className="text-[20px] font-semibold">{ui("demoCourier", lang)}</span>
        </m.button>
        <m.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => void r.actions.checkACall()}
          className="glass flex min-h-[72px] items-center gap-4 rounded-[26px] px-5 text-left"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10">
            <Search className="size-6" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-[20px] font-semibold leading-tight">{ui("checkACall", lang)}</span>
            <span className="block text-[15px] text-muted-foreground">WhatsApp · {lang === "hi-IN" ? "कॉल के बाद" : "after a call"}</span>
          </span>
        </m.button>
      </div>

      <nav className="mt-auto grid grid-cols-4 gap-3 pt-6" aria-label="Phone apps">
        {[
          { Icon: Phone, label: lang === "hi-IN" ? "फ़ोन" : "Phone", tint: "from-[#7aa2ff] to-[#5b7cfa]" },
          { Icon: Users, label: profile.familyName || "Family", tint: "from-[#ffb36b] to-[#ff8a5c]" },
          { Icon: Heart, label: "1930", tint: "from-[#ff8a80] to-[#ff5a60]", onClick: () => r.actions.dial("1930") },
          { Icon: Settings, label: ui("settings", lang), tint: "from-[#a99cff] to-[#7c6cf3]", onClick: onSettings },
        ].map(({ Icon, label, tint, onClick }) => (
          <button key={label} type="button" onClick={onClick} className="flex flex-col items-center gap-1.5">
            <span className={cn("grid size-14 place-items-center rounded-[18px] bg-gradient-to-br text-white shadow-lg", tint)}>
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <span className="max-w-full truncate text-[13px] text-muted-foreground">{label}</span>
          </button>
        ))}
      </nav>
    </m.div>
  );
}

// ---------------------------------------------------------------- Incoming call

function SlideToAnswer({ onAnswer, label }: { onAnswer: () => void; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const fade = useTransform(x, [0, 140], [1, 0]);
  const [max, setMax] = useState(220);
  useEffect(() => {
    if (track.current) setMax(track.current.offsetWidth - 76);
  }, []);
  return (
    <div ref={track} className="glass relative h-[76px] w-full overflow-hidden rounded-full p-1.5">
      <m.span
        style={{ opacity: fade }}
        className="pointer-events-none absolute inset-0 grid place-items-center pl-14 text-[19px] font-medium text-transparent"
      >
        <span className="animate-shimmer bg-[linear-gradient(90deg,rgb(255_255_255/0.45),#fff,rgb(255_255_255/0.45))] bg-[length:200%_100%] bg-clip-text">
          {label} →
        </span>
      </m.span>
      <m.button
        type="button"
        aria-label={label}
        drag="x"
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0.05}
        dragMomentum={false}
        style={{ x }}
        onDragEnd={() => {
          if (x.get() > max * 0.6) {
            void animate(x, max, { duration: 0.12 });
            onAnswer();
          } else void animate(x, 0, { type: "spring", stiffness: 500, damping: 30 });
        }}
        onClick={onAnswer}
        className="relative z-10 grid size-16 touch-none place-items-center rounded-full bg-white text-ink shadow-lg"
      >
        <Phone className="size-7" aria-hidden="true" />
      </m.button>
    </div>
  );
}

export function IncomingScreen({ r, lang }: { r: Ruko; lang: Lang }) {
  useEffect(() => startRingtone(), []);
  const unknown = !r.call.inContacts;
  return (
    <m.div {...screen} className="flex flex-1 flex-col items-center justify-between px-6 pb-6">
      <div className="mt-10 flex flex-col items-center text-center">
        <p className="text-[18px] text-muted-foreground">{r.call.videoCall ? "Video call" : ui("incoming", lang)}</p>
        <div className="relative mt-8 grid size-36 place-items-center">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute inset-0 animate-ring rounded-full border-2 border-white/40"
              style={{ animationDelay: `${i * 0.7}s` }}
              aria-hidden="true"
            />
          ))}
          <span className="grid size-28 place-items-center rounded-full bg-gradient-to-br from-[#4a4380] to-[#2a2550] text-[44px] font-light">
            {r.call.videoCall ? <Video className="size-12" aria-hidden="true" /> : "?"}
          </span>
        </div>
        <p className="mt-8 font-heading text-[34px] font-semibold tabular-nums tracking-tight">{r.call.callerName ?? r.call.callerNumber}</p>
        {unknown && (
          <p className="mt-3 rounded-full bg-risk-medium-bg px-4 py-1.5 text-[17px] font-semibold text-risk-medium">
            {ui("unknownNumber", lang)}
          </p>
        )}
      </div>
      <div className="flex w-full flex-col items-center gap-5">
        <SlideToAnswer onAnswer={r.actions.answer} label={ui("slideToAnswer", lang)} />
        <m.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={r.actions.decline}
          className="flex flex-col items-center gap-1.5 text-[16px]"
        >
          <span className="grid size-16 place-items-center rounded-full bg-[#ff5a60] text-white">
            <PhoneOff className="size-7" aria-hidden="true" />
          </span>
          {ui("decline", lang)}
        </m.button>
      </div>
    </m.div>
  );
}

// ---------------------------------------------------------------- In call

function Waveform({ active }: { active: boolean }) {
  return (
    <span className="flex h-5 items-end gap-[3px]" aria-hidden="true">
      {[0.5, 1, 0.7, 0.9, 0.4].map((h, i) => (
        <m.span
          key={i}
          className="w-[3px] rounded-full bg-current"
          animate={active ? { height: ["20%", `${h * 100}%`, "30%"] } : { height: "20%" }}
          transition={{ repeat: Infinity, duration: 0.5 + i * 0.08, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

export function InCallScreen({ r, lang }: { r: Ruko; lang: Lang }) {
  const now = useNow();
  const unknown = !r.call.inContacts;
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const lastCaller = [...r.captions].reverse().find((c) => c.who === "caller");
  const showCoach = !r.returnedAfterVerdict && (r.scriptDone || r.captions.filter((c) => c.who === "caller").length >= 2);
  const controls = [
    { Icon: muted ? MicOff : Mic, label: ui("mute", lang), on: muted, toggle: () => setMuted((v) => !v) },
    { Icon: Grid3x3, label: ui("keypad", lang), on: false, toggle: () => {} },
    { Icon: Volume2, label: ui("speaker", lang), on: speaker, toggle: () => setSpeaker((v) => !v) },
    { Icon: UserPlus, label: ui("addCall", lang), on: false, toggle: () => {} },
  ];

  return (
    <m.div {...screen} className="flex min-h-0 flex-1 flex-col px-5 pb-5">
      <div className="pt-4 text-center">
        <p className="font-heading text-[28px] font-semibold tabular-nums tracking-tight">{r.call.callerName ?? r.call.callerNumber}</p>
        <p className="mt-1 flex items-center justify-center gap-2 text-[17px] text-muted-foreground tabular-nums">
          {r.call.videoCall && <Video className="size-4" aria-hidden="true" />}
          {elapsed(r.callStartedAt, now)}
          {unknown && <span className="rounded-full bg-risk-medium-bg px-2 py-0.5 text-[14px] font-semibold text-risk-medium">{ui("unknownNumber", lang)}</span>}
        </p>
      </div>

      <div className="mt-4 min-h-[112px]">
        {r.returnedAfterVerdict ? (
          <m.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl bg-risk-medium-bg p-4 ring-1 ring-risk-medium/50">
            <p className="text-[17px] text-muted-foreground">{ui("sayThis", lang)}</p>
            <p className="mt-1 text-[24px] font-bold leading-snug">“{t("RETURN_SENTENCE", lang)}”</p>
            <div className="mt-3">
              <BlockButton blocked={r.blocked.includes(r.call.callerNumber)} onBlock={r.actions.block} lang={lang} />
            </div>
          </m.section>
        ) : (
          <AnimatePresence mode="wait">
            {lastCaller && (
              <m.div
                key={lastCaller.id}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12 }}
                className="glass rounded-3xl rounded-tl-md p-4"
                aria-live="polite"
              >
                <span className="mb-1 flex items-center gap-2 text-[14px] font-bold uppercase tracking-wide text-muted-foreground">
                  {lang === "hi-IN" ? "कॉलर" : "Caller"} <Waveform active={r.callerLine?.text === lastCaller.text} />
                </span>
                <p className="text-[19px] leading-snug">{lastCaller.text}</p>
              </m.div>
            )}
          </AnimatePresence>
        )}
      </div>

      <div className="mt-auto flex flex-col items-center gap-4">
        <div className="relative">
          <AnimatePresence>
            {showCoach && (
              <m.p
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute -top-14 left-1/2 w-max max-w-[260px] -translate-x-1/2 rounded-2xl bg-amber px-4 py-2 text-center text-[17px] font-bold text-ink shadow-lg after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-8 after:border-transparent after:border-t-amber"
              >
                {ui("touchRukoNow", lang)}
              </m.p>
            )}
          </AnimatePresence>
          <m.button
            layoutId="ruko-surface"
            type="button"
            onClick={() => void r.actions.touchRuko()}
            aria-describedby="ruko-hint"
            whileTap={{ scale: 0.94 }}
            animate={r.pulse90 ? { rotate: [0, -4, 4, -3, 3, 0] } : undefined}
            className={cn(
              "relative flex flex-col items-center justify-center rounded-full bg-gradient-to-b from-[#ff6b70] to-[#d8303a] text-white",
              unknown || r.pulse90 ? "size-[172px] animate-breathe" : "size-[140px]",
            )}
          >
            <span className="font-heading text-[40px] font-extrabold leading-none tracking-tight">RUKO</span>
            <span className="mt-1 text-[22px] font-semibold leading-none">रुको</span>
          </m.button>
        </div>
        <p id="ruko-hint" className="text-[17px] text-muted-foreground">{ui("rukoHint", lang)}</p>

        <div className="grid w-full grid-cols-4 gap-2" aria-label="Call controls">
          {controls.map(({ Icon, label, on, toggle }) => (
            <button key={label} type="button" onClick={toggle} aria-pressed={on} className="flex flex-col items-center gap-1 text-[13px] text-muted-foreground">
              <span className={cn("grid size-14 place-items-center rounded-full transition-colors", on ? "bg-white text-ink" : "bg-white/10 text-foreground")}>
                <Icon className="size-6" aria-hidden="true" />
              </span>
              {label}
            </button>
          ))}
        </div>
        <m.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={r.actions.disconnect}
          aria-label={ui("end", lang)}
          className="grid h-16 w-24 place-items-center rounded-full bg-[#ff5a60] text-white"
        >
          <PhoneOff className="size-7" aria-hidden="true" />
        </m.button>
      </div>
    </m.div>
  );
}

// ---------------------------------------------------------------- Hold message

export function HoldScreen({ r, lang }: { r: Ruko; lang: Lang }) {
  return (
    <m.div className="absolute inset-0 z-10 flex flex-col" role="status">
      <m.div layoutId="ruko-surface" className="absolute inset-0 rounded-none bg-gradient-to-b from-[#ff6b70] via-[#d8303a] to-[#2a0f22]" />
      <m.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="relative flex flex-1 flex-col items-center justify-center gap-5 px-7 text-center text-white"
      >
        <Mascot mood="listening" className="size-44" />
        <h2 className="font-heading text-[28px] font-bold leading-tight">
          {r.call.videoCall ? ui("videoSilent", lang) : ui("holdTitle", lang)}
        </h2>
        {!r.call.videoCall && (
          <div className="glass flex items-center gap-3 rounded-3xl px-4 py-3 text-left">
            <Lottie src="/lottie/hold-music.json" className="h-10 w-[70px] shrink-0" />
            <p className="text-[17px] leading-snug">
              {t("HOLD_MESSAGE", "hi-IN")}
              <span className="mt-1 block opacity-80">{t("HOLD_MESSAGE", "en-IN")}</span>
            </p>
          </div>
        )}
      </m.div>
    </m.div>
  );
}

// ---------------------------------------------------------------- Golden Hour (works offline)

export function GoldenScreen({ r, profile, lang }: { r: Ruko; profile: Profile; lang: Lang }) {
  const last = [...r.captions].reverse().find((c) => c.who === "ruko");
  return (
    <m.div {...screen} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5 no-scrollbar">
      <div className="flex items-center gap-3 pt-2" role="alert">
        <Lottie src="/lottie/heartbeat.json" className="size-20 shrink-0" />
        <h2 className="font-heading text-[28px] font-extrabold leading-tight text-risk-high">{ui("goldenTitle", lang)}</h2>
      </div>
      {last && <p className="text-[21px] leading-snug">{last.text}</p>}
      <m.a
        whileTap={{ scale: 0.97 }}
        href="tel:1930"
        onClick={(e) => {
          e.preventDefault();
          r.actions.dial("1930");
        }}
        className="flex min-h-[88px] items-center justify-center gap-3 rounded-[26px] bg-gradient-to-b from-[#ff6b70] to-[#d8303a] text-[28px] font-extrabold text-white shadow-[0_18px_40px_-16px_rgb(229_56_63/0.9)]"
      >
        <Phone className="size-8" aria-hidden="true" /> {ui("goldenCall1930", lang)}
      </m.a>
      {profile.bankPhone ? (
        <BigButton tone="neutral" icon={Landmark} onClick={() => r.actions.dial("bank")}>
          {ui("goldenCallBank", lang)}
        </BigButton>
      ) : (
        <p className="glass flex items-center gap-3 rounded-2xl p-4 text-[19px] font-semibold">
          <Landmark className="size-6 shrink-0" aria-hidden="true" /> {ui("goldenNoBank", lang)}
        </p>
      )}
      <BigButton tone="glass" icon={Users} onClick={() => r.actions.dial("family")}>
        {ui("callFamily", lang, { family: profile.familyName || ui("family", lang) })}
      </BigButton>
      <ol className="glass space-y-2 rounded-3xl p-4 text-[18px] leading-snug">
        {ui("goldenSteps", lang)
          .split(/\d\.\s/)
          .filter(Boolean)
          .map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber text-[15px] font-bold text-ink">{i + 1}</span>
              {step.trim()}
            </li>
          ))}
      </ol>
    </m.div>
  );
}

// ---------------------------------------------------------------- Ended / Dialing

/**
 * The end of the loop. A verdict is not an ending: the elder needs to know what happened,
 * who was told, and the one thing to do next. Without this the session simply stops.
 */
export function EndedScreen({ r, lang }: { r: Ruko; lang: Lang }) {
  const v = r.verdict;
  const scam = Boolean(v && v.risk !== "LOW");
  const told = r.alerts.length > 0;
  const blocked = r.blocked.includes(r.call.callerNumber);
  const verdictKey = v?.risk === "HIGH" ? "verdictHigh" : v?.risk === "MEDIUM" ? "verdictMedium" : "verdictLow";

  return (
    <m.div {...screen} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-4 pb-5">
      <div className="flex items-center gap-3">
        <Mascot mood={!scam || r.endChoice === "disconnected" ? "happy" : "idle"} className="size-20 shrink-0" />
        <div className="min-w-0">
          <p className="font-heading text-[26px] leading-tight font-bold">{ui("callEnded", lang)}</p>
          <p className="text-[17px] text-muted-foreground tabular-nums">{r.call.callerNumber}</p>
        </div>
      </div>

      {v && (
        <section className="rounded-3xl bg-white/8 p-4 ring-1 ring-white/12" aria-label={ui("whatHappened", lang)}>
          <p className="text-[15px] tracking-wide text-muted-foreground uppercase">{ui("whatHappened", lang)}</p>
          <p
            className={cn(
              "mt-1 font-heading text-[24px] font-extrabold",
              v.risk === "HIGH" ? "text-risk-high" : v.risk === "MEDIUM" ? "text-risk-medium" : "text-risk-low",
            )}
          >
            {ui(verdictKey, lang)}
          </p>
          <ul className="mt-3 grid gap-2 text-[17px]">
            {r.endChoice === "disconnected" && (
              <li className="flex items-start gap-2">
                <PhoneOff className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                {ui("outOfCall", lang)}
              </li>
            )}
            <li className="flex items-start gap-2">
              <Users className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              {told ? ui("familyTold", lang, { family: ui("family", lang) }) : ui("familyNotTold", lang)}
            </li>
            {scam && (
              <li className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                {ui("dontPayEver", lang)}
              </li>
            )}
          </ul>
        </section>
      )}

      {scam && (
        <section className="grid gap-2.5">
          <p className="text-[15px] tracking-wide text-muted-foreground uppercase">{ui("doThisNext", lang)}</p>
          {!blocked && <p className="-mt-1 text-[16px] text-muted-foreground">{ui("theyMayCallAgain", lang)}</p>}
          <BlockButton blocked={blocked} onBlock={r.actions.block} lang={lang} />
          {!told && (
            <BigButton tone="glass" icon={Users} size="md" onClick={() => r.actions.dial("family")}>
              {ui("callFamily", lang, { family: ui("family", lang) })}
            </BigButton>
          )}
          <BigButton tone="info" icon={Phone} size="md" onClick={() => r.actions.dial("1930")}>
            {ui("call1930", lang)}
          </BigButton>
        </section>
      )}

      <BigButton tone="neutral" className="mt-auto w-full" onClick={r.actions.goHome}>
        {ui("backHome", lang)}
      </BigButton>
    </m.div>
  );
}

export function DialingScreen({ r, lang }: { r: Ruko; lang: Lang }) {
  const target = r.dialTarget;
  return (
    <m.div {...screen} className="flex flex-1 flex-col items-center justify-between px-6 pb-6" role="status">
      <div className="mt-14 flex flex-col items-center gap-4 text-center">
        <p className="text-[18px] text-muted-foreground">{ui("dialing", lang)}…</p>
        <p className="font-heading text-[32px] font-bold">{target?.label}</p>
        {target?.number && (
          <a className="text-[20px] underline underline-offset-4 tabular-nums" href={`tel:${target.number.replace(/\s/g, "")}`}>
            {target.number}
          </a>
        )}
        <div className="relative mt-8 grid size-32 place-items-center">
          <span className="absolute inset-0 animate-ring rounded-full border-2 border-risk-low" aria-hidden="true" />
          <span className="grid size-24 place-items-center rounded-full bg-risk-low-bg text-risk-low">
            <Phone className="size-10" aria-hidden="true" />
          </span>
        </div>
      </div>
      <m.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={r.actions.goHome}
        aria-label={ui("end", lang)}
        className="grid h-16 w-24 place-items-center rounded-full bg-[#ff5a60] text-white"
      >
        <PhoneOff className="size-7" aria-hidden="true" />
      </m.button>
    </m.div>
  );
}
