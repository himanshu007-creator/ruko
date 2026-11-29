"use client";

import { Lottie } from "./Lottie";

export type MascotMood = "idle" | "listening" | "thinking" | "alert" | "happy";

/** Ruko, the mascot. One Lottie file with five named states (see scripts/lottie/mascot.mts). */
export function Mascot({ mood = "idle", className = "size-32" }: { mood?: MascotMood; className?: string }) {
  return <Lottie src="/lottie/ruko-mascot.json" marker={mood} className={className} />;
}
