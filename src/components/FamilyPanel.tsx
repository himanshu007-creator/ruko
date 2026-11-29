"use client";

import { istTime } from "@/lib/alert";
import type { AlertMessage, Capabilities } from "@/client/useRuko";
import { Icon } from "./Icon";

const STATUS: Record<AlertMessage["status"], string> = {
  sending: "Sending…",
  sent: "Sent to Telegram",
  key_not_set: "Telegram key not set: preview only",
  failed: "Could not send. Ruko shows a big “Call family” button.",
  queued: "No internet: will send when online",
  limit: "Alert limit reached for this call",
};

/** The family contact's phone: the Telegram alert in Hindi and English. */
export function FamilyPanel({ alerts, familyName, caps }: { alerts: AlertMessage[]; familyName: string; caps: Capabilities | null }) {
  return (
    <section aria-labelledby="family-title" className="flex flex-col gap-4 rounded-3xl border-2 border-border p-5">
      <header>
        <h2 id="family-title" className="flex items-center gap-2 text-[24px] font-bold">
          <Icon name="users" /> {familyName || "Family"}&apos;s phone
        </h2>
        <p className="text-[18px] text-muted">
          Telegram alert{" "}
          {caps?.telegram ? (
            <span className="font-semibold">(bot connected)</span>
          ) : (
            <span className="font-semibold">(TELEGRAM_BOT_TOKEN not set — preview here)</span>
          )}
        </p>
      </header>

      <div className="flex min-h-[200px] flex-col gap-3 rounded-2xl bg-surface p-3" aria-live="polite">
        {alerts.length === 0 && (
          <p className="m-auto max-w-[28ch] text-center text-[18px] text-muted">
            No alerts yet. When Ruko finds a scam, {familyName || "the family"} gets a message here.
          </p>
        )}
        {alerts.map((a) => (
          <article key={a.id} className="rounded-2xl rounded-tl-sm border-2 border-border bg-background p-3">
            <p className="mb-2 text-[16px] font-bold text-muted">Ruko Alert Bot · {istTime(new Date(a.at))} IST</p>
            <pre className="whitespace-pre-wrap font-sans text-[18px] leading-snug">{a.text}</pre>
            <p className={`mt-2 text-[16px] font-semibold ${a.status === "sent" ? "text-risk-low" : a.status === "failed" ? "text-risk-high" : "text-muted"}`}>
              {STATUS[a.status]}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
