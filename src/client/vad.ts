// A small energy-based voice activity detector on the Web Audio API.
// The fallback when auricle (the WASM VAD) cannot start on this browser.
// 250 ms minimum speech, 500 ms pre-roll, 25 s maximum segment. It emits short segments
// (16 kHz mono samples); the TurnAssembler joins them and decides when the turn ends.

export interface VadOptions {
  onAudio: (samples16k: Float32Array, ms: number) => void;
  onLevel?: (level: number, speaking: boolean) => void;
  onSpeechStart?: () => void;
  onNoise?: () => void;
  silenceMs?: number;
  minSpeechMs?: number;
}

const FRAME_MS = 20;
const TARGET_RATE = 16000;
const PREROLL_MS = 500;
const MAX_SEGMENT_MS = 25_000;
const CALIBRATE_MS = 600;
const NOISY_FLOOR_DB = -32;

export class EnergyVad {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private node: ScriptProcessorNode | null = null;
  private paused = false;

  private floorDb = -60;
  private calibrated = 0;
  private preroll: Float32Array[] = [];
  private segment: Float32Array[] = [];
  private speaking = false;
  private speechMs = 0;
  private silenceMs = 0;
  private segmentMs = 0;
  private pending = new Float32Array(0);

  constructor(private opts: VadOptions) {}

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    this.ctx = new AudioContext();
    const source = this.ctx.createMediaStreamSource(this.stream);
    // ScriptProcessor is old but needs no extra worklet file; it is enough for a prototype.
    this.node = this.ctx.createScriptProcessor(2048, 1, 1);
    this.node.onaudioprocess = (e) => this.push(e.inputBuffer.getChannelData(0));
    source.connect(this.node);
    this.node.connect(this.ctx.destination);
  }

  /** Pause while Ruko speaks, so Ruko does not hear itself. */
  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.reset();
  }

  stop() {
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close();
    this.ctx = null;
    this.node = null;
    this.stream = null;
  }

  private reset() {
    this.segment = [];
    this.speaking = false;
    this.speechMs = 0;
    this.silenceMs = 0;
    this.segmentMs = 0;
  }

  private push(input: Float32Array) {
    if (!this.ctx) return;
    const frameLen = Math.round((this.ctx.sampleRate * FRAME_MS) / 1000);
    const joined = new Float32Array(this.pending.length + input.length);
    joined.set(this.pending);
    joined.set(input, this.pending.length);
    let offset = 0;
    while (offset + frameLen <= joined.length) {
      this.frame(joined.slice(offset, offset + frameLen));
      offset += frameLen;
    }
    this.pending = joined.slice(offset);
  }

  private frame(f: Float32Array) {
    let sum = 0;
    for (let i = 0; i < f.length; i++) sum += f[i] * f[i];
    const db = 10 * Math.log10(sum / f.length + 1e-12);

    // Learn the noise floor at the start, then follow it slowly in silence.
    if (this.calibrated < CALIBRATE_MS) {
      this.floorDb = this.calibrated === 0 ? db : 0.9 * this.floorDb + 0.1 * db;
      this.calibrated += FRAME_MS;
      if (this.calibrated >= CALIBRATE_MS && this.floorDb > NOISY_FLOOR_DB) this.opts.onNoise?.();
      return;
    }
    const threshold = Math.max(this.floorDb + 12, -52);
    const isSpeech = db > threshold;
    this.opts.onLevel?.(Math.min(1, Math.max(0, (db + 60) / 50)), this.speaking);
    if (this.paused) return;

    if (!this.speaking) {
      this.preroll.push(f);
      while (this.preroll.length * FRAME_MS > PREROLL_MS) this.preroll.shift();
      if (!isSpeech) this.floorDb = 0.98 * this.floorDb + 0.02 * db;
      this.speechMs = isSpeech ? this.speechMs + FRAME_MS : 0;
      // Drop a segment below the minimum speech length.
      if (this.speechMs >= (this.opts.minSpeechMs ?? 250)) {
        this.speaking = true;
        this.segment = [...this.preroll];
        this.segmentMs = this.segment.length * FRAME_MS;
        this.silenceMs = 0;
        this.opts.onSpeechStart?.();
      }
      return;
    }

    this.segment.push(f);
    this.segmentMs += FRAME_MS;
    this.silenceMs = isSpeech ? 0 : this.silenceMs + FRAME_MS;
    if (this.silenceMs >= (this.opts.silenceMs ?? 700) || this.segmentMs >= MAX_SEGMENT_MS) {
      const samples = toMono16k(this.segment, this.ctx!.sampleRate);
      const ms = this.segmentMs;
      this.reset();
      this.preroll = [];
      this.opts.onAudio(samples, ms);
    }
  }
}

/** Join frames and downsample to 16 kHz (averaging each window: a simple low-pass). */
export function toMono16k(frames: Float32Array[], inRate: number): Float32Array {
  const total = frames.reduce((n, f) => n + f.length, 0);
  const all = new Float32Array(total);
  let o = 0;
  for (const f of frames) {
    all.set(f, o);
    o += f.length;
  }
  const ratio = inRate / TARGET_RATE;
  if (ratio === 1) return all;
  const outLen = Math.floor(all.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(all.length, Math.floor((i + 1) * ratio));
    let s = 0;
    for (let j = start; j < end; j++) s += all[j];
    out[i] = s / Math.max(1, end - start);
  }
  return out;
}

/** Encode 16 kHz mono samples as a 16-bit PCM WAV file. */
export function encodeWav(samples: Float32Array): Blob {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  const buf = new ArrayBuffer(44 + pcm.byteLength);
  const dv = new DataView(buf);
  const str = (p: number, s: string) => [...s].forEach((c, i) => dv.setUint8(p + i, c.charCodeAt(0)));
  str(0, "RIFF");
  dv.setUint32(4, 36 + pcm.byteLength, true);
  str(8, "WAVE");
  str(12, "fmt ");
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, TARGET_RATE, true);
  dv.setUint32(28, TARGET_RATE * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  str(36, "data");
  dv.setUint32(40, pcm.byteLength, true);
  new Int16Array(buf, 44).set(pcm);
  return new Blob([buf], { type: "audio/wav" });
}
