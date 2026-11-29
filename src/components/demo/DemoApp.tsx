"use client";

import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BatteryFull, ChevronDown, Radio, Signal, Wifi, WifiOff } from "lucide-react";
import { DEFAULT_PROFILE, useRuko, type Profile } from "@/client/useRuko";
import { Wordmark } from "@/components/brand/Logo";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { FamilyChat, FamilyNotification } from "./Family";
import { clock, useNow } from "./hooks";
import { PhoneSheet } from "./parts";
import { CapabilityChips, Remote } from "./Remote";
import { RukoScreen } from "./RukoScreen";
import {
  DialingScreen, EndedScreen, GoldenScreen, HomeScreen, HoldScreen, IncomingScreen, InCallScreen, type Ruko,
} from "./screens";
import { SettingsForm } from "./Settings";

const PROFILE_KEY = "ruko.profile";

function StatusBar({ r, onIsland }: { r: Ruko; onIsland: () => void }) {
  const now = useNow(15_000);
  const live = ["incoming", "in_call", "hold_message", "ruko"].includes(r.phase) && r.callerHears !== "nothing";
  return (
    <div className="safe-top relative z-30 flex h-[52px] shrink-0 items-center justify-between px-7 text-[15px] font-semibold">
      <span className="w-16 tabular-nums" suppressHydrationWarning>
        {clock(now)}
      </span>
      {/* The "island": on a phone it opens the demo remote. */}
      <m.button
        type="button"
        onClick={onIsland}
        layout
        className={cn(
          "flex h-8 items-center gap-1.5 rounded-full bg-black px-3 text-[13px] text-white ring-1 ring-white/10",
          "lg:pointer-events-none lg:w-28 lg:px-0",
        )}
        aria-label="Open the demo remote"
      >
        <span className="flex items-center gap-1.5 lg:hidden">
          <Radio className={cn("size-3.5", live ? "text-[#ff8a80]" : "text-amber")} aria-hidden="true" />
          {live ? "Scammer remote" : "Demo remote"}
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </span>
      </m.button>
      <span className="flex w-16 items-center justify-end gap-1" aria-hidden="true">
        <Signal className="size-4" />
        {r.offline ? <WifiOff className="size-4" /> : <Wifi className="size-4" />}
        <BatteryFull className="size-5" />
      </span>
    </div>
  );
}

/**
 * The live demo. On a phone, the screen IS the elder's phone (full screen), with the scammer's
 * remote and the family's messages in bottom drawers. On a desktop, the phone sits in the
 * middle with the remote on the left and the family's phone on the right.
 */
