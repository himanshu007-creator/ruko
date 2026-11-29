"use client";

import { useEffect, useRef, useState } from "react";
import { TOUCH_QUESTIONS } from "@/lib/dialog/manager";
import { t } from "@/lib/dialog/templates";
import { LANGUAGE_NAMES, ui } from "@/lib/i18n";
import { SIGNAL_WORDS } from "@/lib/risk/playbooks";
import { LANGS, type Lang, type Signals } from "@/lib/types";
import type { Caption, Verdict } from "@/client/useRuko";
import { Icon, type IconName } from "./Icon";

export function BigButton({
  children, onClick, tone = "neutral", icon, className = "", size = "lg", ariaLabel,
}: {
  children: React.ReactNode;
  onClick: () => void;
  tone?: "danger" | "neutral" | "outline" | "info";
  icon?: IconName;
  className?: string;
  size?: "md" | "lg";
  ariaLabel?: string;
}) {
  const tones = {
    danger: "bg-risk-high text-black font-bold",
    neutral: "bg-foreground text-background font-semibold",
    outline: "border-2 border-border text-foreground font-semibold",
    info: "bg-risk-low text-black font-semibold",
  } as const;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`flex items-center justify-center gap-2 rounded-2xl px-4 text-[20px] leading-tight ${
        size === "lg" ? "min-h-[72px]" : "min-h-[56px]"
      } ${tones[tone]} ${className}`}
    >
      {icon && <Icon name={icon} size={26} />}
      <span>{children}</span>
    </button>
  );
}

/** Large captions for every sentence. Polite live region for screen readers. */
export function Captions({ captions, interim, lang }: { captions: Caption[]; interim: string; lang: Lang }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [captions.length, interim]);
  const label = (who: Caption["who"]) =>
    who === "ruko" ? "Ruko" : who === "elder" ? (lang === "hi-IN" ? "आप" : "You") : who === "caller" ? "Caller" : "Info";
  return (
    <div aria-live="polite" aria-relevant="additions" className="flex flex-col gap-3">
      {captions
        .filter((c) => c.who !== "caller")
        .map((c) => (
          <p
            key={c.id}
            className={`rounded-2xl px-4 py-3 text-[24px] leading-snug ${
              c.who === "ruko"
                ? "bg-surface"
                : c.who === "elder"
                  ? "ml-6 border-2 border-border"
                  : "border-l-4 border-risk-low bg-risk-low-bg text-[20px]"
            }`}
          >
            <span className="mb-1 block text-[20px] font-bold text-muted">{label(c.who)}</span>
            {c.text}
          </p>
        ))}
      {interim && (
        <p className="ml-6 rounded-2xl border-2 border-dashed border-border px-4 py-3 text-[24px] italic text-muted">{interim}</p>
      )}
      <div ref={end} />
    </div>
  );
}

const VERDICT_STYLE = {
  HIGH: { color: "text-risk-high", bg: "bg-risk-high-bg", border: "border-risk-high", icon: "shieldAlert" as const, key: "verdictHigh" as const },
  MEDIUM: { color: "text-risk-medium", bg: "bg-risk-medium-bg", border: "border-risk-medium", icon: "shieldAlert" as const, key: "verdictMedium" as const },
  LOW: { color: "text-risk-low", bg: "bg-risk-low-bg", border: "border-risk-low", icon: "shield" as const, key: "verdictLow" as const },
};

/** Colour + icon + word + one fact. Assertive live region. */
export function VerdictCard({ verdict, lang }: { verdict: Verdict; lang: Lang }) {
  const s = VERDICT_STYLE[verdict.risk];
  const words = verdict.firedSignals.filter((k) => SIGNAL_WORDS[k]).slice(0, 3);
  return (
    <section
      role="alert"
      aria-live="assertive"
      className={`rounded-2xl border-4 ${s.border} ${s.bg} p-3 ${verdict.risk === "HIGH" ? "animate-shake" : ""}`}
    >
      <div className={`flex items-center gap-3 ${s.color}`}>
        <Icon name={s.icon} size={40} />
        <h2 className="text-[30px] font-extrabold leading-tight">{ui(s.key, lang)}</h2>
      </div>
      {verdict.risk !== "LOW" && <p className="mt-1 text-[20px] font-semibold leading-snug">{verdict.fact}</p>}
      {words.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="What Ruko noticed">
          {words.map((k) => (
            <li key={k} className="rounded-full border-2 border-border px-2.5 py-0.5 text-[18px]">
              {lang === "hi-IN" ? SIGNAL_WORDS[k].hi : SIGNAL_WORDS[k].en}
            </li>
          ))}
        </ul>
      )}
    </section>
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
    <div className="grid grid-cols-2 gap-3">
      <BigButton tone="danger" icon="phoneOff" onClick={onDisconnect}>
        {disconnectLabel ?? ui("disconnect", lang)}
      </BigButton>
      {canReturn ? (
        <BigButton tone="outline" icon="phone" onClick={onReturn}>
          {ui("returnToCall", lang)}
        </BigButton>
      ) : (
        <div />
      )}
      <BigButton tone="outline" icon="users" onClick={onFamily} size="md">
        {ui("callFamily", lang, { family: familyName || "family" })}
      </BigButton>
      <BigButton tone="info" icon="phone" onClick={on1930} size="md">
        {ui("call1930", lang)}
      </BigButton>
      <BigButton tone="outline" icon="bank" onClick={onPaid} size="md" className="col-span-2">
        {ui("alreadyPaid", lang)}
      </BigButton>
    </div>
  );
}

