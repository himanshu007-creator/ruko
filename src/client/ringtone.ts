// A soft synthesised ringtone (Web Audio): no audio file to download.
// Two tones, 1.2 s on, 2 s off. Returns a stop function.
export function startRingtone(volume = 0.06): () => void {
  if (typeof window === "undefined" || !("AudioContext" in window)) return () => {};
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  for (const f of [440, 554]) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    o.connect(gain);
    o.start();
  }
  let stopped = false;
  const ring = () => {
    if (stopped) return;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(0, t);
    for (let i = 0; i < 3; i++) {
      gain.gain.linearRampToValueAtTime(volume, t + i * 0.4 + 0.03);
      gain.gain.linearRampToValueAtTime(volume * 0.4, t + i * 0.4 + 0.2);
      gain.gain.linearRampToValueAtTime(0, t + i * 0.4 + 0.38);
    }
  };
  ring();
  const id = setInterval(ring, 3200);
  return () => {
    stopped = true;
    clearInterval(id);
    void ctx.close();
  };
}
