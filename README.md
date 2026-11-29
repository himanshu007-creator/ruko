<p align="center">
  <img src="src/app/icon.svg" width="92" alt="Ruko">
</p>

<h1 align="center">Ruko</h1>

<p align="center">
  <b>A stop button inside every phone call.</b><br>
  Touch it. The scammer goes on hold. You speak, in your language.<br>
  Ruko tells you the truth, and tells your family.
</p>

<p align="center">
  <a href="https://ruko-eight.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-ruko--eight.vercel.app-E5383F?style=for-the-badge&logo=vercel&logoColor=white"></a>
  <a href="https://github.com/himanshu007-creator/ruko"><img alt="Source" src="https://img.shields.io/badge/source-github.com%2Fhimanshu007--creator%2Fruko-17142A?style=for-the-badge&logo=github&logoColor=white"></a>
</p>

<p align="center">
  <img alt="Tests" src="https://img.shields.io/badge/tests-139%20passing-1a7f37?style=flat-square">
  <img alt="Scams caught" src="https://img.shields.io/badge/scams%20caught-100%25-1a7f37?style=flat-square">
  <img alt="False alarms" src="https://img.shields.io/badge/false%20alarms-0%25-1a7f37?style=flat-square">
  <img alt="Languages" src="https://img.shields.io/badge/languages-11-6E56CF?style=flat-square">
  <img alt="Accessibility" src="https://img.shields.io/badge/WCAG%202.2-AA-6E56CF?style=flat-square">
  <br>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.4-000?style=flat-square&logo=nextdotjs">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Groq" src="https://img.shields.io/badge/Groq-gpt--oss--120b-F55036?style=flat-square">
  <img alt="Sarvam" src="https://img.shields.io/badge/Sarvam-Saaras%20%2B%20Bulbul-FF7A00?style=flat-square">
  <img alt="Runs without keys" src="https://img.shields.io/badge/runs%20without%20keys-yes-1a7f37?style=flat-square">
</p>

<p align="center"><sub>Wispr Hackathon · Everyday access track · v3</sub></p>

![Ruko landing page](docs/screenshots/landing.png)

---

## The problem

Fraudsters call older people in India, claim to be police or CBI, and tell them they are under
"digital arrest". Stay on the call. Tell nobody. Send money.

![Digital arrest in numbers](docs/screenshots/stats.png)

Indian law has no such thing as a digital arrest. Fear and isolation do the work. The victim has
nobody to ask **during** the call, which is the only twenty minutes that matter.

Existing defences miss this case. Truecaller checks the number, not the person, so a new SIM
defeats it. Google's on-device scam detection in India runs only on Pixel 9 and newer.

## What Ruko does

Ruko moves the second opinion *inside* the call.

![One touch, then just talk](docs/screenshots/how-it-works.png)

The caller hears *"Please stay on the line. We are checking the information."* and goes on hold.
The elder says what happened, in any of 11 languages. Ruko asks at most three short questions,
decides with **fixed rules — never a guess** — speaks the verdict slowly, and alerts the family.

![Incoming call and the RUKO button](docs/screenshots/the-moment.png)

