```
 ____        _
|  _ \ _   _| | _____
| |_) | | | | |/ / _ \     A "stop" button inside every phone call.
|  _ <| |_| |   < (_) |    Touch. The caller waits. You speak. Ruko answers.
|_| \_\\__,_|_|\_\___/     Wispr Hackathon · Everyday access track
```

# Ruko

Fraudsters call older people in India, claim to be police or CBI, and say the person is under
"digital arrest". They demand that the person stay on the call, tell nobody, and send money.
From 2022 to May 2026 people filed 2,97,727 digital-arrest complaints and lost ₹4,057.7 crore.

**Ruko moves the second opinion inside the call.** The elder touches one big button. The caller
hears *"Please stay on the line. We are checking the information."* and goes on hold. The elder
tells Ruko what was said, in Hindi, English, Hinglish or 9 more Indian languages. Ruko asks at most
three short questions, decides with **fixed rules (not a guess)**, speaks the verdict slowly, and
alerts the family.

This repository is the **working web prototype**. It simulates the phone call and the hold. The
production design is a native Android default-dialer app (see [Production path](#production-path-android)).

---

## Run it (one command, no keys)

```bash
docker compose up --build
```

Open **http://localhost:3000**. That's all. No `.env` file and no API keys are needed.

Without Docker (Node 24 + pnpm):

```bash
pnpm install
pnpm build && pnpm start        # http://localhost:3000
# or: pnpm dev
```

### What works without keys, and what keys add

| Feature | No keys (default) | With keys (`.env`, see `.env.example`) |
| --- | --- | --- |
| Listen to the elder | Browser Web Speech API (Chrome / Edge), plus a type box and Yes/No buttons | Sarvam **Saaras v3** speech-to-text, `codemix` mode for Hinglish, on our own Web Audio VAD |
| Speak to the elder | Browser `speechSynthesis` at pace 0.85 | Sarvam **Bulbul v3** text-to-speech, pace 0.85 (0.7 after "slower") |
| Extract facts | Keyword rules: Devanagari, Roman Hindi, English, some regional; negation-aware | One LLM call per turn (any OpenAI-compatible API), temperature 0, strict JSON schema; keywords are the fallback |
| Decide the verdict | **Fixed rules in `src/lib/risk/engine.ts`** | Same fixed rules (the LLM never decides) |
| Family alert | Full Hindi + English alert shown on "Rahul's phone" with "Telegram key not set" | Sent through the Telegram Bot API |
| Tier 2 languages (bn, gu, kn, ml, mr, od, pa, ta, te) | UI and speech-recognition language switch, replies in English | Replies translated once by the LLM and cached |

The top of the page shows badges with the mode of each feature.

---

## Try it in 60 seconds

1. Click **Call the elder as a scammer**, then **Answer** on the phone.
2. Click two or three caller lines ("Fake CBI officer", "Send money", …). The browser speaks them.
3. Touch the big red **RUKO** button. The caller panel shows that the caller hears only the hold message, then nothing.
4. Tell Ruko what happened. Speak in Chrome, or type:
   *"Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang raha hai."*
5. Ruko says: **"यह धोखा है। This is a scam. Indian law has no digital arrest. Police never ask for money on a call. Touch the red button to disconnect."** The family alert appears on the right.
6. Try **Return to call**. After a HIGH verdict it needs a second touch, and the phone then shows one sentence to say: *"I will call the police station myself."* plus **Block this number**.
7. Touch RUKO again and type *"maine paise bhej diye"*. The **Golden Hour** screen opens (Call 1930, Call my bank, Call family) and a "MONEY SENT" alert goes to the family.
8. Then try **Call as a genuine courier**: a delivery OTP gives **MEDIUM**, never HIGH, with *"Give a delivery OTP only at your door. Never give a bank OTP."*

Also try: **Check a call** on the home screen (after a call or a WhatsApp call), **Use buttons instead**
(touch mode, five yes/no questions), the **Video call** switch (Ruko stays silent and uses only captions and
vibration), the **Caller hangs up** button (Ruko continues: "The caller disconnected. Tell me the rest."),
and turning off the network in DevTools (the same rules run in the browser).

---

## How it decides

```
 elder's words ──► fact extraction ──► 15 facts (Signals) ──► risk engine ──► verdict + one fact
                   LLM (strict JSON)                          pure function     HIGH / MEDIUM / LOW
                   or keyword rules                           no LLM, no random never "safe"
```

**Hard rules → HIGH** (`src/lib/risk/engine.ts`):

| Rule | Condition |
| --- | --- |
| H1 | Police / CBI / ED / customs / court / TRAI / DoT **and** (money **or** secrecy **or** "don't disconnect") |
| H2 | A request for an OTP, PIN, password or Aadhaar number, **except** a plain courier delivery OTP → MEDIUM |
| H3 | A remote-app request (AnyDesk, screen share, APK) |
| H4 | Payment by gift card or crypto |
| H5 | A drugs-in-a-parcel threat |
| H6 | A relative in danger **and** a money request |

**Otherwise, a score:** money +3, secrecy +3, stay-on-call +3, threat +2, fake documents +2,
international +2, number from a web search or SMS link +2, urgency +1, an authority +1, video call +1,
not in contacts +1, in contacts −1, number from a bill or saved contact −2.
**6 or more = HIGH, 3–5 = MEDIUM, 2 or less = LOW** ("I found no known scam pattern. Still, do not pay
before you talk to your family."). The same engine runs in the browser when the server can't be reached.

Then Ruko names one of 9 patterns (digital arrest, bank KYC, drugs parcel, electricity cut, relative in
trouble, SIM block, investment, refund, generic) and says its one calm fact.

**Dialogue** (`src/lib/dialog/manager.ts`): at most 3 questions (money → secrecy → OTP/app), never the
same one twice, one at a time, with Yes / No / Not sure. Voice commands: *phir se* (repeat), *dhire*
(slower), *call kaato* (disconnect), *wapas jao* (return; blocked by voice after HIGH), *Rahul ko phone
karo*, *1930*, *bhej diye* (already paid). Negation is respected: "paise **nahi** maange" is not a money
request, and a "don't disconnect" in the story is not a disconnect command.

### Four corrections to the original plan

1. **Delivery OTP**: Indian couriers ask for a delivery OTP on every parcel. That case is MEDIUM, never HIGH.
2. **Number source**: an elder who finds a fake helpline in a web search and dials it is the classic victim.
   The number's source is a fact: web search or SMS link raises the risk; a bill or a contact lowers it.
3. **Video calls**: in a digital-arrest case the fraudster watches the victim. Ruko stays silent: captions and vibration only.
4. **Safe exit**: returning to a scam call gives the elder one sentence to say and a Block action.

---

## Tests

```bash
pnpm test        # 77 unit, dialogue and evaluation tests (Vitest)
pnpm eval        # prints the evaluation table
pnpm typecheck
pnpm lint
```

The evaluation set (`tests/stories.ts`) has **29 scam stories** covering all 8 scam patterns and **12 genuine
calls**, told the way an older person speaks: out of order, mixed Hindi/English, some in romanised Tamil,
Bengali and Marathi. It runs the full dialogue on the keyless keyword path:

| Gate | Target | Result |
| --- | --- | --- |
| Scams detected (HIGH or MEDIUM) | ≥ 90 % | **100 %** |
| Genuine calls marked HIGH | ≤ 10 % | **0 %** |
| Correct scam pattern named | ≥ 80 % | **100 %** |

The stories were written by the team, so this measures the rules, not real-world accuracy. A field
pilot is described in `round1.3.md`.

---

## Accessibility

- Text is 20 px or more. Captions are 24 px. The verdict title is 30 px. Buttons are 56–72 px high, and the in-call RUKO button is 120 px (200 px for unknown numbers).
- Contrast is 7:1 for text. Verdict colours are red / amber / blue, always with an icon and a word. **Never green**, because green means "safe".
- Every voice action has a button: Yes, No, Not sure, Repeat, Slower, Disconnect, Return, Call family, 1930, I already paid.
- No time limits. 10 s of silence asks one yes/no question; at 20 s the buttons are highlighted.
- Captions are a polite live region; the verdict is an assertive alert. Icons are hidden from screen readers.
- `prefers-reduced-motion` stops all animation. A HIGH verdict vibrates 400-200-400 ms.
- Disconnect is always red and on the left; Return to call is neutral and on the right.

## Privacy

- Ruko never captures the caller. It listens only while the call is on hold.
- There is no database. Sessions live in server memory for 30 minutes and hold extracted facts only. No audio or transcript is stored, and logs carry no text, names or numbers.
- The caller's number goes only to the family alert.
- All keys stay on the server. Sessions use HMAC tokens, and requests are rate-limited.

---

## Architecture

```
┌──────────────────────── Browser (the judge's screen) ────────────────────────┐
│  Caller panel          Elder's phone (simulated)               Family's phone │
│  6 scam lines  ──────► in-call screen · RUKO · hold message ──► Telegram alert│
│  hang up               Ruko panel: captions, verdict, choices    preview      │
│                        Golden Hour (offline) · touch mode                     │
│                                                                               │
│  src/client/useRuko.ts  orchestrates; voice in: Web Speech or own VAD + WAV   │
│  src/lib/*  (same rules run here when offline)                                │
└───────────────┬───────────────────────────────────────────────────────────────┘
                │ HTTPS (JSON / multipart)
┌───────────────▼──────────── Next.js server (one container) ──────────────────┐
│  POST /api/session            POST /api/session/:id/turn   (text or WAV)       │
│  POST /api/session/:id/answers (touch mode)   POST /api/session/:id/event      │
│  POST /api/tts   POST /api/alert   GET /api/config   GET /api/health           │
│                                                                                │
│  STT (Sarvam) → extract (LLM or keywords) → risk engine → dialogue → reply     │
│  in-memory sessions (30 min) · HMAC tokens · rate limits · no transcripts      │
└──────┬──────────────────────┬──────────────────────────┬──────────────────────┘
       ▼                      ▼                          ▼
  Sarvam Saaras/Bulbul   OpenAI-compatible LLM      Telegram Bot API
  (optional)             (optional)                 (optional)
```

```
src/
  lib/          shared, pure TypeScript (server + browser)
    risk/         engine.ts (rules + score), playbooks.ts (9 patterns, facts, sources)
    extract/      keywords.ts (multilingual keywords, negation, commands, answers)
    dialog/       manager.ts (state machine), templates.ts (Hindi + English replies)
    alert.ts      bilingual family alert text
  server/       config, sessions, llm (extraction + translation), sarvam, telegram
  client/       useRuko.ts (flow), vad.ts (energy VAD + WAV), browserSpeech.ts, scenarios.ts
  components/   Phone, RukoParts, CallerPanel, FamilyPanel, Settings, Icon
  app/          page.tsx and API routes
tests/          risk, keywords, dialog, eval (+ stories.ts)
```

## Production path (Android)

Only the **default phone app** (`ROLE_DIALER`) gets Android's `InCallService` with `Call.hold()` and
`setMuted()`. An overlay on top of another dialer cannot hold the call. So production Ruko is a small
Kotlin / Jetpack Compose dialer whose in-call screen carries the Ruko button. It plays the hold message
on the loudspeaker (the microphone carries it to the caller), calls `hold()` (falling back to mute),
checks `AudioRecordingConfiguration.isClientSilenced()`, and records the elder with `AudioRecord` +
Silero VAD. It calls the **same server API** as this prototype. The full design, with the device-mode
probe, spikes and test plan, is in [`Plan.MD`](Plan.MD).

## Documents

- [`Round1.MD`](Round1.MD): the problem and the voice-first product
- [`round1.2.md`](round1.2.md): the builder prompt, with the four corrections
- [`round1.3.md`](round1.3.md): impact and how we'd know it worked
- [`Plan.MD`](Plan.MD): full HLD / LLD / test design, including the Android app

Helplines: **1930** (National Cyber Crime Helpline) · https://cybercrime.gov.in
