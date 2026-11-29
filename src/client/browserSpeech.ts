// Browser speech fallbacks used when no Sarvam key is set:
// - Web Speech API (Chrome, Edge) for listening, with a 1000 ms end-of-turn pause.
// - speechSynthesis for speaking, at pace 0.85.

/* Minimal typing for the Web Speech API, which is not in the TS DOM lib. */
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type Ctor = new () => SpeechRecognitionLike;

function recognitionCtor(): Ctor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function browserCanListen(): boolean {
  return recognitionCtor() !== null;
}

export function browserCanSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export interface Listener {
  start(): void;
  stop(): void;
  setPaused(p: boolean): void;
}

/**
 * Continuous recognition. A turn ends after `silenceMs` without new words.
 * Chrome stops recognition by itself from time to time: we restart it while active.
 */
export function createBrowserListener(
  lang: string,
  cb: { onInterim: (t: string) => void; onTurn: (t: string) => void; onSpeechStart?: () => void; onError: (e: string) => void },
  silenceMs = 1000,
): Listener | null {
  const C = recognitionCtor();
  if (!C) return null;
  let rec: SpeechRecognitionLike | null = null;
  let active = false;
  let paused = false;
  let finalText = "";
  let interim = "";
  let timer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    timer = null;
    const text = `${finalText} ${interim}`.trim();
    finalText = "";
    interim = "";
    if (text && !paused) cb.onTurn(text);
  };

  const make = () => {
    const r = new C();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.onspeechstart = () => cb.onSpeechStart?.();
    r.onresult = (e) => {
      if (paused) return;
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += ` ${res[0].transcript}`;
        else interim += res[0].transcript;
      }
      cb.onInterim(`${finalText} ${interim}`.trim());
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, silenceMs);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      cb.onError(e.error);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") active = false;
    };
    r.onend = () => {
      if (active) {
        try {
          r.start();
        } catch {
          /* already started */
        }
      }
    };
    return r;
  };

  return {
    start() {
      active = true;
      rec = make();
      try {
        rec.start();
      } catch {
        /* ignore double start */
      }
    },
    stop() {
      active = false;
      if (timer) clearTimeout(timer);
      rec?.abort();
      rec = null;
    },
    setPaused(p) {
      paused = p;
      if (p) {
        if (timer) clearTimeout(timer);
        finalText = "";
        interim = "";
      }
    },
  };
}

/** Pick a voice for the language; fall back to any Hindi/English Indian voice. */
function pickVoice(lang: string, prefer?: "male" | "female"): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.split("-")[0];
  const exact = voices.filter((v) => v.lang.replace("_", "-") === lang);
  const sameBase = voices.filter((v) => v.lang.startsWith(base));
  const pool = exact.length ? exact : sameBase.length ? sameBase : voices.filter((v) => v.lang.endsWith("IN"));
  if (prefer) {
    const byName = pool.find((v) => (prefer === "male" ? /male|rishi|hemant|ravi/i : /female|lekha|heera|kalpana|veena|google/i).test(v.name));
    if (byName) return byName;
  }
  return pool[0];
}

export function browserSpeak(
  text: string,
  lang: string,
  opts: { rate?: number; pitch?: number; prefer?: "male" | "female" } = {},
): Promise<void> {
  return new Promise((resolve) => {
    if (!browserCanSpeak() || !text) {
      // No speech: wait about as long as reading takes, so captions stay in step.
      setTimeout(resolve, Math.min(6000, 300 + text.length * 45));
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = opts.rate ?? 0.85;
    u.pitch = opts.pitch ?? 1;
    const v = pickVoice(lang, opts.prefer);
    if (v) u.voice = v;
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    u.onend = finish;
    u.onerror = finish;
    // Safety net: some browsers never fire onend.
    setTimeout(finish, 2000 + text.length * 120);
    window.speechSynthesis.speak(u);
  });
}

export function stopBrowserSpeech() {
  if (browserCanSpeak()) window.speechSynthesis.cancel();
}
