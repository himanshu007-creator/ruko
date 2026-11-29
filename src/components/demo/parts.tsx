"use client";

import { AnimatePresence, m, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  Ban, Landmark, Mic, Phone, PhoneOff, Send, ShieldAlert, ShieldQuestion, Users, Volume2, X,
} from "lucide-react";
import { TOUCH_QUESTIONS } from "@/lib/dialog/manager";
import { t } from "@/lib/dialog/templates";
import { LANGUAGE_NAMES, ui } from "@/lib/i18n";
import { SIGNAL_WORDS } from "@/lib/risk/playbooks";
import { LANGS, type Lang, type Signals } from "@/lib/types";
import type { Activity, Caption, Verdict } from "@/client/useRuko";
import type { ListenState } from "@/client/turnAssembler";
import { cn } from "@/lib/utils";

type IconType = typeof Phone;

/** Big, friendly buttons: 56–72 px tall, 20 px text, icon + word. */
export function BigButton({
  children, onClick, tone = "neutral", icon: Icon, className, size = "lg", ariaLabel, disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "danger" | "neutral" | "glass" | "info" | "light";
  icon?: IconType;
  className?: string;
  size?: "md" | "lg";
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const tones = {
    danger: "bg-gradient-to-b from-[#ff6b70] to-[#e5383f] text-white shadow-[0_10px_30px_-10px_rgb(229_56_63/0.8)]",
    neutral: "bg-white text-ink",
    light: "bg-white/90 text-ink",
    glass: "glass text-foreground",
    info: "bg-gradient-to-b from-[#a9c4ff] to-[#7aa2ff] text-ink",
  } as const;
  return (
    <m.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "flex items-center justify-center gap-2 rounded-2xl px-4 text-[20px] leading-tight font-semibold disabled:opacity-50",
        size === "lg" ? "min-h-[68px]" : "min-h-[56px]",
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-6 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </m.button>
  );
}

/** Ruko's sentences appear word by word, like someone speaking; the elder's words appear at once. */
function StreamText({ text, stream }: { text: string; stream: boolean }) {
  if (!stream) return <>{text}</>;
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <m.span
          key={i}
          initial={{ opacity: 0, filter: "blur(4px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ delay: Math.min(i * 0.045, 2.5), duration: 0.25 }}
        >
          {w}{" "}
        </m.span>
      ))}
    </>
  );
}

/** Large captions for every sentence. Polite live region for screen readers. */
export function Captions({ captions, interim, lang }: { captions: Caption[]; interim: string; lang: Lang }) {
  const shown = captions.filter((c) => c.who !== "caller");
  const label = (who: Caption["who"]) => (who === "ruko" ? "Ruko" : who === "elder" ? (lang === "hi-IN" ? "आप" : "You") : "Info");
  return (
    <div aria-live="polite" aria-relevant="additions" className="flex flex-col gap-3">
      <AnimatePresence initial={false}>
        {shown.map((c, i) => (
          <m.p
            key={c.id}
            layout="position"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: i < shown.length - 3 ? 0.55 : 1, y: 0, scale: 1 }}
            className={cn(
              "max-w-[92%] rounded-3xl px-4 py-3 text-[22px] leading-snug",
              c.who === "ruko" && "glass rounded-tl-md",
              c.who === "elder" && "ml-auto rounded-tr-md bg-white text-ink",
              c.who === "system" && "mx-auto border border-risk-low/40 bg-risk-low-bg text-[18px]",
            )}
          >
            <span className={cn("mb-0.5 block text-[15px] font-bold uppercase tracking-wide", c.who === "elder" ? "text-ink/60" : "text-muted-foreground")}>
              {label(c.who)}
            </span>
            <StreamText text={c.text} stream={c.who === "ruko" && i === shown.length - 1} />
          </m.p>
        ))}
      </AnimatePresence>
      {interim && (
        <m.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="ml-auto max-w-[92%] rounded-3xl rounded-tr-md border-2 border-dashed border-white/40 px-4 py-3 text-[22px] italic text-foreground/90"
        >
          {interim}
          <span className="ml-1 inline-block h-5 w-1 translate-y-0.5 animate-pulse rounded bg-white/80" />
        </m.p>
      )}
    </div>
  );
}

