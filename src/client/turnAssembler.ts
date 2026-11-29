import { endOfTurnDelayMs, TURN_LIMITS } from "@/lib/dialog/turn";

// Joins everything the elder says into ONE turn, and closes the turn only after a patient
// pause (see src/lib/dialog/turn.ts). Every listener feeds it: auricle and the energy VAD
// with audio segments, Web Speech with words. No DOM here, so it is unit tested.

export type ListenState = "idle" | "hearing" | "waiting";

export interface TurnPayload {
  text: string;
  /** 16 kHz mono samples of every segment in the turn, or null for text listeners. */
  audio: Float32Array | null;
  speechMs: number;
}

export interface Clock {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
  now(): number;
}

const realClock: Clock = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
  now: () => Date.now(),
};

export class TurnAssembler {
  private chunks: Float32Array[] = [];
  private finalText = "";
  private interim = "";
  private speechMs = 0;
  private startedAt: number | null = null;
  private timer: unknown = null;
  private state: ListenState = "idle";

  constructor(
    private cb: { onTurn: (p: TurnPayload) => void; onState?: (s: ListenState, waitMs: number) => void },
    private clock: Clock = realClock,
  ) {}

  get current(): ListenState {
    return this.state;
  }

  get text(): string {
    return `${this.finalText} ${this.interim}`.trim();
  }

  private hasContent() {
    return this.chunks.length > 0 || this.text.length > 0;
  }

  private setState(s: ListenState, waitMs = 0) {
    if (s === this.state && s !== "waiting") return;
    this.state = s;
    this.cb.onState?.(s, waitMs);
  }

  private cancel() {
    if (this.timer !== null) this.clock.clearTimeout(this.timer);
    this.timer = null;
  }

  /** The voice started (or came back). Any countdown stops: the elder is still talking. */
  speechStart() {
    this.cancel();
    this.startedAt ??= this.clock.now();
    this.setState("hearing");
  }

  /** A finished audio segment (16 kHz). */
  addAudio(samples: Float32Array, ms: number) {
    this.startedAt ??= this.clock.now();
    this.chunks.push(samples);
    this.speechMs += ms;
  }

  /** Words from a recogniser: everything final so far in this turn, plus the live guess. */
  setWords(finalText: string, interim: string) {
    this.startedAt ??= this.clock.now();
    this.finalText = finalText.trim();
    this.interim = interim.trim();
    this.cancel();
    this.setState("hearing");
  }

  /**
   * The voice stopped. Wait patiently, then close the turn.
   * `alreadySilentMs`: silence the detector has already waited (its hangover).
   * `graceMs`: keep showing "hearing" this long before the visible countdown starts.
   */
  speechEnd({ alreadySilentMs = 0, graceMs = 0 }: { alreadySilentMs?: number; graceMs?: number } = {}) {
    this.cancel();
    if (!this.hasContent()) {
      this.setState("idle");
      return;
    }
    if (this.startedAt !== null && this.clock.now() - this.startedAt >= TURN_LIMITS.maxTurnMs) {
      this.close();
      return;
    }
    const speechMs = this.speechMs || (this.startedAt !== null ? this.clock.now() - this.startedAt : 0);
    const delay = Math.max(400, endOfTurnDelayMs({ text: this.text, speechMs }) - alreadySilentMs);
    if (graceMs > 0 && graceMs < delay) {
      this.timer = this.clock.setTimeout(() => {
        this.setState("waiting", delay - graceMs);
        this.timer = this.clock.setTimeout(() => this.close(), delay - graceMs);
      }, graceMs);
    } else {
      this.setState("waiting", delay);
      this.timer = this.clock.setTimeout(() => this.close(), delay);
    }
  }

  /** A sound that never became speech. Resume the countdown if we already had words. */
  misfire() {
    if (this.hasContent()) this.speechEnd();
    else this.setState("idle");
  }

  /** The elder pressed "Done": answer now. */
  finishNow() {
    if (this.hasContent()) this.close();
  }

  /** Drop everything (Ruko starts speaking, or listening stops). */
  reset() {
    this.cancel();
    this.chunks = [];
    this.finalText = "";
    this.interim = "";
    this.speechMs = 0;
    this.startedAt = null;
    this.setState("idle");
  }

  private close() {
    this.cancel();
    const payload: TurnPayload = { text: this.text, audio: this.joinAudio(), speechMs: this.speechMs };
    this.reset();
    this.cb.onTurn(payload);
  }

  private joinAudio(): Float32Array | null {
    if (!this.chunks.length) return null;
    const total = this.chunks.reduce((n, c) => n + c.length, 0);
    const out = new Float32Array(total);
    let o = 0;
    for (const c of this.chunks) {
      out.set(c, o);
      o += c.length;
    }
    return out;
  }
}
