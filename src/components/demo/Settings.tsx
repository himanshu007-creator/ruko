"use client";

import { useState } from "react";
import type { Profile } from "@/client/useRuko";
import { Switch } from "@/components/ui/switch";
import { BigButton, LanguageGrid } from "./parts";

/** Setup by the family (Flow A, simplified). Saved in this browser only. */
export function SettingsForm({ profile, onSave }: { profile: Profile; onSave: (p: Profile) => void }) {
  const [p, setP] = useState(profile);
  const field = (key: "elderName" | "familyName" | "familyPhone" | "bankPhone", label: string, type = "text") => (
    <label className="flex flex-col gap-1.5 text-[16px] font-semibold">
      {label}
      <input
        type={type}
        value={p[key]}
        onChange={(e) => setP({ ...p, [key]: e.target.value })}
        className="glass min-h-[52px] rounded-2xl px-4 text-[18px] font-normal text-foreground"
      />
    </label>
  );
  return (
    <form
      className="space-y-4 pb-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(p);
      }}
    >
      {field("elderName", "Elder's name")}
      {field("familyName", "Family contact's name")}
      {field("familyPhone", "Family contact's phone", "tel")}
      {field("bankPhone", "Bank helpline (back of the debit card)", "tel")}
      <label className="flex min-h-12 items-center justify-between gap-3 text-[16px]">
        Alert {p.familyName || "the family"} automatically on a scam
        <Switch checked={p.autoAlert} onCheckedChange={(v) => setP({ ...p, autoAlert: v })} />
      </label>
      <LanguageGrid current={p.lang} onPick={(lang) => setP({ ...p, lang })} />
      <p className="text-[14px] text-muted-foreground">Saved in this browser only. Ruko stores no audio and no transcript.</p>
      <button type="submit" className="sr-only">Save</button>
      <BigButton tone="neutral" className="w-full" onClick={() => onSave(p)}>
        Save
      </BigButton>
    </form>
  );
}
