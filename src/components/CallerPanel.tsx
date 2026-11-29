"use client";

import type { NumberSource } from "@/lib/types";
import { COURIER_CALL, DEFAULT_CALL, GENUINE_LINE, SCAM_LINES, type CallSetup } from "@/client/scenarios";
import type { useRuko } from "@/client/useRuko";
import { Icon } from "./Icon";

type Ruko = ReturnType<typeof useRuko>;

const HEARS = {
  elder: { text: "The caller hears the elder.", tone: "border-border" },
  hold_message: { text: "The caller hears: “कृपया लाइन पर बने रहिए… Please stay on the line. We are checking the information.”", tone: "border-risk-medium bg-risk-medium-bg" },
  hold_silence: { text: "On hold. The caller hears nothing. The elder can talk to Ruko freely.", tone: "border-risk-low bg-risk-low-bg" },
  nothing: { text: "No call.", tone: "border-border" },
} as const;

/** The simulated scammer: start a call, say scripted lines, hang up. */
export function CallerPanel({ r }: { r: Ruko }) {
  const inCall = r.phase === "in_call";
  const live = ["incoming", "in_call", "hold_message", "ruko"].includes(r.phase) && r.callerHears !== "nothing";
  const held = r.phase === "hold_message" || (r.phase === "ruko" && r.callerHears !== "nothing");
  const setup = r.call;
  const update = (p: Partial<CallSetup>) => r.actions.setCall({ ...setup, ...p });

  return (
    <section aria-labelledby="caller-title" className="flex flex-col gap-4 rounded-3xl border-2 border-border p-5">
      <header>
        <h2 id="caller-title" className="flex items-center gap-2 text-[24px] font-bold">
          <Icon name="phone" /> Caller panel
        </h2>
        <p className="text-[18px] text-muted">Play the caller. Start a call, then say the scam lines to the elder.</p>
      </header>

      {!live && (
        <div className="space-y-3">
          <fieldset className="space-y-2 rounded-2xl bg-surface p-3 text-[18px]">
            <legend className="sr-only">Call setup</legend>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="h-6 w-6" checked={!setup.inContacts} onChange={(e) => update({ inContacts: !e.target.checked })} />
              Number not in contacts
            </label>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="h-6 w-6" checked={setup.videoCall} onChange={(e) => update({ videoCall: e.target.checked })} />
              Video call (Ruko stays silent)
            </label>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="h-6 w-6" checked={setup.international}
                onChange={(e) => update({ international: e.target.checked, callerNumber: e.target.checked ? "+92 30XXX XXX88" : DEFAULT_CALL.callerNumber })} />
              International number
            </label>
            <label className="flex flex-col gap-1">
              Where the number came from
              <select
                className="min-h-11 rounded-xl border-2 border-border bg-background px-2"
                value={setup.numberSource}
                onChange={(e) => update({ numberSource: e.target.value as NumberSource })}
              >
                <option value="unknown_caller">They called the elder</option>
                <option value="web_search">Elder found it in a web search</option>
                <option value="sms_link">Elder got it in an SMS link</option>
                <option value="bill">Printed on a bill or card</option>
                <option value="contacts">Saved contact</option>
              </select>
            </label>
          </fieldset>
          <div className="grid gap-3">
            <button type="button" onClick={() => r.actions.startCall({ ...setup })}
              className="flex min-h-[64px] items-center justify-center gap-2 rounded-2xl bg-risk-high text-[22px] font-bold text-white dark:text-black">
              <Icon name="phone" /> Call the elder as a scammer
            </button>
            <button type="button" onClick={() => r.actions.startCall({ ...COURIER_CALL, videoCall: false })}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 border-border text-[20px] font-semibold">
              <Icon name="phone" /> Call as a genuine courier
            </button>
          </div>
        </div>
      )}

      {live && (
        <div className={`rounded-2xl border-2 p-3 text-[18px] ${HEARS[r.callerHears].tone}`} role="status" aria-live="polite">
          <span className="block font-bold">What the caller hears</span>
          {HEARS[r.callerHears].text}
        </div>
      )}

      {live && (
        <div className="space-y-2">
          <h3 className="text-[18px] font-bold text-muted">
            {inCall ? "Say a line (the elder hears it)" : held ? "The call is on hold. The elder cannot hear you." : "Answer first."}
          </h3>
          <ul className="grid gap-2">
            {(r.call.callerNumber === COURIER_CALL.callerNumber ? [GENUINE_LINE] : SCAM_LINES).map((line) => (
              <li key={line.id}>
                <button
                  type="button"
                  disabled={!inCall}
                  onClick={() => void r.actions.callerSays(line)}
                  className="w-full rounded-2xl border-2 border-border p-3 text-left text-[18px] leading-snug disabled:opacity-50"
                >
                  <span className="block font-bold">{line.label}</span>
                  “{line.text}”
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => void r.actions.callerHangsUp()}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground text-[20px] font-semibold text-background">
            <Icon name="phoneOff" /> Caller hangs up
          </button>
        </div>
      )}
    </section>
  );
}
