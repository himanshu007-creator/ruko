"""Builds the video track for docs/ruko-demo.mp4.

Two things this file is careful about:
  * WOBBLE. zoompan truncates its x/y to whole pixels every frame, which reads as a 1px
    shimmer. Feeding it a 2x frame and letting it output 1080p puts that error at half an
    output pixel, so the push-in is smooth.
  * FOCUS. Each scene names what the camera should move toward - the RUKO button, the
    verdict card - instead of always creeping toward the middle of the frame.

Run: python3 scripts/film/cut.py
"""
import json, os, subprocess, sys

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V, C, P, W, S = (f"{R}/media/video", f"{R}/media/cards", f"{R}/media/caps",
                 f"{R}/media/work", f"{R}/media/shots")
os.makedirs(W, exist_ok=True)
FPS, XF, SS = 30, 0.5, 2          # SS = supersample factor for zoompan

def run(a):
    r = subprocess.run(a, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"FAILED {' '.join(a[:9])}\n{r.stderr[-2500:]}")

def dur(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                 "-of", "csv=p=0", path], capture_output=True, text=True).stdout)

# name, kind, source, in, out, duration, focal (x,y fraction of frame), zoom, captions
#
# Three rules, each learned from a defect:
#  * Never stretch footage past ~1.2x. setpts repeats frames unevenly, and that judder is
#    what reads as "wobble" - far more visible than any zoom artefact.
#  * Never zoom while the content already moves. Video and the cards animate on their own,
#    so the camera is locked for both. Zero geometry change means zero shimmer.
#  * A push must cover at least ~1 pixel per frame. Slower than that and some frames do not
#    move at all while others jump a pixel, which is a visible sawtooth. That caps how long
#    a single still can hold, so long beats are split across two stills instead.
SCENES = [
 ("01title",  "card",  f"{C}/title.webm",   0.5,  4.1,  3.6, (.50,.50), 1.00, []),
 ("02ring",   "phone", f"{V}/phone.webm",   2.3, 10.0,  7.5, (.50,.46), 1.00, []),
 ("03notreal","card",  f"{C}/notreal.webm", 0.5, 10.6, 10.1, (.50,.48), 1.00, []),
 ("04nums",   "card",  f"{C}/nums.webm",    0.6, 13.8, 13.2, (.50,.45), 1.00, []),
 ("05callers","phone", f"{V}/phone.webm",   8.4, 18.0,  9.6, (.50,.37), 1.00, [("c1", 0.4, 9.5)]),
 ("06press",  "still", f"{S}/demo-pressure.png", None, None, 7.3, (.50,.38), 1.21, []),
 ("07money",  "still", f"{S}/demo-pressure.png", None, None, 8.1, (.50,.72), 1.22, [("c4", 0.4, 8.0)]),
 ("08alone",  "still", f"{S}/demo-ruko-button.png", None, None, 7.9, (.50,.70), 1.22, []),
 ("09ruko",   "phone", f"{V}/phone.webm",  18.6, 31.5, 12.9, (.50,.55), 1.00, []),
 ("10speak",  "phone", f"{V}/phone.webm",  29.4, 38.7,  9.4, (.50,.60), 1.00, []),
 ("11elder",  "still", f"{S}/demo-typed.png", None, None, 7.0, (.50,.55), 1.20, [("e1", 0.4, 6.9)]),
 ("12verdict","phone", f"{V}/phone.webm",  35.4, 41.2,  6.9, (.50,.26), 1.00, []),
 ("13vcard",  "still", f"{S}/demo-verdict.png", None, None, 4.8, (.50,.22), 1.14, [("v1", 0.3, 4.7)]),
 ("14button", "still", f"{S}/demo-one-button.png", None, None, 5.3, (.50,.78), 1.15, []),
 ("15ended",  "still", f"{S}/demo-ended.png", None, None, 5.4, (.50,.38), 1.16, []),
 ("16alert",  "wide",  f"{V}/desktop.webm", 32.0, 44.2, 12.5, (.72,.50), 1.00, []),
 ("17lang",   "phone", f"{V}/language.webm", 0.3,  9.4,  9.6, (.50,.42), 1.00, []),
 ("18pa1",    "still", f"{S}/lang-after.png", None, None, 6.0, (.50,.30), 1.17, [("p1", 0.3, 5.9)]),
 ("19pa2",    "still", f"{S}/lang-after.png", None, None, 6.0, (.50,.20), 1.17, [("p2", 0.3, 5.9)]),
 ("20rules",  "card",  f"{C}/rules.webm",   0.6, 14.1, 13.3, (.50,.48), 1.00, []),
 ("21end",    "card",  f"{C}/end.webm",     0.5, 10.9, 10.2, (.50,.50), 1.00, []),
]