const ORB = {
  listening: "from-[#7c6cf3] via-[#6e8bff] to-[#9bbcff]",
  hearing: "from-[#9b8cff] via-[#7aa2ff] to-[#c3d4ff]",
  speaking: "from-[#ff6b70] via-[#ff8a5c] to-[#ffc24b]",
  thinking: "from-[#8b7cf6] via-[#ff8a80] to-[#8b7cf6]",
  idle: "from-[#3a3460] via-[#4a4380] to-[#3a3460]",
} as const;

/**
 * The voice orb: breathes with the elder's voice in real time (auricle speech probability or
 * loudness), glows warm while Ruko talks, swirls while Ruko thinks. A ring fills slowly while
 * Ruko waits patiently for the elder to go on. Touch it while Ruko talks to skip.
 */
export function VoiceOrb({
  activity, level, listen, onTap,
}: {
  activity: Activity;
  level: number;
  listen: { state: ListenState; waitMs: number; at: number };
  onTap: () => void;
}) {
  const spring = useSpring(0, { stiffness: 260, damping: 22 });
  useEffect(() => {
    spring.set(activity === "listening" ? level : activity === "speaking" ? 0.35 : 0);
  }, [activity, level, spring]);
  const scale = useTransform(spring, [0, 1], [1, 1.32]);
  const glow = useTransform(spring, [0, 1], [0.35, 0.9]);
  const key = activity === "listening" ? (listen.state === "hearing" ? "hearing" : "listening") : activity;
  const Icon = activity === "speaking" ? Volume2 : Mic;

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={activity === "speaking" ? "Skip Ruko's speech" : "Microphone"}
      className="relative grid size-[112px] shrink-0 place-items-center rounded-full"
    >
      <m.span style={{ scale, opacity: glow }} className={cn("absolute inset-0 rounded-full bg-gradient-to-br blur-xl", ORB[key])} />
      <m.span
        style={{ scale }}
        className={cn(
          "absolute inset-2 rounded-full bg-gradient-to-br shadow-[inset_0_-8px_24px_rgb(0_0_0/0.25),inset_0_8px_20px_rgb(255_255_255/0.35)]",
          ORB[key],
          activity === "thinking" && "animate-spin [animation-duration:2.4s]",
        )}
      />
      <span className="relative grid size-14 place-items-center rounded-full bg-white/20 backdrop-blur-sm">
        {activity === "thinking" ? (
          <span className="flex gap-1" aria-hidden="true">
            {[0, 1, 2].map((d) => (
              <m.span
                key={d}
                className="size-2.5 rounded-full bg-white"
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.15 }}
              />
            ))}
          </span>
        ) : (
          <Icon className="size-7 text-white" aria-hidden="true" />
        )}
      </span>
      {activity === "listening" && listen.state === "waiting" && (
        <svg className="absolute -inset-2 size-[128px] -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
          <circle cx="64" cy="64" r="60" fill="none" stroke="rgb(255 255 255 / 0.15)" strokeWidth="5" />
          <m.circle
            key={listen.at}
            cx="64"
            cy="64"
            r="60"
            fill="none"
            stroke="#ffc24b"
            strokeWidth="5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: listen.waitMs / 1000, ease: "linear" }}
          />
        </svg>
      )}
    </button>
  );
}

export function orbLabel(activity: Activity, listen: ListenState, lang: Lang) {
  if (activity === "speaking") return ui("tapToSkip", lang);
  if (activity === "thinking") return ui("thinking", lang);
  if (activity === "listening") {
    if (listen === "waiting") return ui("takeYourTime", lang);
    if (listen === "hearing") return ui("hearing", lang);
    return ui("speakNow", lang);
  }
  return "";
}

const VERDICT = {
  HIGH: { ring: "from-[#ff5a60] to-[#ff8a5c]", text: "text-risk-high", bg: "bg-risk-high-bg", Icon: ShieldAlert, key: "verdictHigh" as const },
  MEDIUM: { ring: "from-[#fdb022] to-[#ff8a5c]", text: "text-risk-medium", bg: "bg-risk-medium-bg", Icon: ShieldAlert, key: "verdictMedium" as const },
  LOW: { ring: "from-[#9bbcff] to-[#8b7cf6]", text: "text-risk-low", bg: "bg-risk-low-bg", Icon: ShieldQuestion, key: "verdictLow" as const },
};