This repository is the **working web prototype**. It simulates the phone call and the hold. The
production design is a native Android dialer — see [Production path](#production-path-android).

---

## Run it: one command, no keys

```bash
docker compose up --build
```

Open **<http://localhost:3000>** for the landing page, or **`/demo`** for the live demo.
No `.env` file and no API keys are needed.

<details>
<summary>Without Docker (Node 24 + pnpm)</summary>

```bash
pnpm install
pnpm build && pnpm start     # http://localhost:3000
# or: pnpm dev
```
</details>

## Try it in 60 seconds

Best on your phone: there, the screen *is* the elder's phone.

1. Open `/demo` and touch **Get a scam call** (धोखे वाली कॉल लें). The phone rings.
2. **Slide to answer.** A fake CBI officer speaks four lines by himself.
3. Touch the big red **RUKO** button. The caller goes on hold and hears only the hold message.
4. Tell Ruko what happened. Speak, or touch the keyboard icon and type:
   *"Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang raha hai."*
5. **धोखा · SCAM.** Ruko says the one fact that matters, and Rahul's phone gets the alert.
6. There is now **one** big button: *अभी फ़ोन काटिए*. Everything else sits behind **Other choices**.
7. Hang up. The closing screen says what happened, who was told, and what to do next.
8. Back home, try **Get a courier call**: a delivery OTP is **CAN BE A SCAM**, never SCAM.

Also try **Check a call** (after a WhatsApp call), the **hand** icon (five yes/no buttons), the
**Demo remote** at the top of the phone (video call, international number, number from a web
search, caller hangs up), and turning off the network — the same rules run in the browser.

---

## It follows the elder, not the profile

An elder whose son set the phone up in Hindi may answer in Punjabi. Ruko switches to the language
they actually spoke: the reply, the voice, and the next round of speech recognition, in all 11
languages. The switch happens before the turn is processed, so nothing is ever half-switched.

The **screen** follows in Hindi, English and Punjabi, which are hand-written
(`src/lib/i18n.ts`, `src/lib/risk/playbooks.ts`). For the other eight languages Ruko still answers
and speaks in that language, but the buttons and labels stay English until someone writes them.
That is a real gap, not a rounding error, and `tests/i18n.test.ts` asserts it so it cannot
silently change.

```
profile says hi-IN

elder says   "somebody called and said he is a customs officer about a parcel"
             -> en-IN  "This is a scam. Customs and police do not settle a parcel case on a call."

elder says   "ਮੈਨੂੰ ਪੁਲਿਸ ਵਾਲੇ ਨੇ ਫ਼ੋਨ ਕੀਤਾ ਤੇ ਕਿਹਾ ਪੈਸੇ ਭੇਜੋ"
             -> pa-IN  "ਇਹ ਠੱਗੀ ਹੈ। ਭਾਰਤੀ ਕਾਨੂੰਨ ਵਿੱਚ ਕੋਈ ਡਿਜ਼ੀਟਲ ਗਿਰਫ਼ਤਾਰੀ ਨਹੀਂ ਹੈ।"
```

Three layers of evidence (`src/lib/extract/language.ts`):

| Layer | Covers |
| --- | --- |
| The speech engine's own detection | Whatever Saaras reports when asked to detect |
| **Script** | 8 of the 11 languages have a script of their own, so one character settles it |
| **Marker words** | The two ambiguous pairs: Devanagari (Hindi/Marathi), Latin (English/Hinglish) |

*"Ye CBI wala paise maang raha hai"* is written in Latin letters but it is **Hindi**, and
answering that elder in English would be wrong. Ruko refuses to guess on silence, a single word
or digits, and the language button is always there as an override.

## Patient with slow speakers

Elders pause mid-sentence: *"woh bola ki… … aur phir…"*. v1 answered after 1 s of silence and cut
them off. It never does now (`src/lib/dialog/turn.ts`, `src/client/turnAssembler.ts`):

- It waits **2 s** of silence, **3.5 s** when the last word is a connector ("aur", "ki", "phir",
  "और", "and", "um"…), and **3 s** after a very short start.
- Any new sound cancels the countdown. Pauses join into **one** turn, up to 45 s.
- A gold ring fills slowly while Ruko waits: *"Take your time… say more, or touch Done"*.
- Ruko never talks while the elder talks. Touch the orb to skip its speech.

---

## How it decides

```
 elder's words ──► fact extraction ──► 15 facts ──► risk engine ──► verdict + one fact
                   LLM (strict JSON)                pure function   SCAM / CAN BE / NO PATTERN
                   or keyword rules                 no LLM, no random        never "safe"
```

**Hard rules → SCAM** (`src/lib/risk/engine.ts`):

| Rule | Condition |
| --- | --- |
| H1 | Police / CBI / ED / customs / court / TRAI / DoT **and** (money **or** secrecy **or** "don't disconnect") |
| H2 | A request for an OTP, PIN, password or Aadhaar number — **except** a plain courier delivery OTP |
| H3 | A remote-app request (AnyDesk, screen share, APK) |
| H4 | Payment by gift card or crypto |
| H5 | A drugs-in-a-parcel threat |
| H6 | A relative in danger **and** a money request |

**Otherwise a score:** money +3, secrecy +3, stay-on-call +3, threat +2, fake documents +2,
international +2, number from a web search or SMS link +2, urgency +1, an authority +1, video
call +1, not in contacts +1, in contacts −1, number from a bill or saved contact −2.
**6+ = SCAM, 3–5 = CAN BE A SCAM, ≤2 = NO KNOWN PATTERN** — which still ends with *"do not pay
before you talk to your family"*. The same engine runs in the browser when the server cannot be
reached.

### Four corrections to the original plan

1. **Delivery OTP.** Indian couriers ask for one on every parcel. A hard rule on OTP alone marks
   every genuine delivery as fraud. That case is the middle verdict, never SCAM.
2. **Number source.** An elder who finds a fake helpline in a web search and dials it is the
   classic victim. The source of the number is a fact: a search result or an SMS link raises the
   risk, a saved contact or a printed bill lowers it.
3. **Video calls.** The fraudster is watching. Ruko stays silent: captions and vibration only.
4. **Safe exit.** Returning to a scam call gives the elder one sentence to say, and a Block action.

---

## What Ruko refuses to do

![Privacy promises](docs/screenshots/promises.png)

- Ruko **never captures the caller**. It listens only while the call is on hold.
- There is **no database**. A session lives in a sealed token for 30 minutes and holds extracted
  facts only. No audio, no transcript. Logs carry no text, names or numbers.
- The caller's number goes to exactly one place: the family alert, so the family can report it.
- All keys stay on the server, and sessions are sealed with AES-256-GCM.

## Accessibility

Built for a 68-year-old with presbyopia, a tremor, and a phone her son set up.

- Text is 20 px or more, captions 24 px, the verdict title 30 px. Buttons are 56–72 px high, and
  the in-call RUKO button is 120 px (200 px for unknown numbers).
- Contrast is 7:1. Verdict colours are red / amber / blue, always with an icon **and** a word.
  **Never green**, because green means "safe" and Ruko never says safe.
- Every voice action has a button: Yes, No, Not sure, Repeat, Slower, Disconnect, Return, Call
  family, 1930, I already paid.
- No time limits. 10 s of silence asks one yes/no question; at 20 s the buttons are highlighted.
- Captions are a polite live region, the verdict an assertive alert. `prefers-reduced-motion`
  stops all animation. A SCAM verdict vibrates 400-200-400 ms.
- After the verdict there is **one** action. Fear narrows attention, and a frightened person does
  not read a menu.

The research behind these numbers, and the Android audio traps waiting for the native build, are
in [`app-gotchas.md`](app-gotchas.md).

---

## What keys add

Ruko runs with **no keys at all**. Keys only change how it hears and speaks.

| | No keys (default) | With keys |
| --- | --- | --- |
| **Listen** | Browser speech recognition, plus typing and buttons | **auricle** Rust/WASM VAD → **Sarvam Saaras v3** (`codemix`) or **Groq Whisper** |
| **Extract facts** | Keyword rules: Devanagari, Roman Hindi, English; negation-aware | One LLM call per turn, strict JSON: **Groq `gpt-oss-120b`** or any OpenAI-compatible API |
| **Decide** | **Fixed rules** | **The same fixed rules.** The LLM never decides |
| **Speak** | Browser voice at pace 0.85 | **Sarvam Bulbul v3** |
| **Family alert** | Shown on Rahul's phone in the demo | Sent with the Telegram Bot API |

Every variable is listed in [`.env.example`](.env.example). Copy it to `.env` and fill in what
you have.

### Deploy on Vercel

```bash
vercel env add GROQ_API_KEY production --sensitive
vercel env add SARVAM_API_KEY production --sensitive
vercel env add SESSION_SECRET production --sensitive   # any long random string
vercel --prod
```

`GET /api/config` then reports `{"stt":"sarvam","tts":"sarvam","llm":"groq"}`. Keys are read only
by server code (`src/server/config.ts`, which imports `server-only`), never carry a
`NEXT_PUBLIC_` prefix, and never reach the browser. Region `bom1` is set in `vercel.json`.

---

## Tests

```bash
pnpm test        # 139 unit, dialogue, language, i18n and evaluation tests
pnpm eval        # prints the evaluation table
pnpm typecheck && pnpm lint
```

The evaluation set (`tests/stories.ts`) has **29 scam stories** covering all 8 patterns and
**12 genuine calls**, told the way an older person speaks: out of order, mixed Hindi and English,
some in romanised Tamil, Bengali and Marathi. It runs the full dialogue on the keyless keyword
path — the weakest configuration, with no LLM.

| Gate | Target | Result |
| --- | --- | --- |
| Scams detected | ≥ 90 % | **100 %** |
| Genuine calls marked SCAM | ≤ 10 % | **0 %** |
| Correct pattern named | ≥ 80 % | **100 %** |

> The stories were written by the team, so this measures the rules, not real-world accuracy.
> A field pilot is described in [`round1.3.md`](round1.3.md).

---

## Architecture

```
┌──────────────────────── Browser (the judge's screen) ───────────────────────┐
│  Caller panel          Elder's phone (simulated)             Family's phone  │
│  6 scam lines  ──────► in-call screen · RUKO · hold message ──► alert preview│
│                        Ruko panel: captions, verdict, one action             │
│                        Golden Hour (offline) · touch mode                    │
│  src/lib/*  (the same rules run here when the server is unreachable)         │
└───────────────┬──────────────────────────────────────────────────────────────┘
                │ HTTPS (JSON / multipart)
┌───────────────▼──────────── Next.js server (one container) ─────────────────┐
│  POST /api/session       POST /api/session/:id/turn   (text or WAV)          │
│  POST /api/session/:id/answers    POST /api/session/:id/event                │
│  POST /api/tts    POST /api/alert    GET /api/config    GET /api/health      │
│                                                                              │
│  STT → detect language → extract facts → risk engine → dialogue → reply      │
│  stateless sealed sessions · AES-256-GCM · rate limits · no transcripts      │
└──────┬────────────────────────┬──────────────────────────┬──────────────────┘
       ▼                        ▼                          ▼
  Sarvam Saaras/Bulbul    Groq / OpenAI-compatible    Telegram Bot API
  (optional)              (optional)                  (optional)
```

```
src/
  lib/          shared, pure TypeScript (runs on the server and in the browser)
    risk/         engine.ts (rules + score), playbooks.ts (9 patterns, facts, sources)
    extract/      keywords.ts (multilingual, negation-aware), language.ts (which language)
    dialog/       manager.ts (state machine), turn.ts (patience), templates.ts (replies)
    alert.ts      bilingual family alert text
  server/       config, sealed sessions, llm, groq, sarvam, telegram
  client/       useRuko.ts (flow), listener.ts, vad.ts, browserSpeech.ts, scenarios.ts
  components/   demo/ (phone, screens, parts), motion/ (Lottie, mascot, icons), landing/
  app/          page.tsx, demo/, and the API routes
tests/          risk, keywords, dialog, turn, language, server, eval (+ stories.ts)
```

## Production path (Android)

Only the **default phone app** (`ROLE_DIALER`) gets Android's `InCallService` with `Call.hold()`
and `setMuted()`. An overlay on top of another dialer cannot hold the call, so the caller would
hear the elder talking to Ruko. Production Ruko is therefore a small Kotlin / Jetpack Compose
dialer whose in-call screen carries the Ruko button. It plays the hold message on the loudspeaker
(the microphone carries it to the caller), calls `hold()` with a mute fallback, checks
`AudioRecordingConfiguration.isClientSilenced()`, and records with `AudioRecord` + Silero VAD.
It calls the **same server API** as this prototype.

The full design — device-mode probe, spikes, test plan — is in [`Plan.MD`](Plan.MD). The traps
are in [`app-gotchas.md`](app-gotchas.md).

## Documents

| File | What's in it |
| --- | --- |
| [`Round1.MD`](Round1.MD) | The problem and the voice-first product |
| [`round1.2.md`](round1.2.md) | The builder prompt, with the four corrections |
| [`round1.3.md`](round1.3.md) | Impact, and how we would know it worked |
| [`app-gotchas.md`](app-gotchas.md) | Android, audio, speech and elderly-accessibility traps |
| [`Plan.MD`](Plan.MD) | Full HLD / LLD / test design, including the Android app |

---

<p align="center">
  <b>Scammed? Call 1930</b> · <a href="https://cybercrime.gov.in">cybercrime.gov.in</a><br>
  <sub>Ruko is a prototype, not a real phone app. It gives no legal or financial advice.</sub>
</p>
