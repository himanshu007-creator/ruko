"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { istTime } from "@/lib/alert";
import type { AlertMessage } from "@/client/useRuko";
import { LogoMark } from "@/components/brand/Logo";
import { Lottie } from "@/components/motion/Lottie";
import { cn } from "@/lib/utils";

const STATUS: Record<AlertMessage["status"], string> = {
  sending: "Sending…",
  sent: "Delivered on Telegram",
  key_not_set: "Telegram key not set · preview",
  failed: "Could not send · Ruko shows “Call family”",
  queued: "Offline · will send when online",
  limit: "Alert limit reached for this call",
};

/** The family's chat with the Ruko alert bot: the Hindi + English message. */
export function FamilyChat({ alerts, familyName }: { alerts: AlertMessage[]; familyName: string }) {
  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      {alerts.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
          <BellRing className="size-8 opacity-60" aria-hidden="true" />
          <p className="max-w-[24ch] text-[15px]">When Ruko finds a scam, {familyName || "the family"} gets a message here.</p>
        </div>
      )}
      <AnimatePresence initial={false}>
        {alerts.map((a) => (
          <m.article
            key={a.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="rounded-2xl rounded-tl-sm bg-white p-3 text-ink shadow-sm"
          >
            <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold text-[#6E56CF]">
              <LogoMark className="size-4" /> Ruko Alert · {istTime(new Date(a.at))} IST
            </p>
            <pre className="font-sans text-[14px] leading-snug whitespace-pre-wrap">{a.text}</pre>
            <p className={cn("mt-2 flex items-center gap-1.5 text-[12px] font-semibold", a.status === "failed" ? "text-[#b42318]" : "text-[#57516a]")}>
              {a.status === "sent" || a.status === "key_not_set" ? <Lottie src="/lottie/sent.json" loop={false} className="size-5" /> : null}
              {STATUS[a.status]}
            </p>
          </m.article>
        ))}
      </AnimatePresence>
    </div>
  );
}

/**
 * Mobile: the newest alert drops in from the top, like a notification on the family's phone.
 * Touch it to open the full message.
 */
export function FamilyNotification({ alerts, familyName, onOpen }: { alerts: AlertMessage[]; familyName: string; onOpen: () => void }) {
  const latest = alerts.at(-1);
  const [hidden, setHidden] = useState<number | null>(null);
  const latestId = latest?.id;
  useEffect(() => {
    if (latestId === undefined) return;
    const id = setTimeout(() => setHidden(latestId), 7000);
    return () => clearTimeout(id);
  }, [latestId]);
  const hide = () => latest && setHidden(latest.id);

  return (
    <AnimatePresence>
      {latest && hidden !== latest.id && (
        <m.button
          type="button"
          onClick={() => {
            hide();
            onOpen();
          }}
          initial={{ y: -120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          onDragEnd={(_, i) => {
            if (i.offset.y < -30) hide();
          }}
          className="absolute inset-x-3 top-[max(env(safe-area-inset-top),10px)] z-[60] flex items-center gap-3 rounded-3xl bg-white/95 p-3 text-left text-ink shadow-2xl backdrop-blur lg:hidden"
        >
          <LogoMark className="size-10 shrink-0" />
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[#57516a]">{familyName || "Family"}&apos;s phone · Ruko Alert</span>
            <span className="line-clamp-2 block text-[15px] font-semibold leading-snug">{latest.text.split("\n").slice(0, 2).join(" · ")}</span>
          </span>
        </m.button>
      )}
    </AnimatePresence>
  );
}