/** Flow E: five yes/no questions, one on each screen, spoken and shown. */
export function TouchMode({
  lang, onDone, speak,
}: {
  lang: Lang;
  onDone: (answers: Partial<Signals>) => void;
  speak?: (text: string) => void;
}) {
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
    <section aria-labelledby="touch-title" className="rounded-2xl border-2 border-border p-4">
      <h2 id="touch-title" className="flex items-center gap-2 text-[20px] font-bold text-muted">
        <Icon name="hand" /> {ui("touchTitle", lang)} · {i + 1}/{TOUCH_QUESTIONS.length}
      </h2>
      <p className="my-4 text-[26px] font-semibold leading-snug">{text}</p>
      <div className="grid grid-cols-3 gap-3">
        <BigButton tone="neutral" onClick={() => pick("yes")}>{ui("yes", lang)}</BigButton>
        <BigButton tone="outline" onClick={() => pick("no")}>{ui("no", lang)}</BigButton>
        <BigButton tone="outline" onClick={() => pick("skip")}>{ui("notSure", lang)}</BigButton>
      </div>
    </section>
  );
}

export function LanguagePicker({ current, onPick, onClose }: { current: Lang; onPick: (l: Lang) => void; onClose?: () => void }) {
  return (
    <section aria-label="Choose language" className="rounded-2xl border-2 border-border p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[22px] font-bold">
          <Icon name="globe" /> {ui("language", current)}
        </h2>
        {onClose && (
          <button type="button" onClick={onClose} className="min-h-12 rounded-xl px-3 text-[20px] underline">
            {ui("close", current)}
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {LANGS.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => onPick(l)}
            aria-pressed={l === current}
            className={`min-h-[56px] rounded-xl border-2 px-3 text-[22px] ${
              l === current ? "border-foreground bg-foreground text-background font-bold" : "border-border"
            }`}
          >
            {LANGUAGE_NAMES[l].native}
          </button>
        ))}
      </div>
    </section>
  );
}

export function TypeBox({ lang, onSend, disabled }: { lang: Lang; onSend: (text: string) => void; disabled?: boolean }) {
  const [text, setText] = useState("");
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
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={ui("typeHere", lang)}
        disabled={disabled}
        className="min-h-[56px] min-w-0 flex-1 rounded-xl border-2 border-border bg-transparent px-3 text-[20px] placeholder:text-muted"
      />
      <button
        type="submit"
        disabled={disabled}
        className="flex min-h-[56px] min-w-[56px] items-center justify-center gap-1 rounded-xl bg-foreground px-3 text-[20px] font-semibold text-background disabled:opacity-60"
      >
        <Icon name="send" />
        <span className="sr-only sm:not-sr-only">{ui("send", lang)}</span>
      </button>
    </form>
  );
}

export function ActivityIndicator({ activity, level, lang }: { activity: string; level: number; lang: Lang }) {
  if (activity === "thinking") {
    return (
      <div className="flex items-center gap-3 text-[20px] text-muted" role="status">
        <span className="flex gap-1" aria-hidden="true">
          {[0, 1, 2].map((d) => (
            <span key={d} className="animate-dot inline-block h-3 w-3 rounded-full bg-foreground" style={{ animationDelay: `${d * 0.15}s` }} />
          ))}
        </span>
        {ui("thinking", lang)}
      </div>
    );
  }
  if (activity === "listening") {
    return (
      <div className="flex items-center gap-3 text-[20px]" role="status">
        <span className="relative flex h-12 w-12 items-center justify-center" aria-hidden="true">
          <span className="animate-ring absolute inset-0 rounded-full border-4 border-risk-low" />
          <span
            className="absolute inset-1 rounded-full bg-risk-low-bg transition-transform"
            style={{ transform: `scale(${0.7 + level * 0.5})` }}
          />
          <Icon name="mic" className="relative text-risk-low" />
        </span>
        {ui("listening", lang)}
      </div>
    );
  }
  if (activity === "speaking") {
    return (
      <div className="flex items-center gap-3 text-[20px] text-muted" role="status">
        <Icon name="repeat" /> {ui("speaking", lang)}
      </div>
    );
  }
  return null;
}
