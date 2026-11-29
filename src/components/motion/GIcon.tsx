"use client";

import { useEffect, useRef, useState } from "react";
import type { IconDescriptor, IconHandle } from "@lottiefiles/generative-icons-runtime";
import { prefersReducedMotion } from "./Lottie";

// LottieFiles Generative Icons: small animated icons that play when they come into view
// and again on hover. The descriptor is tiny; the .lottie asset and WASM load lazily.

const DESCRIPTORS = {
  shield: () => import("@/generative-icons/shield.mjs"),
  phone: () => import("@/generative-icons/phone.mjs"),
  mic: () => import("@/generative-icons/mic-access.mjs"),
  bell: () => import("@/generative-icons/bell.mjs"),
  heart: () => import("@/generative-icons/heart.mjs"),
  users: () => import("@/generative-icons/users.mjs"),
  lock: () => import("@/generative-icons/lock.mjs"),
  globe: () => import("@/generative-icons/globe.mjs"),
  sparkle: () => import("@/generative-icons/sparkle.mjs"),
} as const;

export type GIconName = keyof typeof DESCRIPTORS;

const WASM_URL = "/generative-icons/dotlottie-player.wasm";

export function GIcon({
  name, size = 40, color = "#F2545B", variant = "duotone", className,
}: {
  name: GIconName;
  size?: number;
  color?: string;
  variant?: "outline" | "solid" | "duotone";
  className?: string;
}) {
  const [Comp, setComp] = useState<null | {
    AnimatedIcon: typeof import("@lottiefiles/generative-icons-react").AnimatedIcon;
    icon: IconDescriptor;
    src: string;
  }>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const handle = useRef<IconHandle | null>(null);

  // Load only when the icon is near the viewport.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let done = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (done || !entries.some((e) => e.isIntersecting)) return;
        done = true;
        io.disconnect();
        void Promise.all([import("@lottiefiles/generative-icons-react"), DESCRIPTORS[name]()]).then(([react, d]) =>
          setComp({ AnimatedIcon: react.AnimatedIcon, icon: d.icon, src: d.src }),
        );
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [name]);

  return (
    <span
      ref={wrap}
      className={className}
      style={{ display: "inline-flex", width: size, height: size }}
      onPointerEnter={() => void handle.current?.preview()}
      aria-hidden="true"
    >
      {Comp && (
        <Comp.AnimatedIcon
          icon={Comp.icon}
          src={Comp.src}
          size={size}
          color={color}
          variant={variant}
          wasmUrl={WASM_URL}
          reducedMotion={prefersReducedMotion()}
          onReady={(h) => {
            handle.current = h;
            if (!prefersReducedMotion()) void h.preview();
          }}
        />
      )}
    </span>
  );
}