/** Colour + icon + word + one fact. Never green. Assertive live region. */
export function VerdictCard({ verdict, lang }: { verdict: Verdict; lang: Lang }) {
  const s = VERDICT[verdict.risk];
  const words = verdict.firedSignals.filter((k) => SIGNAL_WORDS[k]).slice(0, 3);
  return (
    <m.section
      role="alert"
      aria-live="assertive"
      initial={{ opacity: 0, y: 24, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1, x: verdict.risk === "HIGH" ? [0, -8, 8, -6, 6, 0] : 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 22, x: { duration: 0.5, delay: 0.25 } }}
      className={cn("rounded-[28px] bg-gradient-to-br p-[2.5px]", s.ring)}
    >
      <div className={cn("rounded-[26px] p-3.5", s.bg)}>
        <div className={cn("flex items-center gap-3", s.text)}>
          <span className="grid size-12 place-items-center rounded-2xl bg-current/15">
            <s.Icon className="size-8" aria-hidden="true" />
          </span>
          <h2 className="font-heading text-[30px] font-extrabold leading-none tracking-tight">{ui(s.key, lang)}</h2>
        </div>
        {verdict.risk !== "LOW" && <p className="mt-2.5 text-[19px] font-semibold leading-snug">{verdict.fact}</p>}
        {words.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="What Ruko noticed">
            {words.map((k, i) => (
              <m.li
                key={k}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.08 }}
                className="rounded-full bg-white/10 px-3 py-1 text-[16px] ring-1 ring-white/20"
              >
                {lang === "hi-IN" ? SIGNAL_WORDS[k].hi : SIGNAL_WORDS[k].en}
              </m.li>
            ))}
          </ul>
        )}
      </div>
    </m.section>
  );
}

/** Disconnect is always red and on the left. Return to call is neutral and on the right. */
export function ChoiceBar({
  lang, familyName, onDisconnect, onReturn, onFamily, on1930, onPaid, canReturn, disconnectLabel,
}: {
  disconnectLabel?: string;
  lang: Lang;
  familyName: string;
  onDisconnect: () => void;
  onReturn: () => void;
  onFamily: () => void;
  on1930: () => void;
  onPaid: () => void;
  canReturn: boolean;
}) {
  return (
    <m.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35 }}
      className="grid grid-cols-2 gap-2.5"
    >
      <BigButton tone="danger" icon={PhoneOff} onClick={onDisconnect} className="min-h-[64px]">
        {disconnectLabel ?? ui("disconnect", lang)}
      </BigButton>
      {canReturn ? (
        <BigButton tone="glass" icon={Phone} onClick={onReturn} className="min-h-[64px]">
          {ui("returnToCall", lang)}
        </BigButton>
      ) : (
        <BigButton tone="info" icon={Phone} onClick={on1930}>
          1930
        </BigButton>
      )}
      <BigButton tone="glass" icon={Users} onClick={onFamily} size="md">
        {ui("callFamily", lang, { family: familyName || ui("family", lang) })}
      </BigButton>
      {canReturn ? (
        <BigButton tone="info" icon={Phone} onClick={on1930} size="md">
          {ui("call1930", lang)}
        </BigButton>
      ) : (
        <BigButton tone="glass" icon={Landmark} onClick={onPaid} size="md">
          {ui("alreadyPaid", lang)}
        </BigButton>
      )}
      {canReturn && (
        <BigButton tone="glass" icon={Landmark} onClick={onPaid} size="md" className="col-span-2">
          {ui("alreadyPaid", lang)}
        </BigButton>
      )}
    </m.div>
  );
}

