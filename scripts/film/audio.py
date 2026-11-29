"""Builds the audio and muxes docs/ruko-demo.mp4.

Rule this file enforces: the narrator and the in-world voices NEVER speak at the same time.
Each scene carries exactly one voice, and the script asserts the schedule has no overlap
before it renders anything. The pad ducks under whichever voice is talking.
"""
import json, os, subprocess, sys

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VO, A, W = f"{R}/media/vo", f"{R}/media/audio", f"{R}/media/work"
TL = json.load(open(f"{W}/timeline.json"))
TOTAL, START = TL["total"], TL["starts"]

def run(a):
    r = subprocess.run(a, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"FAILED {' '.join(a[:8])}\n{r.stderr[-2500:]}")

def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                 "-of", "csv=p=0", p], capture_output=True, text=True).stdout)

# scene, file, seconds into the scene, gain, kind. One voice per scene.
PLAN = [
 ("02ring",   "01-hook",            0.5, 1.00, "narr"),
 ("03notreal","02-not-real",        0.5, 1.00, "narr"),
 ("04nums",   "03-numbers",         0.6, 1.00, "narr"),
 ("05callers","caller-1-cbi",       0.5, 0.95, "phone"),
 ("06press",  "04-method",          0.4, 1.00, "narr"),
 ("07money",  "caller-4-money",     0.5, 1.00, "phone"),
 ("08alone",  "05-alone",           0.5, 1.00, "narr"),
 ("09ruko",   "06-ruko",            0.5, 1.00, "narr"),
 ("10speak",  "07-speaks",          0.4, 1.00, "narr"),
 ("11elder",  "elder-retell",       0.6, 0.95, "world"),
 ("12verdict","08-verdict",         0.4, 1.00, "narr"),
 ("13vcard",  "ruko-verdict-short", 0.5, 1.00, "world"),
 ("14button", "09-one-button",      0.5, 1.00, "narr"),
 ("16alert",  "10-family",          0.9, 1.00, "narr"),
 ("17lang",   "11-language",        0.4, 1.00, "narr"),
 ("18pa1",    "elder-punjabi",      0.4, 0.95, "world"),
 ("19pa2",    "ruko-punjabi",       0.4, 1.00, "world"),
 ("20rules",  "12-rules",           0.5, 1.00, "narr"),
 ("21end",    "13-close",           0.6, 1.00, "narr"),
]

MIN_GAP = 0.18          # the shortest silence that still reads as a hand-off between voices

raw = []
for scene, name, off, gain, kind in PLAN:
    path = f"{VO}/{name}.wav" if kind == "narr" else f"{A}/{name}.wav"
    raw.append([name, round(START[scene] + off, 2), dur(path), gain, kind, path])
raw.sort(key=lambda x: x[1])

# Push each line just far enough that no two voices ever overlap. Nudging these by hand is
# whack-a-mole: one scene coming up short moves everything after it.
items, prev_end, shifted = [], 0.0, 0
for name, want, d, gain, kind, path in raw:
    st = max(want, prev_end + MIN_GAP)
    if st - want > 0.01:
        shifted += 1
    items.append((name, round(st, 2), round(st + d, 2), gain, kind, path, round(st - want, 2)))
    prev_end = st + d

print("speech schedule — narrator and in-world never overlap")
for i, (n, st, en, g, k, _, nudge) in enumerate(items):
    gap = st - items[i - 1][2] if i else st
    tag = f"   (auto +{nudge:.2f})" if nudge > 0.01 else ""
    print(f"  {k:6s} {n:20s} {st:7.2f} -> {en:7.2f}   gap {gap:+.2f}{tag}")
if items[-1][2] > TOTAL - 0.2:
    sys.exit(f"speech ends {items[-1][2]:.2f}s, past the {TOTAL:.2f}s cut — shorten a line")
print(f"  clean. {shifted} line(s) auto-nudged. last voice ends {items[-1][2]:.1f}s of {TOTAL:.1f}s")

args = ["ffmpeg", "-y", "-v", "error"]
for it in items:
    args += ["-i", it[5]]
args += ["-i", f"{A}/bed.wav"]

f, voices = "", []
for i, (name, st, _, g, kind, _, _n) in enumerate(items):
    # the fraudster comes down a phone line
    tele = "highpass=f=320,lowpass=f=3200,acompressor=threshold=0.1:ratio=4," if kind == "phone" else ""
    f += f"[{i}:a]aresample=48000,{tele}adelay={int(st*1000)}|{int(st*1000)},volume={g}[v{i}];"
    voices.append(f"[v{i}]")
f += "".join(voices) + f"amix=inputs={len(items)}:normalize=0:dropout_transition=0[spoken];"
f += "[spoken]highpass=f=85,acompressor=threshold=0.09:ratio=3:attack=12:release=240,volume=1.2[voice];"
f += "[voice]asplit=2[voiceMix][voiceKey];"

bed = len(items)
f += f"[{bed}:a]aresample=48000,atrim=0:{TOTAL},volume=0.36[bedv];"
f += "[bedv][voiceKey]sidechaincompress=threshold=0.035:ratio=9:attack=25:release=420:makeup=1[bedduck];"
f += "[bedduck][voiceMix]amix=inputs=2:normalize=0:dropout_transition=0[mixed];"
f += f"[mixed]apad,atrim=0:{TOTAL}[aout]"

args += ["-filter_complex", f, "-map", "[aout]", "-ar", "48000", "-ac", "2",
         "-c:a", "pcm_s16le", f"{W}/premix.wav"]
run(args)

meas = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f"{W}/premix.wav",
                       "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                       "-f", "null", "-"], capture_output=True, text=True).stderr
b = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
run(["ffmpeg", "-y", "-v", "error", "-i", f"{W}/premix.wav", "-af",
     "loudnorm=I=-14:TP=-1.5:LRA=11:linear=true"
     f":measured_I={b['input_i']}:measured_TP={b['input_tp']}:measured_LRA={b['input_lra']}"
     f":measured_thresh={b['input_thresh']}:offset={b['target_offset']}",
     "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", f"{W}/audio.wav"])

run(["ffmpeg", "-y", "-v", "error", "-i", f"{W}/video.mp4", "-i", f"{W}/audio.wav",
     "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
     "-ar", "48000", "-movflags", "+faststart", f"{R}/docs/ruko-demo.mp4"])
print("docs/ruko-demo.mp4 written")
