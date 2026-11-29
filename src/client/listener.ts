import { TURN_LIMITS } from "@/lib/dialog/turn";
import { browserCanListen, createWebSpeech } from "./browserSpeech";
import { TurnAssembler, type ListenState, type TurnPayload } from "./turnAssembler";
import { EnergyVad } from "./vad";

// One listening interface for the whole app. Three engines behind it:
//   auricle   — Rust/WASM VAD (when the server can transcribe audio: Sarvam or Groq Whisper)
//   energy    — our own Web Audio VAD, if auricle cannot start on this browser
//   webspeech — the browser's recogniser (keyless mode)
// All three feed the same TurnAssembler, so turn-taking is equally patient everywhere.

export type ListenerKind = "auricle" | "energy" | "webspeech";

export interface ListenerCallbacks {
  onTurn: (turn: TurnPayload) => void;
  onState?: (state: ListenState, waitMs: number) => void;
  /** 0–1: speech probability (auricle) or loudness (energy). Drives the voice orb. */
  onLevel?: (level: number) => void;
  /** Live words while the elder speaks (Web Speech only). */
  onInterim?: (text: string) => void;
  onError?: (kind: "denied" | "unavailable") => void;
  onNoise?: () => void;
}

export interface Listener {
  readonly kind: ListenerKind;
  start(): Promise<void>;
  stop(): void;
  /** Pause while Ruko speaks, so Ruko never hears itself. Drops a half-heard turn. */
  setPaused(paused: boolean): void;
  /** The elder pressed "Done": answer now. */
  finishNow(): void;
}

/** auricle keeps 700 ms of hangover; the assembler then waits the rest of the patient pause. */
const AURICLE_HANGOVER_MS = 700;

function isDenied(e: unknown) {
  const name = (e as { name?: string })?.name ?? "";
  return name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError";
}

class AuricleListener implements Listener {
  readonly kind = "auricle" as const;
  private vad: import("auricle").Vad | null = null;
  private paused = false;
  private asm: TurnAssembler;

  constructor(private cb: ListenerCallbacks) {
    this.asm = new TurnAssembler({ onTurn: cb.onTurn, onState: cb.onState });
  }

  async start() {
    const { createVad } = await import("auricle");
    this.vad = await createVad({
      thresholds: { hangoverMs: AURICLE_HANGOVER_MS, minSpeechMs: TURN_LIMITS.minSpeechMs },
      onFrame: (p) => this.cb.onLevel?.(this.paused ? 0 : p),
      onSpeechStart: () => {
        if (!this.paused) this.asm.speechStart();
      },
      onMisfire: () => this.asm.misfire(),
      onSegment: (s) => {
        if (this.paused) return;
        this.asm.addAudio(s.audio, s.durationMs);
        this.asm.speechEnd({ alreadySilentMs: AURICLE_HANGOVER_MS });
      },
      onError: () => this.cb.onError?.("unavailable"),
    });
    await this.vad.start();
  }

  stop() {
    this.asm.reset();
    this.vad?.stop();
    this.vad = null;
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.asm.reset();
      this.vad?.pause();
    } else {
      this.vad?.resume();
    }
  }

  finishNow() {
    this.asm.finishNow();
  }
}

class EnergyListener implements Listener {
  readonly kind = "energy" as const;
  private vad: EnergyVad;
  private asm: TurnAssembler;
  private paused = false;

  constructor(private cb: ListenerCallbacks) {
    this.asm = new TurnAssembler({ onTurn: cb.onTurn, onState: cb.onState });
    this.vad = new EnergyVad({
      silenceMs: AURICLE_HANGOVER_MS,
      minSpeechMs: TURN_LIMITS.minSpeechMs,
      onAudio: (samples, ms) => {
        if (this.paused) return;
        this.asm.addAudio(samples, ms);
        this.asm.speechEnd({ alreadySilentMs: AURICLE_HANGOVER_MS });
      },
      onLevel: (l) => cb.onLevel?.(this.paused ? 0 : l),
      onSpeechStart: () => {
        if (!this.paused) this.asm.speechStart();
      },
      onNoise: () => cb.onNoise?.(),
    });
  }

  start() {
    return this.vad.start();
  }

  stop() {
    this.asm.reset();
    this.vad.stop();
  }

  setPaused(p: boolean) {
    this.paused = p;
    this.vad.setPaused(p);
    if (p) this.asm.reset();
  }

  finishNow() {
    this.asm.finishNow();
  }
}

class WebSpeechListener implements Listener {
  readonly kind = "webspeech" as const;
  private asm: TurnAssembler;
  private rec: ReturnType<typeof createWebSpeech>;

  constructor(lang: string, private cb: ListenerCallbacks) {
    this.asm = new TurnAssembler({
      onTurn: (t) => {
        this.rec?.clear();
        cb.onInterim?.("");
        cb.onTurn(t);
      },
      onState: cb.onState,
    });
    this.rec = createWebSpeech(lang, {
      onWords: (finalText, interim) => {
        this.asm.setWords(finalText, interim);
        cb.onInterim?.(this.asm.text);
        cb.onLevel?.(0.7);
      },
      // Show "hearing" a little longer before the visible countdown starts.
      onPause: () => {
        this.asm.speechEnd({ graceMs: 600 });
        cb.onLevel?.(0.15);
      },
      onSpeechStart: () => this.asm.speechStart(),
      onError: (e) => {
        if (e === "not-allowed" || e === "service-not-allowed") cb.onError?.("denied");
        else if (e === "audio-capture") cb.onError?.("unavailable");
      },
    });
  }

  async start() {
    this.rec?.start();
  }

  stop() {
    this.asm.reset();
    this.rec?.stop();
  }

  setPaused(p: boolean) {
    this.rec?.setPaused(p);
    if (p) {
      this.asm.reset();
      this.cb.onInterim?.("");
    }
  }

  finishNow() {
    this.asm.finishNow();
  }
}

/**
 * Start the best listener for this browser and server.
 * `audio`: the server can transcribe (Sarvam or Groq), so record audio with auricle.
 * Returns null when nothing can listen (the elder can still type or use buttons).
 */
export async function startListener(audio: boolean, lang: string, cb: ListenerCallbacks): Promise<Listener | null> {
  if (audio && typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function") {
    for (const make of [() => new AuricleListener(cb), () => new EnergyListener(cb)]) {
      const l = make();
      try {
        await l.start();
        return l;
      } catch (e) {
        l.stop();
        if (isDenied(e)) {
          cb.onError?.("denied");
          return null;
        }
        // auricle failed on this browser: try the next engine.
      }
    }
  }
  if (browserCanListen()) {
    const l = new WebSpeechListener(lang, cb);
    await l.start();
    return l;
  }
  cb.onError?.("unavailable");
  return null;
}
