"use client";

import { useEffect, useState } from "react";
import { CallerPanel } from "@/components/CallerPanel";
import { FamilyPanel } from "@/components/FamilyPanel";
import { Icon } from "@/components/Icon";
import { Phone } from "@/components/Phone";
import { Settings } from "@/components/Settings";
import { DEFAULT_PROFILE, useRuko, type Capabilities, type Profile } from "@/client/useRuko";

const PROFILE_KEY = "ruko.profile";

function Badge({ ok, label, value }: { ok: boolean; label: string; value: string }) {
  return (
    <li className={`rounded-full border-2 px-3 py-1 text-[16px] ${ok ? "border-risk-low" : "border-border"}`}>
      <span className="font-bold">{label}:</span> {value}
    </li>
  );
}

function CapabilityBadges({ caps }: { caps: Capabilities | null }) {
  if (!caps) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Which features have keys">
      <Badge ok={caps.stt === "sarvam"} label="Listen" value={caps.stt === "sarvam" ? "Sarvam Saaras" : "Browser speech (SARVAM_API_KEY not set)"} />
      <Badge ok={caps.tts === "sarvam"} label="Speak" value={caps.tts === "sarvam" ? "Sarvam Bulbul" : "Browser voice"} />
      <Badge ok={caps.llm === "llm"} label="Facts" value={caps.llm === "llm" ? `LLM (${caps.llmModel})` : "Keyword rules (LLM key not set)"} />
      <Badge ok={caps.telegram} label="Alert" value={caps.telegram ? "Telegram" : "Preview (Telegram key not set)"} />
    </ul>
  );
}

export default function Home() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const r = useRuko(profile);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from localStorage after mount
      if (saved) setProfile({ ...DEFAULT_PROFILE, ...(JSON.parse(saved) as Partial<Profile>) });
    } catch {
      /* ignore a broken profile */
    }
  }, []);

  const save = (p: Profile) => {
    setProfile(p);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  };

  return (
    <main className="mx-auto w-full max-w-[1500px] flex-1 p-4 sm:p-6">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-[36px] font-extrabold leading-none">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white dark:text-black">
              <Icon name="pause" size={30} />
            </span>
            Ruko
          </h1>
          <p className="mt-2 max-w-[60ch] text-[20px] text-muted">
            A “stop” button inside every phone call. Touch it, the caller waits on hold, you say what they said, and
            Ruko answers in your language with fixed rules, not a guess.
          </p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex min-h-12 items-center gap-2 rounded-2xl border-2 border-border px-4 text-[18px] font-semibold"
          >
            <Icon name="settings" /> Setup: {profile.elderName} · {profile.familyName}
          </button>
          <CapabilityBadges caps={r.caps} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(280px,1fr)_auto_minmax(280px,1fr)]">
        <div className="order-2 lg:order-1">
          <CallerPanel r={r} />
          <HowTo />
        </div>
        <div className="order-1 lg:order-2">
          <Phone r={r} profile={profile} onLang={(lang) => save({ ...profile, lang })} />
        </div>
        <div className="order-3">
          <FamilyPanel alerts={r.alerts} familyName={profile.familyName} caps={r.caps} />
          <Privacy />
        </div>
      </div>

      {settingsOpen && (
        <Settings
          profile={profile}
          onClose={() => setSettingsOpen(false)}
          onSave={(p) => {
            save(p);
            setSettingsOpen(false);
          }}
        />
      )}
    </main>
  );
}

function HowTo() {
  return (
    <section className="mt-4 rounded-3xl bg-surface p-5 text-[18px] leading-relaxed">
      <h2 className="mb-2 text-[20px] font-bold">Try it in 60 seconds</h2>
      <ol className="list-decimal space-y-1 pl-6">
        <li>Touch “Call the elder as a scammer”, then “Answer” on the phone.</li>
        <li>Say two or three caller lines.</li>
        <li>Touch the red RUKO button. The caller hears a short hold message.</li>
        <li>
          Tell Ruko what happened, by voice (Chrome) or by typing, e.g. <em>“Ye CBI wala bol raha hai, mera Aadhaar case mein
          hai, paise maang raha hai.”</em>
        </li>
        <li>Hear the verdict. See the family alert on the right.</li>
      </ol>
    </section>
  );
}

function Privacy() {
  return (
    <section className="mt-4 rounded-3xl bg-surface p-5 text-[18px] leading-relaxed">
      <h2 className="mb-2 text-[20px] font-bold">What Ruko never does</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>It never records the caller. It listens only while the call is on hold.</li>
        <li>It stores no audio and no transcript.</li>
        <li>It never says a call is “safe”. The lowest verdict is “no known scam pattern”.</li>
        <li>It never asks for an OTP, a PIN or an Aadhaar number.</li>
        <li>It never disconnects without your touch or your word.</li>
      </ul>
    </section>
  );
}
