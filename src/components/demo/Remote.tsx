"use client";

import { AnimatePresence, m } from "motion/react";
import { Ear, EarOff, Package, PhoneIncoming, PhoneOff, Radio } from "lucide-react";
import type { NumberSource } from "@/lib/types";
import { COURIER_CALL, DEFAULT_CALL, GENUINE_LINE, SCAM_LINES, SCAM_SCRIPT, type CallSetup } from "@/client/scenarios";
import type { Capabilities } from "@/client/useRuko";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { Ruko } from "./screens";

const HEARS = {
  elder: { Icon: Ear, text: "The elder's voice", tone: "text-foreground" },
  hold_message: { Icon: Radio, text: "“Please stay on the line. We are checking the information.”", tone: "text-amber" },
  hold_silence: { Icon: EarOff, text: "Silence. The call is on hold, so the elder can talk to Ruko freely.", tone: "text-[#9bbcff]" },
  nothing: { Icon: EarOff, text: "No call", tone: "text-muted-foreground" },
} as const;

const SOURCES: { value: NumberSource; label: string }[] = [
  { value: "unknown_caller", label: "They called" },
  { value: "web_search", label: "Web search" },
  { value: "sms_link", label: "SMS link" },
  { value: "bill", label: "On a bill" },
];

/** The scammer's remote: start a call, play lines, hang up. On mobile it lives in a drawer. */
export function Remote({ r, onStarted }: { r: Ruko; onStarted?: () => void }) {
  const inCall = r.phase === "in_call";
  const live = ["incoming", "in_call", "hold_message", "ruko"].includes(r.phase) && r.callerHears !== "nothing";
  const setup = r.call;
  const update = (p: Partial<CallSetup>) => r.actions.setCall({ ...setup, ...p });
  const courier = setup.callerNumber === COURIER_CALL.callerNumber;
  const hears = HEARS[r.callerHears];

  return (
    <div className="flex flex-col gap-4">
      <AnimatePresence mode="wait" initial={false}>
        {!live ? (
          <m.div key="setup" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex flex-col gap-3">
            <m.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                r.actions.startCall({ ...setup, callerNumber: setup.international ? "+92 30XXX XXX88" : DEFAULT_CALL.callerNumber }, SCAM_SCRIPT);
                onStarted?.();
              }}
              className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-gradient-to-br from-[#ff6b70] to-[#d8303a] px-4 text-left text-white shadow-[0_14px_30px_-14px_rgb(229_56_63/0.9)]"
            >
              <PhoneIncoming className="size-6 shrink-0" aria-hidden="true" />
              <span>
                <span className="block text-[18px] font-bold">Call as a fake CBI officer</span>
                <span className="block text-[14px] opacity-90">4 lines play by themselves</span>
              </span>
            </m.button>
            <m.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                r.actions.startCall({ ...COURIER_CALL, videoCall: false }, [GENUINE_LINE]);
                onStarted?.();
              }}
              className="glass flex min-h-[56px] items-center gap-3 rounded-2xl px-4 text-left"
            >
              <Package className="size-6 shrink-0" aria-hidden="true" />
              <span className="text-[17px] font-semibold">Call as a genuine courier</span>
            </m.button>

            <fieldset className="glass space-y-1 rounded-2xl p-3">
              <legend className="sr-only">Call setup</legend>
              {(
                [
                  ["Number not in contacts", !setup.inContacts, (v: boolean) => update({ inContacts: !v })],
                  ["International number", setup.international, (v: boolean) => update({ international: v })],
                  ["Video call (Ruko stays silent)", setup.videoCall, (v: boolean) => update({ videoCall: v })],
                ] as const
              ).map(([label, checked, set]) => (
                <label key={label} className="flex min-h-11 items-center justify-between gap-3 text-[16px]">
                  {label}
                  <Switch checked={checked} onCheckedChange={set} />
                </label>
              ))}
              <div className="pt-2">
                <p className="mb-2 text-[14px] text-muted-foreground">Where the number came from</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SOURCES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => update({ numberSource: s.value })}
                      aria-pressed={setup.numberSource === s.value}
                      className={cn(
                        "min-h-10 rounded-xl px-2 text-[14px]",
                        setup.numberSource === s.value ? "bg-white font-semibold text-ink" : "bg-white/8 ring-1 ring-white/10",
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </fieldset>
          </m.div>
        ) : (
          <m.div key="live" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex flex-col gap-3">
            <div className="glass rounded-2xl p-3" role="status" aria-live="polite">
              <p className="text-[13px] font-bold uppercase tracking-widest text-muted-foreground">What the caller hears</p>
              <AnimatePresence mode="wait">
                <m.p
                  key={r.callerHears}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  className={cn("mt-1.5 flex items-start gap-2 text-[16px] leading-snug", hears.tone)}
                >
                  <hears.Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                  {hears.text}
                </m.p>
              </AnimatePresence>
            </div>
            <p className="text-[14px] text-muted-foreground">
              {inCall ? "Say a line (the elder hears it):" : r.phase === "incoming" ? "Waiting for the elder to answer…" : "On hold. The elder cannot hear you."}
            </p>
            <ul className="grid gap-1.5">
              {(courier ? [GENUINE_LINE] : SCAM_LINES).map((line) => (
                <li key={line.id}>
                  <button
                    type="button"
                    disabled={!inCall}
                    onClick={() => void r.actions.callerSays(line)}
                    className={cn(
                      "w-full rounded-xl px-3 py-2 text-left text-[15px] leading-snug ring-1 ring-white/10 transition disabled:opacity-40",
                      r.callerLine?.id === line.id ? "bg-white text-ink" : "bg-white/5 hover:bg-white/10",
                    )}
                  >
                    <span className="block font-semibold">{line.label}</span>
                    <span className="line-clamp-2 opacity-80">“{line.text}”</span>
                  </button>
                </li>
              ))}
            </ul>
            <m.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => void r.actions.callerHangsUp()}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-white text-[17px] font-semibold text-ink"
            >
              <PhoneOff className="size-5" aria-hidden="true" /> Caller hangs up
            </m.button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** What powers this demo: browser fallbacks, or keys set on the server. Never shows a key. */
export function CapabilityChips({ caps }: { caps: Capabilities | null }) {
  const items: [string, string, boolean][] = caps
    ? [
        ["Ears", caps.stt === "sarvam" ? "Sarvam Saaras" : caps.stt === "groq" ? "Groq Whisper + auricle VAD" : "Browser speech", caps.stt !== "browser"],
        ["Facts", caps.llm === "groq" ? `Groq ${caps.llmModel ?? ""}` : caps.llm === "openai-compatible" ? (caps.llmModel ?? "LLM") : "Keyword rules", caps.llm !== "keywords"],
        ["Voice", caps.tts === "sarvam" ? "Sarvam Bulbul" : "Browser voice", caps.tts !== "browser"],
        ["Family alert", caps.telegram ? "Telegram" : "Preview (Telegram key not set)", caps.telegram],
        ["Verdict", "Fixed rules", true],
      ]
    : [];
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="What powers this demo">
      {items.map(([k, v, on]) => (
        <li key={k} className="flex items-center gap-1.5 rounded-full bg-white/6 px-2.5 py-1 text-[13px] ring-1 ring-white/10">
          <span className={cn("size-1.5 rounded-full", on ? "bg-amber" : "bg-white/40")} />
          <span className="text-muted-foreground">{k}</span>
          <span className="font-semibold">{v}</span>
        </li>
      ))}
    </ul>
  );
}
