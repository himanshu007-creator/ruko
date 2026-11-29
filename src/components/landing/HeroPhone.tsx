"use client";

import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { PhoneIncoming, ShieldAlert, Users } from "lucide-react";
import { Lottie } from "@/components/motion/Lottie";
import { Mascot } from "@/components/motion/Mascot";

// The hero: a phone that plays the whole story on a loop.
// Incoming scam call → caller pressure → RUKO → on hold, the elder speaks → verdict + family alert.

const SCENES = ["incoming", "pressure", "hold", "verdict"] as const;
type Scene = (typeof SCENES)[number];
const DURATION: Record<Scene, number> = { incoming: 2200, pressure: 2600, hold: 2800, verdict: 3600 };

export function HeroPhone() {
  const reduce = useReducedMotion();
  const [scene, setScene] = useState<Scene>(reduce ? "verdict" : "incoming");
  useEffect(() => {
    if (reduce) return;
    const id = setTimeout(() => setScene(SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length]), DURATION[scene]);
    return () => clearTimeout(id);
  }, [scene, reduce]);

  return (
    <div className="phone-screen relative mx-auto h-[560px] w-[280px] overflow-hidden rounded-[46px] bg-background shadow-[0_0_0_9px_#17142a,0_0_0_10px_#3a3460,0_50px_100px_-30px_rgb(23_20_42/0.6)]">
      <div className={scene === "verdict" ? "aurora aurora-alert" : "aurora"} aria-hidden="true" />
      <div className="relative mx-auto mt-3 h-6 w-24 rounded-full bg-black" />
      <AnimatePresence mode="popLayout" initial={false}>
        {scene === "incoming" && (
          <m.div key="in" className="absolute inset-0 flex flex-col items-center pt-20 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="text-[13px] text-muted-foreground">Incoming call</p>
            <div className="relative mt-6 grid size-24 place-items-center">
              <span className="absolute inset-0 animate-ring rounded-full border-2 border-white/40" />
              <span className="grid size-20 place-items-center rounded-full bg-[#2a2550] text-3xl">?</span>
            </div>
            <p className="mt-6 text-[22px] font-semibold tabular-nums">+91 98XXX XXX21</p>
            <p className="mt-2 rounded-full bg-risk-medium-bg px-3 py-1 text-[12px] font-semibold text-risk-medium">Not in your contacts</p>
            <m.span
              className="absolute bottom-16 grid size-14 place-items-center rounded-full bg-white text-ink"
              animate={{ x: [-70, 70], opacity: [1, 1, 0] }}
              transition={{ duration: 1.4, delay: 0.6, ease: "easeInOut" }}
            >
              <PhoneIncoming className="size-6" />
            </m.span>
          </m.div>
        )}
        {scene === "pressure" && (
          <m.div key="pr" className="absolute inset-0 flex flex-col items-center px-5 pt-14" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="text-[18px] font-semibold tabular-nums">+91 98XXX XXX21</p>
            <p className="text-[12px] text-muted-foreground">0:42</p>
            {["Main CBI se bol raha hoon.", "Aap digital arrest mein hain.", "Kisi ko mat batana!"].map((t, i) => (
              <m.p
                key={t}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.55 }}
                className="glass mt-3 self-start rounded-2xl rounded-tl-sm px-3 py-2 text-[14px]"
              >
                {t}
              </m.p>
            ))}
            <m.span
              layoutId="hero-ruko"
              className="absolute bottom-14 grid size-28 animate-breathe place-items-center rounded-full bg-gradient-to-b from-[#ff6b70] to-[#d8303a] font-heading text-[24px] font-extrabold text-white"
            >
              RUKO
            </m.span>
            <m.span
              className="absolute bottom-20 size-10 rounded-full border-4 border-white/80"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [0.4, 1.6], opacity: [0, 1, 0] }}
              transition={{ delay: 1.9, duration: 0.6 }}
            />
          </m.div>
        )}
        {scene === "hold" && (
          <m.div key="ho" className="absolute inset-0 flex flex-col items-center px-5 pt-12 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <m.span layoutId="hero-ruko" className="absolute inset-0 -z-10 rounded-[46px] bg-gradient-to-b from-[#3a1440] to-[#0f0d1a]" />
            <p className="flex items-center gap-2 rounded-full bg-risk-low-bg px-3 py-1 text-[12px] font-semibold text-risk-low">
              <Lottie src="/lottie/hold-music.json" className="h-4 w-7" /> Caller on hold
            </p>
            <Mascot mood="listening" className="mt-3 size-32" />
            <m.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mt-3 self-end rounded-2xl rounded-tr-sm bg-white px-3 py-2 text-left text-[14px] text-ink"
            >
              Ye CBI wala paise maang raha hai…
            </m.p>
            <div className="mt-5 flex h-8 items-end gap-1">
              {[0.4, 0.8, 1, 0.6, 0.9, 0.5, 0.7].map((h, i) => (
                <m.span
                  key={i}
                  className="w-1.5 rounded-full bg-[#9bbcff]"
                  animate={{ height: [`${h * 30}%`, `${h * 100}%`, `${h * 30}%`] }}
                  transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.08 }}
                />
              ))}
            </div>
          </m.div>
        )}
        {scene === "verdict" && (
          <m.div key="ve" className="absolute inset-0 flex flex-col px-4 pt-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Mascot mood="alert" className="mx-auto size-24" />
            <m.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, x: [0, -6, 6, -4, 4, 0] }}
              transition={{ type: "spring", stiffness: 300, damping: 20, x: { delay: 0.3, duration: 0.45 } }}
              className="mt-2 rounded-3xl bg-gradient-to-br from-[#ff5a60] to-[#ff8a5c] p-[2px]"
            >
              <div className="rounded-[22px] bg-risk-high-bg p-3">
                <p className="flex items-center gap-2 text-risk-high">
                  <ShieldAlert className="size-6" /> <span className="font-heading text-[22px] font-extrabold">धोखा · SCAM</span>
                </p>
                <p className="mt-1 text-[13px] leading-snug">Indian law has no “digital arrest”. Police never ask for money on a call.</p>
              </div>
            </m.div>
            <m.div
              initial={{ y: -80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1.2, type: "spring", stiffness: 260, damping: 22 }}
              className="mt-3 flex items-center gap-2 rounded-2xl bg-white/95 p-2.5 text-ink"
            >
              <span className="grid size-8 place-items-center rounded-xl bg-[#6E56CF] text-white">
                <Users className="size-4" />
              </span>
              <span className="text-[12px] leading-tight">
                <b>Rahul</b> got an alert
                <span className="block text-[#57516a]">Kamla ji may be talking to a scammer…</span>
              </span>
            </m.div>
            <div className="mt-auto mb-6 grid grid-cols-2 gap-2">
              <span className="rounded-2xl bg-gradient-to-b from-[#ff6b70] to-[#d8303a] py-3 text-center text-[13px] font-bold text-white">Disconnect</span>
              <span className="glass rounded-2xl py-3 text-center text-[13px] font-semibold">Call 1930</span>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
