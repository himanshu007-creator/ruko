"use client";

import { AnimatePresence, m } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Hand, Keyboard, MoreHorizontal, Pause, Phone, PhoneOff, Repeat, Turtle, Users, Video, WifiOff } from "lucide-react";
import { browserLang, ui } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { browserSpeak } from "@/client/browserSpeech";
import type { Profile } from "@/client/useRuko";
import { Lottie } from "@/components/motion/Lottie";
import { Mascot, type MascotMood } from "@/components/motion/Mascot";
import { cn } from "@/lib/utils";
import { BigButton, Captions, ChoiceBar, LanguageGrid, orbLabel, PhoneSheet, TouchMode, TypeBox, VerdictCard, VoiceOrb } from "./parts";
import type { Ruko } from "./screens";

function Pill({ children, tone = "glass" }: { children: React.ReactNode; tone?: "glass" | "low" | "medium" }) {
  return (
    <m.p
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex items-center gap-2 rounded-full px-3 py-1.5 text-[15px] font-semibold",
        tone === "glass" && "glass",
        tone === "low" && "bg-risk-low-bg text-risk-low",
        tone === "medium" && "bg-risk-medium-bg text-risk-medium",
      )}
      role="status"
    >
      {children}
    </m.p>
  );
}

function SmallButton({ onClick, children, label, disabled, pressed }: { onClick: () => void; children: React.ReactNode; label: string; disabled?: boolean; pressed?: boolean }) {
  return (
    <m.button
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn("grid size-12 place-items-center rounded-full disabled:opacity-40", pressed ? "bg-white text-ink" : "bg-white/10")}
    >
      {children}
    </m.button>
  );
}

