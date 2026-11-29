"""Music bed for the submission film. Synthesised, so it is licence-clean.

Soft detuned pads, slow chord movement, no drums. Calm -> tension under the call ->
a lift at the verdict -> gentle resolve. Written to media/audio/bed.wav.
"""
import math, struct, wave
import numpy as np

SR, DUR = 48_000, 178.0
t = np.arange(int(SR * DUR)) / SR

def note(name, octave):
    semis = {"C":0,"C#":1,"D":2,"D#":3,"E":4,"F":5,"F#":6,"G":7,"G#":8,"A":9,"A#":10,"B":11}[name]
    return 440.0 * 2 ** ((semis - 9) / 12 + (octave - 4))

# (start, end, chord, gain). A minor family: unresolved while she is in danger,
# major third arriving only when Ruko answers.
PROG = [
    (  0.0,  22.0, [("A",2),("A",3),("E",4),("C",5)], 0.55),   # alone
    ( 22.0,  44.0, [("F",2),("C",4),("A",4),("F",5)], 0.60),   # the numbers
    ( 44.0,  70.0, [("D",2),("A",3),("D",4),("F",5)], 0.75),   # the call, pressure
    ( 70.0,  88.0, [("E",2),("B",3),("E",4),("G",5)], 0.85),   # held tension
    ( 88.0, 104.0, [("C",2),("G",3),("C",4),("E",5)], 0.80),   # RUKO: ground opens
    (104.0, 122.0, [("F",2),("C",4),("F",4),("A",5)], 0.90),   # the verdict, lift
    (122.0, 142.0, [("C",2),("G",3),("E",4),("G",5)], 0.85),   # family told
    (142.0, 162.0, [("G",2),("D",4),("G",4),("B",5)], 0.80),   # how it decides
    (162.0, 178.0, [("C",2),("G",3),("C",5),("E",5)], 0.70),   # resolve
]

def pad(freq, n):
    """One voice: three slightly detuned sines plus a quiet octave, gently moving."""
    out = np.zeros(n)
    tt = np.arange(n) / SR
    for cents, amp in ((-7, 0.40), (0, 0.50), (+7, 0.40)):
        f = freq * 2 ** (cents / 1200)
        drift = 1 + 0.0012 * np.sin(2 * np.pi * 0.07 * tt + cents)   # slow chorus
        out += amp * np.sin(2 * np.pi * f * tt * drift)
    out += 0.12 * np.sin(2 * np.pi * freq * 2 * tt)                  # air
    return out

mix = np.zeros_like(t)
XF = 3.5                                   # chords overlap, so nothing ever cuts
for start, end, chord, gain in PROG:
    a, b = start - XF / 2, end + XF / 2
    i0, i1 = max(0, int(a * SR)), min(len(t), int(b * SR))
    n = i1 - i0
    if n <= 0:
        continue
    seg = np.zeros(n)
    for name, octv in chord:
        seg += pad(note(name, octv), n) / len(chord)
    env = np.ones(n)
    f = int(XF * SR)
    env[:f] = np.linspace(0, 1, f) ** 2            # slow swell in
    env[-f:] = np.linspace(1, 0, f) ** 2           # slow swell out
    breath = 1 + 0.05 * np.sin(2 * np.pi * 0.045 * (np.arange(n) / SR))
    mix[i0:i1] += seg * env * breath * gain

# One-pole low-pass, twice: take the edge off so it sits under a voice.
def lp(x, cutoff):
    a = math.exp(-2 * math.pi * cutoff / SR)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y

mix = lp(lp(mix, 1500), 2600)
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.5
fi, fo = int(2.0 * SR), int(3.0 * SR)                    # 2s in, 3s out
mix[:fi] *= np.linspace(0, 1, fi)
mix[-fo:] *= np.linspace(1, 0, fo)

pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
with wave.open("media/audio/bed.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"media/audio/bed.wav  {DUR:.0f}s")
