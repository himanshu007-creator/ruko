"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** False during server rendering and hydration, true after. Avoids clock/time mismatches. */
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** The current time, ticking every `ms`. null on the server. */
export function useNow(ms = 1000) {
  const mounted = useMounted();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return mounted ? now : null;
}

export function clock(now: number | null) {
  if (now === null) return "";
  return new Date(now).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: false });
}

export function elapsed(startedAt: number | null, now: number | null) {
  if (!startedAt || now === null) return "0:00";
  const s = Math.max(0, Math.floor((now - startedAt) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
