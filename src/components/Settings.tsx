"use client";

import { useState } from "react";
import type { Profile } from "@/client/useRuko";
import { LanguagePicker } from "./RukoParts";

/** Setup by the family contact (Flow A, simplified). Saved in this browser only. */
export function Settings({ profile, onSave, onClose }: { profile: Profile; onSave: (p: Profile) => void; onClose: () => void }) {
  const [p, setP] = useState(profile);
  const field = (key: "elderName" | "familyName" | "familyPhone" | "bankPhone", label: string, type = "text") => (
    <label className="flex flex-col gap-1 text-[18px] font-semibold">
      {label}
      <input
        type={type}
        value={p[key]}
        onChange={(e) => setP({ ...p, [key]: e.target.value })}
        className="min-h-[52px] rounded-xl border-2 border-border bg-background px-3 text-[20px] font-normal"
      />
    </label>
  );
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="settings-title" className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4">
      <form
        className="my-8 w-full max-w-xl space-y-4 rounded-3xl bg-background p-6"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(p);
        }}
      >
        <h2 id="settings-title" className="text-[28px] font-bold">Setup (by the family)</h2>
        {field("elderName", "Elder's name")}
        {field("familyName", "Family contact's name")}
        {field("familyPhone", "Family contact's phone", "tel")}
        {field("bankPhone", "Bank customer care (back of the debit card, optional)", "tel")}
        <label className="flex min-h-12 items-center gap-3 text-[18px]">
          <input type="checkbox" className="h-6 w-6" checked={p.autoAlert} onChange={(e) => setP({ ...p, autoAlert: e.target.checked })} />
          When Ruko finds a scam, send a message to {p.familyName || "the family"} automatically
        </label>
        <LanguagePicker current={p.lang} onPick={(lang) => setP({ ...p, lang })} />
        <p className="text-[16px] text-muted">The profile stays in this browser. Ruko stores no audio and no transcript.</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="min-h-[56px] rounded-2xl border-2 border-border text-[20px]">Cancel</button>
          <button type="submit" className="min-h-[56px] rounded-2xl bg-foreground text-[20px] font-bold text-background">Save</button>
        </div>
      </form>
    </div>
  );
}
