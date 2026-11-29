import { describe, expect, it } from "vitest";
import { TurnAssembler, type Clock, type ListenState, type TurnPayload } from "@/client/turnAssembler";
import { TURN_LIMITS } from "@/lib/dialog/turn";

/** A fake clock we move by hand. */
function fakeClock() {
  let now = 0;
  let id = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const clock: Clock = {
    setTimeout: (fn, ms) => {
      id += 1;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimeout: (t) => void timers.delete(t as number),
    now: () => now,
  };
  const advance = (ms: number) => {
    const end = now + ms;
    for (;;) {
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > end) break;
      now = next[1].at;
      timers.delete(next[0]);
      next[1].fn();
    }
    now = end;
  };
  return { clock, advance };
}

function setup() {
  const { clock, advance } = fakeClock();
  const turns: TurnPayload[] = [];
  const states: ListenState[] = [];
  const asm = new TurnAssembler({ onTurn: (p) => turns.push(p), onState: (s) => states.push(s) }, clock);
  return { asm, advance, turns, states };
}

describe("turn assembler: never cut off a slow speaker", () => {
  it("a pause in the middle of a story gives ONE turn, not two", () => {
    const { asm, advance, turns } = setup();
    asm.setWords("woh CBI wala bola ki", "");
    asm.speechEnd({ graceMs: 600 });
    advance(1500); // the elder pauses to think: v1 would have answered here
    expect(turns).toHaveLength(0);
    asm.setWords("woh CBI wala bola ki paise bhejo", "");
    asm.speechEnd({ graceMs: 600 });
    advance(TURN_LIMITS.baseMs + 100);
    expect(turns).toHaveLength(1);
    expect(turns[0].text).toBe("woh CBI wala bola ki paise bhejo");
  });

  it("waits longer after a trailing connector", () => {
    const { asm, advance, turns } = setup();
    asm.setWords("police wala tha aur", "");
    asm.speechEnd();
    advance(TURN_LIMITS.baseMs + 200);
    expect(turns).toHaveLength(0);
    advance(TURN_LIMITS.trailingMs);
    expect(turns).toHaveLength(1);
  });

  it("joins audio segments into one turn", () => {
    const { asm, advance, turns } = setup();
    asm.speechStart();
    asm.addAudio(new Float32Array(16000), 2000);
    asm.speechEnd({ alreadySilentMs: 700 });
    advance(800);
    asm.speechStart(); // the voice comes back
    asm.addAudio(new Float32Array(8000), 1000);
    asm.speechEnd({ alreadySilentMs: 700 });
    advance(5000);
    expect(turns).toHaveLength(1);
    expect(turns[0].audio?.length).toBe(24000);
    expect(turns[0].speechMs).toBe(3000);
  });

  it("'Done' answers at once", () => {
    const { asm, turns } = setup();
    asm.setWords("maine paise bhej diye", "");
    asm.speechEnd();
    asm.finishNow();
    expect(turns).toHaveLength(1);
  });

  it("a cough (misfire) with nothing heard goes back to idle", () => {
    const { asm, states, turns, advance } = setup();
    asm.speechStart();
    asm.misfire();
    advance(10_000);
    expect(turns).toHaveLength(0);
    expect(states.at(-1)).toBe("idle");
  });

  it("shows 'waiting' only after the grace period", () => {
    const { asm, advance, states } = setup();
    asm.setWords("Usne OTP maanga hai", "");
    asm.speechEnd({ graceMs: 600 });
    expect(states.at(-1)).toBe("hearing");
    advance(700);
    expect(states.at(-1)).toBe("waiting");
  });

  it("reset drops a half turn (Ruko started speaking)", () => {
    const { asm, advance, turns } = setup();
    asm.setWords("haan", "");
    asm.speechEnd();
    asm.reset();
    advance(10_000);
    expect(turns).toHaveLength(0);
  });
});
