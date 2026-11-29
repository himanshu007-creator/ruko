import { describe, expect, it } from "vitest";
import { endOfTurnDelayMs, endsOpen, TURN_LIMITS, turnTooLong } from "@/lib/dialog/turn";

describe("patient end of turn", () => {
  it("waits 2 s after a finished sentence (was 1 s in v1)", () => {
    expect(endOfTurnDelayMs({ text: "CBI wala paise maang raha hai", speechMs: 3000 })).toBe(TURN_LIMITS.baseMs);
    expect(TURN_LIMITS.baseMs).toBeGreaterThanOrEqual(2000);
  });

  it.each([
    "woh bola ki",
    "police wala tha aur",
    "उसने कहा कि",
    "he said that",
    "phir usne bola ki paise bhejo, aur",
    "um",
    "maine socha...",
    "pehle bola,",
  ])("waits longer when the elder stops on a connector: %s", (text) => {
    expect(endsOpen(text)).toBe(true);
    expect(endOfTurnDelayMs({ text, speechMs: 2000 })).toBe(TURN_LIMITS.trailingMs);
  });

  it("waits longer for a very short start", () => {
    expect(endOfTurnDelayMs({ text: "haan ji", speechMs: 600 })).toBe(TURN_LIMITS.shortMs);
  });

  it("audio only: a short burst is not the end", () => {
    expect(endOfTurnDelayMs({ text: "", speechMs: 700 })).toBe(TURN_LIMITS.shortMs);
    expect(endOfTurnDelayMs({ text: "", speechMs: 4000 })).toBe(TURN_LIMITS.baseMs);
  });

  it("a closed sentence is not open", () => {
    expect(endsOpen("Usne OTP maanga.")).toBe(false);
    expect(endsOpen("")).toBe(false);
  });

  it("caps a turn at 45 s", () => {
    expect(turnTooLong(0, 44_000)).toBe(false);
    expect(turnTooLong(0, 45_000)).toBe(true);
  });
});
