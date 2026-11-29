# Ruko — Round 2 submission status

**Wispr “India Runs on Voice” · Everyday access track · 29 Nov 2026**

| Artefact | Path | State |
| --- | --- | --- |
| Launch film | `docs/ruko-demo.mp4` | ✅ 2:46 · 1080p30 · H.264 + AAC 48 kHz · −14.0 LUFS · −1.4 dBTP · 31 MB |
| Pitch deck | `docs/ruko-pitch.pdf` | ✅ 8 pages · 1920×1080 landscape |
| Live demo | https://ruko-eight.vercel.app | ✅ |
| Source | https://github.com/himanshu007-creator/ruko | ✅ |

---

## What changed in the product for this submission

Two things were found while filming and were fixed, not papered over.

1. **The scripted fraudster used the browser's robot voice.** The demo now speaks his lines through
   Sarvam Bulbul v3 (`varun`, the deep/dramatic voice), via a named `voice: "caller"` role on
   `/api/tts` — the client never gets to name a Sarvam speaker. Falls back to browser speech when
   no Sarvam key is set.

2. **The screen did not follow the elder into Punjabi.** `ui()` resolved every language to Hindi or
   English (`UI[key][lang === "hi-IN" ? "hi" : "en"]`), so an elder answering in Punjabi heard
   Punjabi but read **“SCAM”, “Done”, “Type”** in English. The README claimed otherwise. Fixed:
   all 80 UI strings, 11 playbook labels, 11 verdict facts and 15 signal chips now have hand-written
   Punjabi, and `tests/i18n.test.ts` asserts both the Punjabi and the English fallback.

Tests went 134 → 139. `tsc --noEmit` and `eslint` are clean.

---

## How the film was made

| Layer | How |
| --- | --- |
| Footage | Playwright drove the real app in Docker. Every step waits on a DOM assertion, never a timer, because each Ruko reply is gated on TTS and the four scripted caller lines take anywhere from 6 s to 40 s. |
| Narration | Cartesia `sonic-3.6`, voice *Michelle*, speed 0.92. 13 scenes, one WAV each. |
| In-world voices | Sarvam Bulbul v3 — `varun` for the fraudster (plus a telephony band-pass), `priya` for Ruko, `ishita` for Kamla. This is the voice the product actually ships with. |
| Music | Synthesised with numpy (`scripts/film/music.py`). Licence-clean, no third-party track. |
| Cards & captions | Rendered in Chrome from `scripts/film/cards.html`. This ffmpeg has **no** `drawtext`/libass, so captions are transparent PNG plates composited with `overlay`. |
| Cut | ffmpeg. `xfade` cross-dissolves, music sidechain-ducked, two-pass `loudnorm`. |

### Three defects found by watching it back, and what fixed them

1. **Judder, which read as "wobble".** Several scenes stretched their source footage 2.0–2.3×
   with `setpts`, which repeats frames unevenly. Every video scene now takes a source segment
   close to its own length — nothing exceeds 1.19× — and a feature tracker confirms locked
   footage holds a single pixel position across frames.
2. **Sawtooth on the slow push-ins.** `zoompan` rounds its crop to whole pixels, so a push
   slower than about one pixel per frame leaves some frames stationary and others jumping —
   a visible zigzag. Pushes now run at ≥0.98 px/frame, the frame is supersampled 2× before
   `zoompan`, and `cut.py` prints px/frame per scene and warns below 0.95. Long still beats are
   split across two shorter stills rather than slowed down.
3. **The narrator talked over the fraudster.** Each scene now carries exactly one voice.
   `audio.py` builds the schedule, auto-spaces every line to a minimum 0.18 s gap, prints it,
   and refuses to render if anything still overlaps or runs past the cut.

Zooms are now used only where they mean something — pushing into the RUKO button, the verdict
card, the Punjabi screen. Video and card scenes are locked off, because the content already moves.

Rebuild: `node scripts/film/voice.mjs generate michelle` → `node scripts/film/inworld.mjs` →
`python3 scripts/film/music.py` → shoot → `python3 scripts/film/cut.py` → `python3 scripts/film/audio.py`.

---

## What could still go wrong

- **The film shows the web prototype, not an Android dialer.** Only the default phone app
  (`ROLE_DIALER`) can actually hold a call. A judge who knows Android will ask. The deck answers it
  on page 7 and does not hide it.
- **The family alert reads “Telegram key not set · preview” on camera.** That is the honest state —
  no Telegram credentials are configured. It was not faked.
- **100 % caught / 0 % false alarms is measured against stories we wrote ourselves.** Both the deck
  and the README say so on the same page as the number. No elder has used Ruko on a real call.
- **Eight of the eleven languages still show an English screen.** Hindi, English and Punjabi are
  written; Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Tamil and Telugu are not. Machine
  translating them unreviewed into a product elders rely on in a crisis would be worse than English.
- **Two figures in the repo were uncited** and were replaced with sourced ones: 149 million Indians
  aged 60+ (UNFPA/IIPS, *India Ageing Report 2023*) and the absence of “digital arrest” from Indian
  law (I4C advisory, cybercrime.gov.in; PIB Fact Check). **No cost-per-call figure is claimed** —
  none exists in the repo and inventing one would be fabrication.
- **The video is 45 MB.** Under GitHub's 50 MB warning, but close. If it grows, raise `crf` in
  `scripts/film/cut.py`.

---

## Still to do, by hand

- [ ] Upload `docs/ruko-demo.mp4` to YouTube (copy below). Claude cannot upload — publishing is
      the owner's call.
- [ ] Paste the YouTube link into the Round 2 submission form, with the repo and live links.
- [ ] Post to LinkedIn, links in the first comment.