export function DemoApp() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after hydration
      if (saved) setProfile({ ...DEFAULT_PROFILE, ...(JSON.parse(saved) as Partial<Profile>) });
    } catch {
      /* keep defaults */
    }
  }, []);
  const saveProfile = (p: Profile) => {
    setProfile(p);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    setSettingsOpen(false);
  };

  const r = useRuko(profile);
  const [remoteOpen, setRemoteOpen] = useState(false);
  const [familyOpen, setFamilyOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const lang = r.sessionLang();
  const alert = r.verdict?.risk === "HIGH" || r.phase === "golden";

  return (
    <div className="fixed inset-0 overflow-hidden overscroll-none bg-[#0b0a14] text-[#f7f5ff] lg:flex lg:items-center lg:justify-center lg:gap-10 lg:p-6">
      <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
        <div className="aurora opacity-60" />
      </div>

      {/* Desktop: the scammer's remote */}
      <aside className="phone-screen no-scrollbar relative hidden max-h-full w-[340px] shrink-0 flex-col gap-5 overflow-y-auto py-2 lg:flex" aria-label="Demo controls">
        <Link href="/" className="w-fit">
          <Wordmark />
        </Link>
        <div>
          <h1 className="font-heading text-[30px] font-extrabold leading-tight tracking-tight">You are the scammer.</h1>
          <p className="mt-1 text-[16px] text-muted-foreground">The phone is your grandmother&apos;s. Call her, then watch Ruko step in.</p>
        </div>
        <section className="glass rounded-[28px] p-4">
          <Remote r={r} />
        </section>
        <CapabilityChips caps={r.caps} />
      </aside>

      {/* The elder's phone */}
      <main
        className={cn(
          "phone-screen relative isolate flex h-full w-full flex-col overflow-clip bg-background",
          "lg:h-[min(860px,calc(100dvh-48px))] lg:w-[400px] lg:shrink-0 lg:rounded-[56px]",
          "lg:shadow-[0_0_0_11px_#050409,0_0_0_12px_#3a3460,0_50px_140px_-30px_rgb(139_124_246/0.55)]",
        )}
        aria-label={`${profile.elderName}'s phone`}
        data-listener={r.listenerKind ?? "none"}
      >
        <div className={cn("aurora transition-opacity duration-700", alert && "aurora-alert")} aria-hidden="true" />
        <StatusBar r={r} onIsland={() => setRemoteOpen(true)} />
        <div className="relative flex min-h-0 flex-1 flex-col">
          <AnimatePresence mode="popLayout" initial={false}>
            {r.phase === "home" && <HomeScreen key="home" r={r} profile={profile} onSettings={() => setSettingsOpen(true)} />}
            {r.phase === "incoming" && <IncomingScreen key="incoming" r={r} lang={profile.lang} />}
            {r.phase === "in_call" && <InCallScreen key="in_call" r={r} lang={profile.lang} />}
            {r.phase === "hold_message" && <HoldScreen key="hold" r={r} lang={profile.lang} />}
            {r.phase === "ruko" && <RukoScreen key="ruko" r={r} profile={profile} lang={lang} />}
            {r.phase === "golden" && <GoldenScreen key="golden" r={r} profile={profile} lang={lang} />}
            {r.phase === "ended" && <EndedScreen key="ended" r={r} lang={lang} />}
            {r.phase === "dialing" && <DialingScreen key="dialing" r={r} lang={lang} />}
          </AnimatePresence>
        </div>
        <FamilyNotification alerts={r.alerts} familyName={profile.familyName} onOpen={() => setFamilyOpen(true)} />
        <PhoneSheet open={settingsOpen} title="Setup (by the family)" onClose={() => setSettingsOpen(false)}>
          <SettingsForm profile={profile} onSave={saveProfile} />
        </PhoneSheet>
      </main>

      {/* Desktop: the family's phone */}
      <aside className="phone-screen relative hidden w-[340px] shrink-0 lg:block" aria-label={`${profile.familyName}'s phone`}>
        <div className="flex h-[min(640px,calc(100dvh-120px))] flex-col overflow-hidden rounded-[44px] bg-[#e9e4f5] text-ink shadow-[0_0_0_9px_#050409,0_0_0_10px_#3a3460]">
          <div className="flex items-center gap-3 bg-white/80 px-5 pt-6 pb-3 backdrop-blur">
            <span className="grid size-10 place-items-center rounded-full bg-[#F2545B] text-[15px] font-bold text-white">R</span>
            <span>
              <span className="block text-[15px] font-bold">Ruko Alert</span>
              <span className="block text-[12px] text-[#57516a]">{profile.familyName || "Family"}&apos;s phone · bot</span>
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3 no-scrollbar">
            <FamilyChat alerts={r.alerts} familyName={profile.familyName} />
          </div>
        </div>
      </aside>

      {/* Mobile drawers */}
      <Drawer open={remoteOpen} onOpenChange={setRemoteOpen}>
        <DrawerContent className="phone-screen border-white/10 bg-[#141128] text-foreground lg:hidden">
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-heading text-[22px] text-foreground">You are the scammer</DrawerTitle>
            <DrawerDescription className="text-muted-foreground">Start a call to this phone, then watch Ruko step in.</DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70dvh] space-y-4 overflow-y-auto px-4 pb-8">
            <Remote r={r} onStarted={() => setRemoteOpen(false)} />
            <CapabilityChips caps={r.caps} />
          </div>
        </DrawerContent>
      </Drawer>
      <Drawer open={familyOpen} onOpenChange={setFamilyOpen}>
        <DrawerContent className="border-white/10 bg-[#e9e4f5] text-ink lg:hidden">
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-[20px] text-ink">{profile.familyName || "Family"}&apos;s phone</DrawerTitle>
            <DrawerDescription className="text-[#57516a]">The alert Ruko sent, in Hindi and English.</DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70dvh] overflow-y-auto px-3 pb-8">
            <FamilyChat alerts={r.alerts} familyName={profile.familyName} />
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
