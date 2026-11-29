"use client";

import { useEffect, useRef } from "react";
import type { DotLottie } from "@lottiefiles/dotlottie-web";

// One Lottie engine for the whole app: dotlottie-web (ThorVG in WASM, renders to canvas).
// The engine and the WASM load only when the first animation mounts; the WASM and the
// animation JSON are served from our own origin with immutable cache headers.

const WASM_URL = "/generative-icons/dotlottie-player.wasm";
let engine: Promise<typeof import("@lottiefiles/dotlottie-web")> | null = null;
export function loadLottieEngine() {
  engine ??= import("@lottiefiles/dotlottie-web").then((m) => {
    m.DotLottie.setWasmUrl(WASM_URL);
    return m;
  });
  return engine;
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface LottieProps {
  src: string;
  /** Named segment to loop (Lottie marker). Changing it switches state smoothly. */
  marker?: string;
  loop?: boolean;
  className?: string;
  /** Decorative by default. Give a label only when the animation carries meaning alone. */
  label?: string;
  speed?: number;
}

export function Lottie({ src, marker, loop = true, className, label, speed = 1 }: LottieProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<DotLottie | null>(null);
  const markerRef = useRef(marker);

  useEffect(() => {
    let cancelled = false;
    let player: DotLottie | null = null;
    const reduced = prefersReducedMotion();
    void loadLottieEngine().then(({ DotLottie }) => {
      if (cancelled || !canvasRef.current) return;
      player = new DotLottie({
        canvas: canvasRef.current,
        src,
        loop,
        speed,
        autoplay: false,
        renderConfig: { autoResize: true, freezeOnOffscreen: true, devicePixelRatio: Math.min(2, window.devicePixelRatio || 1) },
      });
      player.addEventListener("load", () => {
        if (!player) return;
        applyMarker(player, markerRef.current, reduced);
      });
      playerRef.current = player;
    });
    return () => {
      cancelled = true;
      player?.destroy();
      playerRef.current = null;
    };
  }, [src, loop, speed]);

  useEffect(() => {
    markerRef.current = marker;
    const p = playerRef.current;
    if (p?.isLoaded) applyMarker(p, marker, prefersReducedMotion());
  }, [marker]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

function applyMarker(p: DotLottie, marker: string | undefined, reduced: boolean) {
  if (marker) p.setMarker(marker);
  if (reduced) {
    // Reduced motion: a still pose from the chosen state, no movement.
    const m = marker ? p.markers().find((x) => x.name === marker) : undefined;
    p.setFrame(m ? m.time + Math.min(10, m.duration / 3) : 0);
    p.pause();
    return;
  }
  p.play();
}
