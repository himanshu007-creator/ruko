<p align="center">
  <img src="src/app/icon.svg" width="88" alt="Ruko mascot">
</p>

<h1 align="center">Ruko</h1>
<p align="center"><b>A stop button inside every phone call.</b><br>
Touch it. The scammer goes on hold. You speak, in your language. Ruko tells you the truth, and tells your family.</p>
<p align="center">Wispr Hackathon · Everyday access track · v2.0.0</p>

![Landing page](docs/screenshots/landing.png)

Fraudsters call older people in India, claim to be police or CBI, and say the person is under
"digital arrest". They demand that the person stay on the call, tell nobody, and send money.
From 2022 to May 2026 people filed **2,97,727** digital-arrest complaints and lost **₹4,057.7 crore**.

Ruko moves the second opinion *inside the call*. The caller hears *"Please stay on the line. We are
checking the information."* and goes on hold. The elder tells Ruko what was said. Ruko asks at most three
short questions, decides with **fixed rules (not a guess)**, speaks the verdict slowly, and alerts the family.

This repository is the **working web prototype**. It simulates the phone call and the hold. The
production design is a native Android dialer (see [Production path](#production-path-android)).

---

## Run it: one command, no keys

```bash
docker compose up --build
```

Open **http://localhost:3000** for the landing page, or **http://localhost:3000/demo** for the live demo.
No `.env` file and no API keys are needed.

Without Docker (Node 24 + pnpm):

```bash
pnpm install
pnpm build && pnpm start        # http://localhost:3000
# or: pnpm dev
```

## Try it in 60 seconds

Best on your phone: there, the screen *is* the elder's phone.

![Mobile flow](docs/screenshots/mobile-flow.png)

1. Open `/demo` and touch **Get a scam call** (धोखे वाली कॉल लें). The phone rings.
2. **Slide to answer.** A fake CBI officer speaks four lines by himself.
3. Touch the big red **RUKO** button. The caller goes on hold and hears only the hold message.
4. Tell Ruko what happened. Speak, or touch the keyboard icon and type:
   *"Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang raha hai."*
5. **धोखा · SCAM.** Ruko says the one fact that matters ("Indian law has no digital arrest"), and Rahul's phone gets the alert.
6. Try **Return to call**. After a scam verdict it needs a second touch, then shows one sentence to say and **Block this number**.
7. Touch RUKO again and say *"maine paise bhej diye"*. The **Golden Hour** screen opens: Call 1930, call the bank, call family.
8. Back home, try **Get a courier call**: a delivery OTP is **CAN BE A SCAM**, never SCAM.

Also try **Check a call** (after a WhatsApp call), the **hand** icon (answer with five yes/no buttons),
the **Demo remote** at the top of the phone (play the scammer yourself: video call, international number,
number from a web search, caller hangs up), and turning off the network (the same rules run in the browser).

On a desktop the phone sits in the middle, the scammer's remote on the left and Rahul's phone on the right.

![Desktop demo](docs/screenshots/demo-desktop.png)

---

## What keys add

| | No keys (default) | With keys |
| --- | --- | --- |
| **Listen** | Browser speech recognition (Chrome, Edge, Safari), plus typing and buttons | **auricle** Rust/WASM VAD in the browser → **Groq Whisper** (`whisper-large-v3`) or **Sarvam Saaras** |
| **Extract facts** | Keyword rules: Devanagari, Roman Hindi, English, some regional; negation-aware | One LLM call per turn, strict JSON schema: **Groq `openai/gpt-oss-120b`** or any OpenAI-compatible API. Keywords stay as a safety net |
| **Decide** | **Fixed rules** in `src/lib/risk/engine.ts` | The same fixed rules. The LLM never decides |
| **Speak** | Browser voice at pace 0.85 | Sarvam **Bulbul v3** |
| **Family alert** | Hindi + English alert shown on Rahul's phone, "Telegram key not set" | Sent with the Telegram Bot API |

The demo shows what powers it ("Ears: Groq Whisper + auricle VAD", "Facts: Keyword rules"…) without ever sending a key to the browser.

### Deploy on Vercel with a Groq key (for judging)

1. Import the repository in Vercel (framework: Next.js, region `bom1` from `vercel.json`).
2. Add the key as a **Sensitive** environment variable, not in any file:
   ```bash
   vercel env add GROQ_API_KEY production --sensitive
   vercel env add SESSION_SECRET production --sensitive   # any long random string
   ```
   or Dashboard → Project → Settings → Environment Variables → mark **Sensitive**.
3. Redeploy. `/api/config` now reports `"llm":"groq","stt":"groq"`.

The key is read only by server code (`src/server/config.ts`, which imports `server-only`). It never has a
`NEXT_PUBLIC_` prefix, never appears in the client bundle, and never leaves the server except in the
`Authorization` header to Groq. Sessions are sealed into AES-256-GCM tokens, so every Vercel function
instance can serve every turn. There's no database.

All variables are listed in [`.env.example`](.env.example). For Docker, put them in `.env` or your shell.

---

## Patient with slow speakers

Elders pause mid-sentence: *"woh bola ki… … aur phir…"*. v1 answered after 1 s of silence and cut them off.
v2 never does (`src/lib/dialog/turn.ts`, `src/client/turnAssembler.ts`):

- It waits **2 s** of silence before answering, **3.5 s** when the last word is a connector ("aur", "ki", "phir", "और", "and", "um"…), and **3 s** after a very short start.
- Any new sound cancels the countdown. Pauses join into **one** turn, up to 45 s.
- A gold ring fills slowly while Ruko waits: *"Take your time… say more, or touch Done"*. **Done / बस** answers at once.
- Ruko never talks while the elder talks. Touch the orb to skip Ruko's speech. Pace 0.85, or 0.7 after "slower".
- The same rules apply to every listener: auricle, our fallback energy VAD, and browser speech.

## How it decides

```
 elder's words ──► fact extraction ──► 15 facts (Signals) ──► risk engine ──► verdict + one fact
                   LLM (strict JSON)                          pure function     SCAM / CAN BE / NO KNOWN PATTERN
                   or keyword rules                           no LLM, no random never "safe"
```

| Rule | Condition → **SCAM** |
| --- | --- |
| H1 | Police / CBI / ED / customs / court / TRAI / DoT **and** (money **or** secrecy **or** "don't disconnect") |
| H2 | A request for an OTP, PIN, password or Aadhaar number, **except** a plain courier delivery OTP (→ CAN BE A SCAM) |
| H3 | A remote-app request (AnyDesk, screen share, APK) |
| H4 | Payment by gift card or crypto |
| H5 | A drugs-in-a-parcel threat |
| H6 | A relative in danger **and** a money request |

**Otherwise, a score:**
- money +3, secrecy +3, stay-on-call +3
- threat +2, fake documents +2, international +2, number from a web search or SMS link +2
- urgency +1, an authority +1, video call +1, not in contacts +1
- in contacts −1, number from a bill or saved contact −2

**6 or more is SCAM, 3–5 is CAN BE A SCAM, 2 or less is NO KNOWN PATTERN.** Then Ruko names one of 9 scam patterns and says its one calm fact.

**Dialogue:**
- At most 3 questions, one at a time, never repeated. Each has Yes / No / Not sure buttons.
- Voice commands: *phir se*, *dhire*, *call kaato*, *Rahul ko phone karo*, *1930*, *bhej diye*. *wapas jao* is blocked by voice after a scam verdict.
- Negation is respected: "paise **nahi** maange" is not a money request.

## Tests

```bash
pnpm test        # 111 unit, dialogue, server and evaluation tests (Vitest)
pnpm eval        # prints the evaluation table
pnpm typecheck && pnpm lint
```

| Gate (29 scam stories, 12 genuine calls, keyless path) | Target | Result |
| --- | --- | --- |
| Scams detected | ≥ 90 % | **100 %** |
| Genuine calls marked SCAM | ≤ 10 % | **0 %** |
| Correct scam pattern named | ≥ 80 % | **100 %** |

v2 adds tests for:
- patient turn-taking (a pause mid-story gives one turn, not two)
- sealed session tokens (tamper, wrong key)
- provider resolution (Groq only, explicit LLM key wins, no keys)
- the Groq Whisper request
- the after-call family alert

The browser flows were checked end to end with Playwright on desktop, Pixel 7 and iPhone 13 viewports (scam call, courier call, touch mode, offline, Golden Hour), with no console errors.

## Design and performance

- **Visual:**
  - Lottie animations are made in code (`pnpm lottie`, see `scripts/lottie/`). There's a mascot with five states (idle, listening, thinking, alert, happy), plus hold music, alert sent and a heartbeat.
  - Animated icons come from LottieFiles **Generative Icons**.
  - Transitions use **Motion**. The RUKO button morphs into the hold screen.
  - Base components are **shadcn/ui** (drawer, switch).
- **Fast:**
  - `/` and `/demo` are prerendered static pages. Only small client islands hydrate.
  - Motion loads its features lazily.
  - The Lottie engine (dotLottie WASM, self-hosted) and auricle load on first use.
  - Fonts are self-hosted by `next/font`.
  - `/lottie/*` and `/generative-icons/*` are served with `Cache-Control: immutable`.
- **Feels like a phone:**
  - It's full screen on mobile, with safe-area insets.
  - Slide to answer, a synthesised ringtone, vibration and wake lock.
  - Notifications drop in from the top.
  - It installs as a PWA.

## Accessibility

- Ruko's text is 18–30 px and buttons are 56–72 px high. The RUKO button is 140 px, or 172 px and breathing for unknown numbers.
- Verdicts use colour, an icon and a word together. Ruko **never uses green**, because green means "safe".
- Every voice action has a button: Yes, No, Not sure, Repeat, Slower, Done, Disconnect, Return, Call family, 1930, I already paid.
- There are no time limits. After 10 s of silence Ruko asks one yes/no question; after 20 s the buttons are highlighted.
- Captions are a polite live region and the verdict is an assertive alert.
- `prefers-reduced-motion` stops all animation, and Lottie shows a still pose.
- Disconnect is always red and on the left.

## Privacy

- Ruko never captures the caller. It listens only while the call is on hold.
- No database. A session is sealed into its own token for 30 minutes and holds extracted facts only. No audio or transcript is stored, and logs carry no text, names or numbers.
- All keys stay on the server. Requests are rate-limited.

## Architecture

```
Browser: landing (static) · /demo (static shell + client app)
  src/client/useRuko.ts     the call flow, offline fallback (same rules run in the browser)
  src/client/listener.ts    auricle VAD │ energy VAD │ Web Speech  ─► TurnAssembler (patient turns)
  src/lib/*                 engine, keywords, dialogue, templates (pure, shared with the server)
        │ HTTPS (JSON / WAV)
Next.js server (one container, or Vercel functions)
  POST /api/session · /api/session/:id/turn · /answers · /event · /api/tts · /api/alert · GET /api/config
  STT (Sarvam │ Groq Whisper) → facts (Groq │ OpenAI-compatible │ keywords) → rules → dialogue
  sealed AES-GCM session tokens · rate limits · no transcripts
```

## Production path (Android)

Only the **default phone app** (`ROLE_DIALER`) gets Android's `InCallService` with `Call.hold()` and `setMuted()`.
So production Ruko is a small Kotlin / Jetpack Compose dialer whose in-call screen carries the Ruko button.
It works like this:
1. It plays the hold message on the loudspeaker.
2. It calls `hold()`, falling back to mute.
3. It checks `AudioRecordingConfiguration.isClientSilenced()`.
4. It records the elder with `AudioRecord` and a VAD.

It calls the **same server API** as this prototype. The full design is in [`Plan.MD`](Plan.MD).

## Documents

- [`Round1.MD`](Round1.MD): the problem and the voice-first product
- [`round1.2.md`](round1.2.md): the builder prompt, with the four corrections
- [`round1.3.md`](round1.3.md): impact and how we'd know it worked
- [`Plan.MD`](Plan.MD): full HLD / LLD / test design, including the Android app
- [`CHANGELOG.md`](CHANGELOG.md): what changed in v2

Helplines: **1930** (National Cyber Crime Helpline) · https://cybercrime.gov.in
