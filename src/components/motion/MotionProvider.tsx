"use client";

import { LazyMotion, MotionConfig } from "motion/react";

// Motion's features load after the first paint (LazyMotion), so the initial bundle stays
// small. "user" follows the system's reduce-motion setting everywhere.
const features = () => import("./motionFeatures").then((m) => m.default);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 380, damping: 32 }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
