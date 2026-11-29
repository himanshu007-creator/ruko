import type { Metadata } from "next";
import { DemoApp } from "@/components/demo/DemoApp";

export const metadata: Metadata = {
  title: "Live demo",
  description: "Get a scam call, touch RUKO, tell Ruko what was said, and see the verdict and the family alert.",
};

// Prerendered at build time (static). Only the demo's client code hydrates; the voice
// engines (auricle, Web Speech) and Lottie load on first use.
export default function DemoPage() {
  return <DemoApp />;
}