export function RukoScreen({ r, profile, lang }: { r: Ruko; profile: Profile; lang: Lang }) {
  const inCall = Boolean(r.callStartedAt) && r.callerHears !== "nothing";
  const busy = r.activity === "thinking";
  const [typing, setTyping] = useState(false);
  const [more, setMore] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [r.captions.length, r.interim, r.verdict]);

  const speakTouch = useCallback(
    (text: string) => {
      if (!r.call.videoCall) void browserSpeak(text, browserLang(lang));
    },
    [lang, r.call.videoCall],
  );

  const mood: MascotMood =
    r.verdict && r.verdict.risk !== "LOW" && r.activity !== "thinking"
      ? "alert"
      : r.activity === "thinking"
        ? "thinking"
        : r.activity === "listening"
          ? "listening"
          : "idle";
  const label = orbLabel(r.activity, r.listenState.state, lang);
  const waiting = r.activity === "listening" && r.listenState.state === "waiting";
  const showType = typing || (r.micState === "unavailable" && !r.verdict);

  // After the verdict there is exactly one thing worth doing. Fear narrows attention, so a
  // frightened person reads one button and not a menu (app-gotchas.md §4). Everything else
  // moves behind "Other choices".
  const primary =
    r.verdict?.risk === "HIGH" && inCall
      ? { tone: "danger" as const, icon: PhoneOff, text: ui("hangUpNow", lang), run: r.actions.disconnect }
      : inCall
        ? { tone: "neutral" as const, icon: Phone, text: ui("returnToCall", lang), run: () => r.actions.returnToCall(false) }
        : { tone: "neutral" as const, icon: Check, text: ui("backHome", lang), run: r.actions.goHome };

  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="relative flex min-h-0 flex-1 flex-col"
    >
      {/* Status pills */}
      <div className="flex flex-wrap justify-center gap-2 px-4 pt-1">
        {inCall && !r.call.videoCall && (
          <Pill tone="low">
            <Lottie src="/lottie/hold-music.json" className="h-5 w-9" />
            {ui("onHoldPill", lang)}
          </Pill>
        )}
        {inCall && r.call.videoCall && (
          <Pill>
            <Video className="size-4" aria-hidden="true" /> {ui("videoSilent", lang)}
          </Pill>
        )}
        {r.offline && (
          <Pill tone="medium">
            <WifiOff className="size-4" aria-hidden="true" /> {ui("offline", lang)}
          </Pill>
        )}
      </div>

      {/* Mascot + what Ruko is doing */}
      <div className="flex items-center gap-2 px-4 pt-2">
        <Mascot mood={mood} className="size-[72px] shrink-0" />
        <AnimatePresence mode="wait">
          <m.p
            key={label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="min-w-0 flex-1 text-[18px] font-semibold leading-snug"
            role="status"
          >
            {label}
          </m.p>
        </AnimatePresence>
        <SmallButton label={ui("repeat", lang)} onClick={() => void r.actions.runTurn("repeat")} disabled={busy}>
          <Repeat className="size-5" />
        </SmallButton>
        <SmallButton label={ui("slower", lang)} onClick={() => void r.actions.runTurn("slower")} disabled={busy}>
          <Turtle className="size-5" />
        </SmallButton>
      </div>

      {/* The verdict stays pinned above the conversation */}
      {r.verdict && (
        <div className="px-4 pt-2">
          <VerdictCard verdict={r.verdict} lang={lang} />
        </div>
      )}

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-3 no-scrollbar [mask-image:linear-gradient(to_bottom,transparent,black_24px,black_calc(100%-16px),transparent)]">
        <Captions captions={r.verdict ? r.captions.slice(-4) : r.captions} interim={r.interim} lang={lang} />
      </div>

      {/* Dock */}
      <div className="safe-bottom space-y-3 px-4 pt-2">
        {r.micState === "unavailable" && <p className="text-center text-[16px] text-risk-medium">{ui("micOff", lang)}</p>}

        <AnimatePresence>
          {r.question && !r.verdict && (
            <m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-3 gap-2">
              <BigButton tone="neutral" size="md" onClick={() => void r.actions.runTurn("yes")}>{ui("yes", lang)}</BigButton>
              <BigButton tone="glass" size="md" onClick={() => void r.actions.runTurn("no")}>{ui("no", lang)}</BigButton>
              <BigButton tone="glass" size="md" onClick={() => void r.actions.runTurn("I don't know")}>{ui("notSure", lang)}</BigButton>
            </m.div>
          )}
          {r.verdict && r.dialogState === "ALERT_OFFER" && (
            <m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-[2fr_1fr] gap-2">
              <BigButton tone="neutral" icon={Users} size="md" onClick={() => void r.actions.runTurn("yes")}>
                {lang === "hi-IN" ? `हाँ, ${profile.familyName} को बताएँ` : `Yes, tell ${profile.familyName}`}
              </BigButton>
              <BigButton tone="glass" size="md" onClick={() => void r.actions.runTurn("no")}>{ui("no", lang)}</BigButton>
            </m.div>
          )}
        </AnimatePresence>

        {showType && <TypeBox lang={lang} onSend={(text) => void r.actions.runTurn(text)} disabled={busy} autoFocus={typing} />}

        {r.verdict ? (
          <>
            <BigButton tone={primary.tone} icon={primary.icon} onClick={primary.run} className="min-h-[84px] w-full text-[25px]">
              {primary.text}
            </BigButton>
            <div className="grid grid-cols-2 gap-2">
              <BigButton tone="glass" icon={MoreHorizontal} size="md" onClick={() => setMore(true)}>
                {ui("moreChoices", lang)}
              </BigButton>
              <BigButton tone="glass" icon={Keyboard} size="md" onClick={() => setTyping((v) => !v)}>
                {ui("type", lang)}
              </BigButton>
            </div>
            <span className="flex items-center gap-2 text-[15px] text-muted-foreground">
              <span className={cn("size-2.5 rounded-full", r.activity === "listening" ? "animate-pulse bg-[#9bbcff]" : "bg-white/30")} />
              {label}
            </span>
          </>
        ) : (
          <>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="flex flex-col items-start gap-2">
                <SmallButton label={ui("type", lang)} onClick={() => setTyping((v) => !v)} pressed={typing}>
                  <Keyboard className="size-5" />
                </SmallButton>
                <SmallButton label={ui("useButtons", lang)} onClick={() => r.actions.setTouchMode(true)} pressed={r.nudgeButtons}>
                  <Hand className="size-5" />
                </SmallButton>
              </div>
              <VoiceOrb
                activity={r.activity}
                level={r.level}
                listen={r.listenState}
                onTap={r.activity === "speaking" ? r.actions.skipSpeech : r.actions.finishTurn}
              />
              <div className="flex justify-end">
                <AnimatePresence>
                  {(waiting || r.listenState.state === "hearing") && r.activity === "listening" && (
                    <m.button
                      type="button"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={r.actions.finishTurn}
                      className="flex min-h-[56px] items-center gap-1.5 rounded-full bg-white px-4 text-[19px] font-bold text-ink"
                    >
                      <Check className="size-5" aria-hidden="true" /> {ui("done", lang)}
                    </m.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <BigButton tone="info" icon={Phone} size="md" onClick={() => r.actions.dial("1930")}>
                1930
              </BigButton>
              {inCall ? (
                <BigButton tone="danger" icon={PhoneOff} size="md" onClick={r.actions.disconnect}>
                  {ui("disconnect", lang)}
                </BigButton>
              ) : (
                <BigButton tone="glass" icon={Pause} size="md" onClick={r.actions.goHome}>
                  {ui("backHome", lang)}
                </BigButton>
              )}
            </div>
          </>
        )}
      </div>

      {/* Sheets inside the phone */}
      <PhoneSheet open={r.showLanguage} title={ui("language", lang)} onClose={() => r.actions.changeLanguage(lang)}>
        <LanguageGrid current={lang} onPick={r.actions.changeLanguage} />
      </PhoneSheet>
      <PhoneSheet open={r.touchMode && !r.verdict} title={ui("touchTitle", lang)} onClose={() => r.actions.setTouchMode(false)}>
        <TouchMode lang={lang} onDone={(a) => void r.actions.submitAnswers(a)} speak={speakTouch} />
      </PhoneSheet>
      <PhoneSheet open={more} title={ui("moreChoices", lang)} onClose={() => setMore(false)}>
        <div className="grid gap-2.5 pb-2">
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
          <div className="grid grid-cols-2 gap-2.5">
            <BigButton tone="glass" icon={Repeat} size="md" disabled={busy} onClick={() => { setMore(false); void r.actions.runTurn("repeat"); }}>
              {ui("repeat", lang)}
            </BigButton>
            <BigButton tone="glass" icon={Turtle} size="md" disabled={busy} onClick={() => { setMore(false); void r.actions.runTurn("slower"); }}>
              {ui("slower", lang)}
            </BigButton>
          </div>
        </div>
      </PhoneSheet>
      <PhoneSheet open={r.confirmReturn} title={ui("confirmReturn", lang)} role="alertdialog">
        <div className="grid grid-cols-2 gap-2.5 pb-2">
          <BigButton tone="danger" icon={PhoneOff} onClick={r.actions.disconnect}>{ui("disconnect", lang)}</BigButton>
          <BigButton tone="glass" onClick={() => r.actions.returnToCall(true)}>{ui("yesReturn", lang)}</BigButton>
          <BigButton tone="glass" size="md" className="col-span-2" onClick={r.actions.cancelReturn}>{ui("close", lang)}</BigButton>
        </div>
      </PhoneSheet>
    </m.div>
  );
}