/** A sheet that slides up inside the phone screen (not over the whole page). */
export function PhoneSheet({
  open, onClose, title, children, role = "dialog",
}: {
  open: boolean;
  onClose?: () => void;
  title: string;
  children: React.ReactNode;
  role?: "dialog" | "alertdialog";
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <m.div
            key="backdrop"
            className="absolute inset-0 z-40 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <m.section
            key="sheet"
            role={role}
            aria-modal="true"
            aria-label={title}
            className="safe-bottom absolute inset-x-0 bottom-0 z-50 max-h-[88%] overflow-y-auto rounded-t-[32px] border-t border-white/10 bg-card px-5 pt-3"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            drag={onClose ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100) onClose?.();
            }}
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/25" aria-hidden="true" />
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-heading text-[24px] font-bold">{title}</h2>
              {onClose && (
                <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full bg-white/10">
                  <X className="size-5" />
                </button>
              )}
            </div>
            {children}
          </m.section>
        </>
      )}
    </AnimatePresence>
  );
}

/** Flow E: five yes/no questions, one on each screen, spoken and shown. */
export function TouchMode({ lang, onDone, speak }: { lang: Lang; onDone: (answers: Partial<Signals>) => void; speak?: (text: string) => void }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Partial<Signals>>({});
  const q = TOUCH_QUESTIONS[i];
  const text = t(q.id, lang);
  useEffect(() => {
    speak?.(text);
  }, [text, speak]);

  const pick = (kind: "yes" | "no" | "skip") => {
    const add: Partial<Signals> = kind === "yes" ? q.yes : kind === "no" ? q.no : {};
    const next = { ...answers, ...add };
    setAnswers(next);
    if (i + 1 >= TOUCH_QUESTIONS.length || (q.id === "T_PAID" && kind === "yes")) onDone(next);
    else setI(i + 1);
  };

  return (
    <div>
      <div className="mb-4 flex gap-1.5" aria-label={`${i + 1} / ${TOUCH_QUESTIONS.length}`}>
        {TOUCH_QUESTIONS.map((_, k) => (
          <span key={k} className={cn("h-1.5 flex-1 rounded-full transition-colors", k <= i ? "bg-amber" : "bg-white/15")} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        <m.p
          key={q.id}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          className="mb-5 min-h-[96px] text-[26px] font-semibold leading-snug"
        >
          {text}
        </m.p>
      </AnimatePresence>
      <div className="grid grid-cols-3 gap-2.5 pb-2">
        <BigButton tone="neutral" onClick={() => pick("yes")}>{ui("yes", lang)}</BigButton>
        <BigButton tone="glass" onClick={() => pick("no")}>{ui("no", lang)}</BigButton>
        <BigButton tone="glass" onClick={() => pick("skip")}>{ui("notSure", lang)}</BigButton>
      </div>
    </div>
  );
}

export function LanguageGrid({ current, onPick }: { current: Lang; onPick: (l: Lang) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 pb-2">
      {LANGS.map((l) => (
        <m.button
          key={l}
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => onPick(l)}
          aria-pressed={l === current}
          className={cn(
            "min-h-[60px] rounded-2xl px-3 text-[22px]",
            l === current ? "bg-white font-bold text-ink" : "glass",
          )}
        >
          {LANGUAGE_NAMES[l].native}
        </m.button>
      ))}
    </div>
  );
}

export function TypeBox({ lang, onSend, disabled, autoFocus }: { lang: Lang; onSend: (text: string) => void; disabled?: boolean; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  // Focus without scrolling the phone screen (autoFocus would jump the layout on mobile).
  useEffect(() => {
    if (autoFocus) input.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onSend(text.trim());
        setText("");
      }}
    >
      <label htmlFor="type-box" className="sr-only">
        {ui("typeHere", lang)}
      </label>
      <input
        id="type-box"
        ref={input}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={ui("typeHere", lang)}
        disabled={disabled}
        enterKeyHint="send"
        className="glass min-h-[56px] min-w-0 flex-1 rounded-2xl px-4 text-[18px] text-foreground placeholder:text-muted-foreground"
      />
      <m.button
        type="submit"
        whileTap={{ scale: 0.92 }}
        disabled={disabled}
        aria-label={ui("send", lang)}
        className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-ink disabled:opacity-60"
      >
        <Send className="size-6" />
      </m.button>
    </form>
  );
}

export function BlockButton({ blocked, onBlock, lang }: { blocked: boolean; onBlock: () => void; lang: Lang }) {
  return (
    <BigButton tone="glass" icon={Ban} size="md" className="w-full" onClick={onBlock} disabled={blocked}>
      {blocked ? ui("blocked", lang) : ui("block", lang)}
    </BigButton>
  );
}