BACKDROP = f"{C}/backdrop.png"

for name, kind, src, tin, tout, d, focal, zmax, caps in SCENES:
    out = f"{W}/{name}.mp4"
    args = ["ffmpeg", "-y", "-v", "error"]
    card = kind == "card"
    if not card:
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{d}", "-i", BACKDROP]
    si = 0 if card else 1
    if tin is None:
        args += ["-loop", "1", "-t", f"{d}", "-i", src]
        src_frames, speed = d * FPS, None
    else:
        args += ["-ss", f"{tin}", "-to", f"{tout}", "-i", src]
        src_frames, speed = (tout - tin) * FPS, d / (tout - tin)
    for cap, _, _ in caps:
        args += ["-i", f"{P}/{cap}.png"]

    if card:
        chain = (f"[0:v]fps={FPS},scale=1920:1080:force_original_aspect_ratio=decrease,"
                 f"pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#120f20[v0];")
    else:
        # a captioned scene lifts and shrinks the phone so the caption band sits on clean plate
        ph, py = (800, "20") if caps else (1010, "(H-h)/2")
        chain = (f"[0:v]scale=1920:1080[bgp];"
                 f"[{si}:v]fps={FPS},scale=-2:{ph}[fgp];"
                 f"[bgp][fgp]overlay=(W-w)/2:{py}:shortest=1[v0];")

    # Zoom only on stills. Supersampling puts zoompan's whole-pixel rounding at half an
    # output pixel; the speed below keeps the motion above ~0.6px/frame so it never steps.
    fx, fy = focal
    if zmax <= 1.001:
        chain += "[v0]null[vz]"
    else:
        zstep = (zmax - 1) / max(1.0, src_frames)
        chain += (f"[v0]scale={1920*SS}:{1080*SS}:flags=lanczos,"
                  f"zoompan=z='min(1+{zstep:.8f}*on,{zmax})':d=1"
                  f":x='iw*{fx}-(iw/zoom)/2':y='ih*{fy}-(ih/zoom)/2'"
                  f":s=1920x1080:fps={FPS}[vz]")
    cur = "vz"
    if speed and abs(speed - 1) > 0.005:
        chain += f";[{cur}]setpts={speed:.6f}*PTS,fps={FPS}[vs]"
        cur = "vs"
    for i, (cap, cs, ce) in enumerate(caps):
        ci = si + 1 + i
        nxt = f"cap{i}"
        chain += (f";[{ci}:v]scale=1400:-1[p{i}];"
                  f"[{cur}][p{i}]overlay=(W-w)/2:H-h-14:"
                  f"enable='between(t,{cs},{ce})'[{nxt}]")
        cur = nxt
    chain += (f";[{cur}]trim=0:{d},setpts=PTS-STARTPTS,"
              f"fade=t=in:st=0:d=0.3,fade=t=out:st={d-0.35:.2f}:d=0.35,format=yuv420p[vout]")

    args += ["-filter_complex", chain, "-map", "[vout]", "-t", f"{d}",
             "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-r", str(FPS), out]
    run(args)
    got = dur(out)
    flag = "" if abs(got - d) < 0.12 else f"  <-- WANTED {d}"
    spd = speed or 1.0
    pxf = (zmax - 1) * 1080 / (d * FPS) if zmax > 1.001 else 0.0
    warn = "  <-- TOO SLOW, will sawtooth" if 0 < pxf < 0.95 else ""
    warn += "  <-- JUDDER RISK" if abs(spd - 1) > 0.25 else ""
    print(f"  {name:10s} {got:5.2f}s  speed {spd:.2f}x  zoom {zmax:.2f} "
          f"({pxf:.2f} px/frame){flag}{warn}")

real = [dur(f"{W}/{n}.mp4") for n, *_ in SCENES]
inputs = []
for n, *_ in SCENES:
    inputs += ["-i", f"{W}/{n}.mp4"]

filt, prev, acc, starts = "", "0:v", real[0], [0.0]
for i in range(1, len(SCENES)):
    off = acc - XF
    starts.append(off)
    filt += f"[{prev}][{i}:v]xfade=transition=fade:duration={XF}:offset={off:.4f}[x{i}];"
    prev = f"x{i}"
    acc = off + real[i]
filt = filt.rstrip(";")

run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", filt, "-map", f"[{prev}]",
     "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
     "-r", str(FPS), f"{W}/video.mp4"])
got = dur(f"{W}/video.mp4")
print(f"video track: {got:.1f}s = {int(got//60)}:{int(got%60):02d}")
json.dump({"total": got, "starts": {SCENES[i][0]: round(starts[i], 2) for i in range(len(SCENES))}},
          open(f"{W}/timeline.json", "w"), indent=1)
