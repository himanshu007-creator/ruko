# Ruko: Implementation Plan

```
 ____        _
|  _ \ _   _| | _____
| |_) | | | | |/ / _ \     A "stop" button inside every phone call.
|  _ <| |_| |   < (_) |    Touch. The caller waits. You speak. Ruko answers.
|_| \_\\__,_|_|\_\___/     Wispr Hackathon, Everyday access track
```

Version 2.0. Date: 29 Nov 2026. This version replaces version 1.0 (the web app design).

---

## 0. About this document

### 0.1 Purpose

This document gives all product and engineering decisions for the Ruko prototype. A team of 1 to 3 people can build the prototype from this document alone. No product or engineering decision stays open.

### 0.2 Writing rules

This document follows the ASD-STE100 (Simplified Technical English) writing rules:

- One instruction in each sentence.
- Procedural sentences have a maximum of 20 words. Descriptive sentences have a maximum of 25 words.
- Use the active voice and the imperative for instructions.
- Use one word for one meaning.

The team did not check each word against the STE dictionary. Technical names (for example "InCallService") are approved technical nouns for this project.

### 0.3 Terms

| Term | Meaning in this document |
| --- | --- |
| HLD | High-Level Design: the system parts and the data flow between them |
| LLD | Low-Level Design: modules, types, interfaces, rules and values |
| ITD | Integration and Test Design: how the team connects and tests the parts |
| Elder | The primary user, a person aged 60 or older |
| Caller | The other person on the phone call |
| Family contact | The person who receives an alert. Usually an adult child |
| Ruko panel | The full-screen Ruko area on top of the in-call screen |
| Hold message | The recorded message that the caller hears before the hold |
| Turn | One segment of speech from the elder, plus the reply from Ruko |
| Signal | One fact about the call, for example "the caller asked for money" |
| Playbook | One known scam pattern, for example "digital arrest" |
| Shim | Our server endpoints that look like the OpenAI API |
| Spike | A short technical test that answers one yes-or-no question |

### 0.4 Scope

- **In scope:**
  - A native Android app that is the default phone app. It shows the Ruko panel on each call.
  - The server (speech, scam rules, family alert).
  - A web simulator for judges and for tests.
  - The family alert through Telegram.
- **Out of scope:** WhatsApp calls, iPhone, a Play Store release, bank or 1930 integration, voice-clone detection, a database.

---

## 1. Product definition

### 1.1 One line

Ruko is a "stop" button inside every phone call. The elder touches it, the caller waits on hold, and the elder tells Ruko what the caller said. Ruko gives a calm verdict and alerts the family.

### 1.2 The problem

- Fraudsters telephone older people. They say that they are police, CBI, TRAI or bank officers.
- They use fear ("digital arrest"), secrecy ("tell nobody") and urgency ("pay now").
- They tell the victim to stay on the call. The victim has nobody to ask during the call.
- From 2022 to May 2026, people filed 2,97,727 digital-arrest complaints and lost ₹4,057.7 crore.
- This is approximately 185 reported complaints each day. Many victims do not report.

### 1.3 Users

| User | Description | Main need |
| --- | --- | --- |
| Elder (primary) | Age 60+. Uses a low-cost Android phone (Android 10 or newer). Speaks Hindi, Hinglish, English or a regional language. Often lives alone | A fast, calm, private second opinion during the call |
| Family contact (secondary) | Adult child, often in another city. Installs Ruko on the phone of the elder | To know immediately when the elder is in danger |

**Persona A, the elder:** Kamla Devi, 68, retired teacher, Lucknow. She speaks Hindi and some English. She types slowly.

**Persona B, the family contact:** Rahul, 38, her son, in Bengaluru. He is her remote "tech support".

### 1.4 Base expectations

These are the minimum promises of the product. Each item is a requirement.

**Ruko must:**

1. Show the Ruko button on the in-call screen of each call, when the call becomes active.
2. Make the button large and vibrate the phone once, 90 seconds into a call from a number that is not in the contacts.
3. After one touch, play the hold message to the caller, then put the call on hold.
4. Make sure that the caller cannot hear the elder while Ruko listens.
5. Understand Hindi, English, Hinglish, and 9 more Indian languages.
6. Accept a story in any order, with pauses, repeats and mixed languages.
7. Ask a maximum of 3 questions before the verdict.
8. Give a verdict in each session, in the language of the elder.
9. Explain the verdict with one fact, for example "Police never ask for money on a call."
10. Give two clear choices after the verdict: "Disconnect" and "Return to call".
11. Alert the family contact when the risk is HIGH and auto-alert is on.
12. Show the 1930 button on every Ruko screen.
13. Show each spoken sentence as a large caption.
14. Let the elder do each step with buttons, without speech.
15. Work over 4G on a low-cost Android phone.

**Ruko must not:**

1. Record or listen to the caller. Ruko listens only while the call is on hold or muted.
2. Store a transcript on the server or in logs.
3. Disconnect a call without a touch or a spoken command from the elder.
4. Say "this call is safe". The lowest verdict is "No known scam pattern".
5. Give legal advice or financial advice.
6. Ask the elder for an OTP, a PIN, a password or an Aadhaar number.
7. Use a time limit for an answer.

### 1.5 Android rules that control this design

| Rule | Effect on Ruko | Decision |
| --- | --- | --- |
| Only the default phone app (role `ROLE_DIALER`) gets the `InCallService` API with `Call.hold()` and `setMuted()` | An overlay on top of another phone app cannot hold or mute the call | Ruko is the default phone app. Its in-call screen holds the Ruko panel |
| A default phone app must give a dial pad, an incoming-call screen and an in-call screen | Ruko needs a small dialer | Build a minimal dialer (section 8.2). Emergency calls always use the preloaded dialer (Android rule) |
| Android has no public API to send app audio to the caller | The hold message cannot go "into" the call digitally | Play the hold message on the loudspeaker. The phone microphone picks it up and sends it to the caller. Spike S1 tests this |
| On hold, the network does not send the elder's voice | The caller cannot hear Ruko or the elder | Hold is the primary method |
| If the call cannot be held, the phone app can mute it | The caller hears silence | Mute is the fallback method |
| Mute can silence the microphone for apps too, on some phones | Ruko can receive silence | Check `AudioRecordingConfiguration.isClientSilenced()`. If true, use touch mode (Flow E) |
| Apps without a visible screen receive silence from the microphone | Ruko must listen only while its screen shows | The Ruko panel is always visible while Ruko listens |
| WhatsApp calls are not normal phone calls | Ruko cannot hold them | Out of scope. The elder can use "Check a call" from the home screen after the call (Flow F) |

### 1.6 Success metrics (prototype)

| Metric | Target | How to measure |
| --- | --- | --- |
| Scam detection rate (HIGH or MEDIUM on scam stories) | 90% or more | ITD test set T3 |
| False HIGH rate on genuine stories | 10% or less | ITD test set T3 |
| Time from Ruko touch to "on hold" | 9 s or less (message 6–7 s + hold) | App log |
| Time from end of speech to first audio, median | 3.5 s or less | App log `endToFirstAudioMs` |
| Time from first touch to verdict, median | 75 s or less | Session log |
| Time from HIGH verdict to family message | 5 s or less | Server log |
| Accessibility | Zero "critical" Android Accessibility Scanner results. TalkBack completes Flow B | ITD tests T6, M1 |

---

## 2. Reuse of the `auricle` package

### 2.1 What auricle is

- Package `auricle`, version 0.1.1, MIT licence, published 18 Oct 2026, one maintainer.
- It runs in the browser only (Rust compiled to WebAssembly, AudioWorklet).
- It does voice activity detection (VAD), turn taking, barge-in and echo guard.
- Its conversation mode calls an OpenAI-compatible API: `/audio/transcriptions`, `/chat/completions`, `/audio/speech`.

### 2.2 Decision

| Part | Uses auricle? | Reason |
| --- | --- | --- |
| Android app, in-call | **No** | auricle needs a browser. Browser audio capture inside a WebView during a held cellular call is not predictable. Native `AudioRecord` gives direct control and the `isClientSilenced()` check |
| Web simulator (`/try`) | **Yes** | Judges can try Ruko in a browser without an Android phone. The audio tests (T4) use it with a fake microphone |
| Server shim | Indirectly | The server keeps the OpenAI-compatible shape. The web simulator (auricle) and the Android app call the same endpoints |
| auricle turn values | **Yes, as design input** | The Android VAD uses the same turn values: 1000 ms silence to end a turn, 250 ms minimum speech |

### 2.3 auricle configuration (web simulator only)

| Option | Value |
| --- | --- |
| `mode` | `'conversation'` |
| `profile` | `'speakers'` |
| `cleanup` | `'verbatim'` (keep all Indian-language words) |
| `openTurnWaitMs` | `1200` |
| `eagerFirstChunk` | `false` |
| `setThresholds(0, …)` | positive `0.5`, negative `0.35`, hangoverMs `1000`, minSpeechMs `250` |
| `backend` | `new OpenAICompat({ baseURL: '/api/v1', apiKey: sessionToken, headers: { 'X-Ruko-Session': sessionId }, models: { stt: 'saaras:v3', llm: 'ruko-v1', tts: 'bulbul:v3' }, ttsFormat: 'wav' })` |

Fallback: if auricle 0.1.1 blocks the simulator for more than 4 hours, use `import { MicVAD } from 'auricle/compat'`. Then call the three shim paths with `fetch`.

---

## 3. Technology decisions

### 3.1 Best stack for a fast prototype

**Decision:**

- **Android app:** Kotlin + Jetpack Compose. This is the fastest way to build a default phone app. The telephony APIs are native Android APIs.
- **Server and web simulator:** one TypeScript Next.js application, deployed as one Docker container on Railway.

#### Android app

| Item | Choice |
| --- | --- |
| Language | Kotlin |
| UI | Jetpack Compose, Material 3 |
| minSdk | 29 (Android 10). Needed for `RoleManager` and `isClientSilenced()` |
| targetSdk and compileSdk | 36 |
| Build | Gradle Kotlin DSL, version catalog `gradle/libs.versions.toml` |
| Telephony | `android.telecom` (`InCallService`, `Call`, `TelecomManager`, `RoleManager`) |
| Audio capture | `AudioRecord`, source `VOICE_RECOGNITION`, 16 kHz mono PCM 16-bit |
| Echo control | `AcousticEchoCanceler` on the `AudioRecord` session, when `isAvailable()` is true |
| VAD | `com.github.gkonovalov.android-vad:silero:2.0.10` (JitPack) |
| Audio playback | `AudioTrack` with `USAGE_VOICE_COMMUNICATION`, `CONTENT_TYPE_SPEECH` |
| HTTP and SSE | OkHttp with `okhttp-sse` |
| JSON | kotlinx.serialization |
| Async | Kotlin coroutines and Flow |
| Local storage | Jetpack DataStore (Preferences) |
| Animation | `com.github.LottieFiles:dotlottie-android:0.5.0` (JitPack) |
| QR code | none in the app. The server makes the QR image (section 8.14) |
| Tests | JUnit 4, Compose UI test, Android Accessibility Test Framework |

For all Android libraries without a version in this table, use the versions that the Android Studio "Empty Activity" template creates on Day 1. Record them in `libs.versions.toml`. Do not change them during the hackathon.

#### Server and web simulator

| Layer | Choice | Version |
| --- | --- | --- |
| Runtime | Node.js LTS | 24.x |
| Package manager | pnpm | 10.x |
| Framework | Next.js (App Router) | 16.4.6 |
| UI library | React | 19.3.1 |
| Language | TypeScript, strict mode | 5.x |
| Styles | Tailwind CSS | 4.3.5 |
| Components | shadcn/ui (CLI `shadcn`) | 4.23.1 |
| Motion | Motion (the new name of Framer Motion), import from `motion/react` | 14.14.0 |
| Animation files | `@lottiefiles/dotlottie-react` | 0.22.3 |
| Browser voice (simulator only) | `auricle` | 0.1.1 |
| Speech-to-text | Sarvam Saaras v3, REST `/speech-to-text` | API |
| Text-to-speech | Sarvam Bulbul v3, REST `/text-to-speech` | API |
| Sarvam client | `sarvamai` | 1.1.23 |
| LLM | OpenAI `gpt-4.1`, Chat Completions, JSON schema output | `openai` 7.65.0 |
| Validation | zod | 4.6.7 |
| Family alert | Telegram Bot API with grammY | 1.48.0 |
| QR code (SVG on the server) | `qrcode.react` (render to string) | 4.2.0 |
| Logs | pino | 10.4.0 |
| Unit tests | Vitest | 5.1.2 |
| End-to-end tests | Playwright | 1.65.1 |
| Accessibility tests | `@axe-core/playwright` | 4.14.1 |
| Hosting | Railway, one always-on container | - |

### 3.2 Rejected options

| Option | Why we rejected it |
| --- | --- |
| Overlay on top of the system phone app (`SYSTEM_ALERT_WINDOW`) | It cannot hold or mute the call. The caller would hear the elder talk to Ruko |
| Companion `InCallService` (`MANAGE_ONGOING_CALLS`) | Android gives it to companion apps for wearable devices, not to a phone-only app |
| WebView with auricle inside the in-call screen | Browser audio capture during a held call is not predictable |
| Flutter or React Native | The telephony parts are native. A second layer adds risk and time |
| Pipecat (Python) | Needs WebRTC infrastructure. Ruko sends one segment at a time, so HTTP is sufficient |
| Java backend | Possible, because the shim is plain HTTP. But it adds a second server language |
| WhatsApp Business API, SMS | Template approval and DLT registration take too long for a prototype |

### 3.3 Reference frameworks: how we use each one

| Reference | Use in Ruko |
| --- | --- |
| **Lottie MCP** (LottieFiles) | Use **Creator MCP** to make the 5 state animations in section 4.4. Export as `.lottie`. Use them in the Android app (dotlottie-android) and in the web simulator (dotlottie-react). Use the **LottieFiles MCP** to store them in the team workspace |
| **Generative Icons** (generativeicons.com, MIT) | Get the 12 icons in section 4.5. Its icon pages give Jetpack Compose and React install code. Use the Outline style, weight Regular |
| **Framer Motion** (now `motion`) | Web simulator: transitions and the Ruko button pulse. Read `useReducedMotion()` |
| **shadcn/ui** | Web simulator and the family binding page |
| **ASCII art** | README banner, server start banner, and all diagrams in this document and in `docs/` |

The Android app uses Compose animation APIs for the same motion rules. It reads the system setting "Remove animations" (`Settings.Global.ANIMATOR_DURATION_SCALE` = 0) and then stops all movement.

```bash
claude mcp add --transport http --scope user creator-mcp https://creator.mcp.lottiefiles.com/mcp
claude mcp add --transport http lottiefiles https://mcp.lottiefiles.com/mcp
```

---

## 4. Design system

### 4.1 Rules

1. One main action on each screen.
2. Text is large. Buttons are large.
3. Never use color alone to show meaning. Always add an icon and words.
4. Verdict colors: HIGH is red, MEDIUM is amber, LOW is blue. Never use green. Green means "safe", and Ruko never says "safe".
5. "Disconnect" is always red and always on the left. "Return to call" is always neutral and always on the right.

### 4.2 Tokens (Compose theme and CSS variables)

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `#FFFFFF` | `#0B0B0C` |
| `foreground` | `#111111` | `#F5F5F5` |
| `primary` (Ruko button) | `#B42318` | `#F97066` |
| `riskHigh` | `#B42318` | `#F97066` |
| `riskMedium` | `#B54708` | `#FDB022` |
| `riskLow` | `#175CD3` | `#84ADFF` |
| `muted` | `#475467` | `#D0D5DD` |
| Corner radius | 16 dp | 16 dp |

Each text-and-background pair must have a contrast ratio of 7:1 or more.

### 4.3 Type

- Android: the system font (it includes Indian scripts). Web: Noto Sans plus the Noto font of the selected script.
- Sizes: body 20 sp, captions 24 sp, verdict title 32 sp, Ruko button label 28 sp.
- Follow the system font scale. The layout must not break at font scale 2.0.

### 4.4 Animations (Lottie, made with Creator MCP)

| File | State | Description for Creator MCP | Loop |
| --- | --- | --- | --- |
| `idle.lottie` | Ruko button waits | A soft red circle that breathes slowly, 4 s cycle | Yes |
| `holding.lottie` | Hold message plays | A phone with a pause sign, slow pulse | Yes |
| `listening.lottie` | Elder speaks | 3 rings that grow from a microphone | Yes |
| `thinking.lottie` | Server works | 3 dots that move up and down | Yes |
| `alert.lottie` | HIGH verdict | A shield with an exclamation mark that shakes once | No |

Rules: maximum 80 KB each, 512 × 512, 30 fps. Mark them as decorative for TalkBack (`contentDescription = null`). When animations are off, show the first frame only.

### 4.5 Icons (Generative Icons)

`mic`, `shield-alert`, `shield`, `phone`, `phone-off`, `phone-pause` (hold), `users`, `building-bank`, `repeat`, `hand-tap` (touch mode), `settings`, `dialpad`. Each icon has a visible text label. Animated: `mic` and `shield-alert`.

---

## 5. User flows

### 5.1 Flow A: Installation by the family contact (target: 5 minutes)

```
Family contact installs the Ruko APK on the phone of the elder
        |
        v
[1] Select language (11 big buttons)
        |
        v
[2] "Make Ruko your phone app"  --> Android role dialog (ROLE_DIALER) --> Allow
        |
        v
[3] Permissions, one screen each, with a simple reason:
      Microphone, Contacts, Call log, Notifications, Phone
        |
        v
[4] Type the name of the elder
        |
        v
[5] Add family contact: name + phone number
    Optional: bank customer care number (from the back of the debit card)
        |
        v
[6] Link Telegram: the screen shows a QR code
    --> family scans it with their own phone --> bot receives /start <code>
    (app polls every 2 s until the server confirms)
        |
        v
[7] Consent: "When Ruko finds a scam, send a message to Rahul?"  Auto-alert ON/OFF
        |
        v
[8] Test call: the family contact calls the elder. The elder touches Ruko.
    Check: (a) the family contact hears the hold message, (b) the hold works,
    (c) Ruko hears the elder. The app saves the result as the "device mode".
        |
        v
      DONE. Profile saved on the phone only.
```

Step 8 sets the device mode: `HOLD_VOICE`, `MUTE_VOICE` or `TOUCH_ONLY` (section 8.6).

### 5.2 Flow B: Ruko during a call (core flow)

```
Call becomes ACTIVE (incoming or outgoing)
        |
        v
In-call screen shows: caller name/number, call controls, and the Ruko button
  - Number in contacts:      Ruko button is normal size
  - Number NOT in contacts:  Ruko button is large; at 90 s the phone vibrates once
        |
        |  elder touches RUKO
        v
[1] Speaker ON. Hold message plays to the caller (6-7 s):
      "कृपया लाइन पर बने रहिए। जानकारी की जाँच हो रही है।
       Please stay on the line. We are checking the information."
        |
        v
[2] Device mode HOLD_VOICE  -> call.hold()   -> wait for STATE_HOLDING (max 3 s)
    Device mode MUTE_VOICE  -> setMuted(true)
    Hold fails              -> setMuted(true)
        |
        v
[3] Ruko panel covers the in-call screen. Greeting plays (static file):
      "मैं रुको हूँ। कॉल होल्ड पर है, सामने वाला आपको नहीं सुन सकता।
       बताइए, उन्होंने क्या कहा?"
        |
        v
[4] Microphone check: isClientSilenced()? --- yes ---> Flow E (touch mode)
        | no
        v
[5] Elder speaks  <---------------------------------------------+
        |                                                      |
        v                                                      |
    Server: speech-to-text -> signal extraction -> risk engine |
        |                                                      |
        +-- hard rule fired --------------------------> VERDICT |
        +-- key fact unknown and questions < 3 -> ONE question -+
        +-- otherwise ----------------------------------> VERDICT
        v
[6] VERDICT: spoken + verdict card + one fact
        HIGH   -> "This is a scam. {fact} Touch the red button to disconnect."
                  + family alert (if auto-alert ON)
        MEDIUM -> "This can be a scam. Do not pay. Talk to your family first."
        LOW    -> "I found no known scam pattern. Still, do not pay before
                   you talk to your family."
        v
[7] Choices:  [ DISCONNECT (red) ]   [ Return to call ]
              [ Call Rahul ]  [ 1930 ]  [ I already paid ]
        |
        +-- Disconnect     -> call.disconnect()
        +-- Return to call -> unhold() or setMuted(false); speaker OFF
        |                     (after HIGH: a second touch on "Yes, return" is needed)
        +-- Call Rahul     -> disconnect, then placeCall(family number)
        +-- 1930           -> disconnect, then placeCall(1930)
        +-- I already paid -> Flow C
```

If the caller disconnects during step 5, Ruko continues. It says: "The caller disconnected. Tell me the rest." The session continues as Flow F.

### 5.3 Flow C: Golden Hour (money already sent)

```
Trigger: elder says "I paid" / "paise bhej diye", or touches "I already paid"
        |
        v
Ruko: "Call 1930 now. Then call your bank. The buttons are on the screen."
        |
        v
GOLDEN HOUR screen (works offline):
   [ Call 1930 ]       disconnect current call, then placeCall(1930)
   [ Call my bank ]    placeCall(bank number from the profile)
                       (no number saved: hide the button, show the text
                        "Call the number on the back of your debit card")
   [ Call Rahul ]      placeCall(family number)
   Steps text: 1. Call 1930. 2. Call the bank. 3. Report on cybercrime.gov.in
        |
        v
Family alert with "MONEY SENT" at the top (if consent given)
```

### 5.4 Flow D: Family contact receives an alert

```
Telegram message (Hindi block, then English block):
  "RUKO ALERT - HIGH
   Kamla Devi used Ruko during a call at 14:05.
   Caller number: +91 98xxxxxx21 (not in her contacts)
   Pattern: Digital arrest (fake police/CBI)
   Signals: asked for money, told her to tell nobody, video call
   Money sent: No
   Her choice: Disconnected
   Please call her now."
```

The full caller number goes to the family contact, so that they can report it. The server does not store or log it.

### 5.5 Flow E: Touch mode (no usable microphone, or hearing difficulty)

The call stays on hold or muted. Ruko speaks each question and shows it with big buttons:

```
  Q1 "Did the caller say they are police, CBI, a court, TRAI or the bank?"
  Q2 "Did they ask for money or a transfer?"
  Q3 "Did they tell you to tell nobody, or to stay on the call?"
  Q4 "Did they ask for an OTP, a PIN or an app?"
  Q5 "Did you send money already?"
        each:  [ Yes ]   [ No ]   [ Not sure ]
        |
        v
Answers become signals with confidence 1.0 -> risk engine -> same VERDICT and choices
```

### 5.6 Flow F: Check a call after it ends (and WhatsApp calls)

The home screen of the app has one large button: "Check a call". It starts the same voice session without call control. The greeting changes to: "Tell me what the caller said."

---

## 6. Accessibility specification

Standard: WCAG 2.2 level AA as the minimum (applied to the Android app and the web simulator). Text contrast meets level AAA (7:1).

| Area | Requirement | Test |
| --- | --- | --- |
| Touch targets | Each target is 48 × 48 dp or larger. The in-call Ruko button is 120 dp high, full width (large state: 200 dp). Verdict choice buttons are 72 dp high | T6, manual |
| Text size | Body 20 sp minimum, captions 24 sp. Layout works at system font scale 2.0 | T6, manual |
| Contrast | 7:1 for text. 3:1 for icons and borders | Accessibility Scanner, axe |
| Color | Never the only signal. Each verdict has an icon, a title word and a color | Manual |
| Captions | Each spoken sentence from Ruko and each transcript of the elder appears as text | T5 |
| TalkBack | Each button has a text label. Captions are a polite live region. The verdict is an assertive live region. Animations are hidden from TalkBack | M1 |
| Voice alternatives | Each voice action has a button: Yes, No, Repeat, Slower, Disconnect, Return to call, Call family, 1930 | T5 |
| Voice commands | "phir se" (repeat), "dhire" (slower), "call kaato" (disconnect), "wapas jao" (return to call), "Rahul ko phone karo" (call family) and the same in each supported language | T2, T3 |
| Speech speed | TTS pace 0.85. "Slower" changes it to 0.7 for the session | T2 |
| Proximity | During a normal call, the screen turns off at the ear (proximity wake lock). The Ruko panel releases the wake lock and turns the speaker on | M1 |
| Time | No time limits. A session stays open for 30 minutes | T5 |
| Motion | System "Remove animations" stops all animation | T6 |
| Hearing | Touch mode (Flow E). Vibration pattern 400 ms on, 200 ms off, 400 ms on, for a HIGH verdict | Manual |
| Cognition | One question on each screen. Simple words. The same button positions on all screens | Review with 3 older people (M3) |
| Literacy | Icons with words. Ruko speaks every screen title | Manual |
| Language | UI and voice use the language of the profile. A language button is on the home screen | T5 |
| Offline | The Golden Hour screen and its call buttons work without internet | M2 |

---

## 7. High-Level Design (HLD)

### 7.1 System context

```
  +--------------------------------------+         +---------------------+
  |  Elder's Android phone               |         |  Family's phone     |
  |  Ruko app = default phone app        |         |  (Telegram app)     |
  |                                      |         +----------^----------+
  |  Telecom  <->  RukoInCallService     |                    | push
  |                    |                 |                    |
  |  In-call screen + Ruko panel         |                    |
  |  CallController (hold/mute/route)    |                    |
  |  HoldMessagePlayer (speaker)         |                    |
  |  VoiceEngine (AudioRecord + VAD)     |                    |
  |  RukoApiClient (HTTPS + SSE)         |                    |
  +-----------------+--------------------+                    |
                    | HTTPS                                   |
                    v                                         |
  +-----------------+-----------------------------------------+------+
  |              Ruko server (one container, Next.js)                |
  |  Shim /api/v1/*         App /api/*            Web simulator /try  |
  |  STT -> Extract -> Risk -> Dialog -> Reply    Family/Telegram     |
  |  In-memory SessionStore + BindingStore                            |
  +-----------+------------------------+--------------------+--------+
              |                        |                    |
     +--------v---------+     +--------v--------+  +--------v--------+
     | Sarvam API       |     | OpenAI API      |  | Telegram Bot API|
     | Saaras v3 (STT)  |     | gpt-4.1         |  +-----------------+
     | Bulbul v3 (TTS)  |     +-----------------+
     +------------------+
```

### 7.2 Components

| ID | Component | Where | Responsibility |
| --- | --- | --- | --- |
| A1 | `RukoInCallService` | App | Receives calls from Telecom. Keeps the list of `Call` objects. Starts `InCallActivity` |
| A2 | `CallController` | App | Hold, unhold, mute, unmute, audio route, disconnect, place call |
| A3 | `InCallActivity` + Ruko panel | App | In-call screen (Compose). Ruko button, panel, captions, verdict, choices |
| A4 | `IncomingCallNotifier` | App | Full-screen incoming-call notification with Answer and Decline |
| A5 | `HoldMessagePlayer` | App | Plays the hold message on the speaker before the hold |
| A6 | `VoiceEngine` | App | Microphone capture, echo control, Silero VAD, segments, WAV encoding, barge-in |
| A7 | `TtsPlayer` | App | Plays WAV replies with `AudioTrack` |
| A8 | `RukoApiClient` | App | Shim calls and the SSE event stream |
| A9 | `ProfileStore` | App | Profile in DataStore |
| A10 | `DialerScreens` | App | Dial pad, recent calls, contacts (read-only), settings, "Check a call" |
| A11 | `ModeProbe` | App | Test call in setup step 8. Sets the device mode |
| S1 | Shim | Server | OpenAI-compatible endpoints |
| S2 | STT adapter | Server | Sarvam speech-to-text |
| S3 | Signal extractor | Server | LLM with a strict JSON schema |
| S4 | Keyword fallback | Server | Keyword signals if S3 fails |
| S5 | Risk engine | Server | Deterministic rules and scores |
| S6 | Dialogue manager | Server | State machine, next question, verdict, commands |
| S7 | Reply renderer | Server | Templates, Tier 2 translation, cache |
| S8 | TTS adapter | Server | Sarvam text-to-speech |
| S9 | Session store and event bus | Server | In-memory sessions, SSE events |
| S10 | Family service | Server | Telegram binding, signed tokens, alerts |
| S11 | Web simulator | Server | `/try` page with auricle |

### 7.3 Ruko touch: sequence

```
Elder   InCallActivity  CallController  HoldMsgPlayer  Telecom   VoiceEngine  Server
  |  touch  |                |               |            |           |          |
  |-------->| setRoute(SPEAKER)              |            |           |          |
  |         |--------------->|------------------------->  |           |          |
  |         | play hold message              |            |           |          |
  |         |------------------------------->| (6-7 s, mic carries it to caller) |
  |         |<----------- done --------------|            |           |          |
  |         | hold()         |               |            |           |          |
  |         |--------------->|------------------------->  |           |          |
  |         |<------------- STATE_HOLDING (or mute fallback)          |          |
  |         | POST /api/session (lang, mode, callContext) ----------------------->|
  |         |<---------------------------------------------- sessionId, token ---|
  |         | open SSE /api/session/:id/events ---------------------------------->|
  |<--------| play greeting (static file)    |            |           |          |
  |         | start capture  |               |            |           |          |
  |         |----------------------------------------------------------->|        |
  |         | isClientSilenced? no           |            |           |          |
  | speaks  |                |               |            |           |          |
  |------------------------------------------------------------------>| segment  |
  |         |                |               |            |           |--STT---->|
  |         |                |               |            |           |--chat--->|
  |         |<------------------------------- verdict event (SSE) ---------------|
  |         |                |               |            |           |--speech->|
  |<--------------------------------------------- reply audio ---------|          |
```

### 7.4 Trust boundaries and data

| Data | Where it lives | How long |
| --- | --- | --- |
| Profile (elder name, language, family name, family and bank phone numbers, family token, auto-alert, device mode, text size) | Phone, DataStore | Until the elder deletes it in Settings |
| Caller number | Phone only. Sent to the server only inside an alert request | Server: during the request only. Never logged |
| Call context (in contacts yes/no, international yes/no, direction) | Server session | 30 minutes |
| Elder audio segments | Server memory, during one request | Deleted after the STT call |
| Transcripts | Server session | 30 minutes. Never in logs |
| Telegram chat ID | Inside the signed family token on the phone | Server: 15 minutes during binding |
| Caller audio | Nowhere | Ruko never captures it |

### 7.5 Deployment

- Server: one Docker image (`node:24-alpine`), `next start -p $PORT`, Railway, 1 instance, 1 vCPU, 1 GB RAM, HTTPS on the Railway domain.
- Telegram webhook: `https://<domain>/api/telegram/webhook`, set at start with a secret token.
- Android app: a signed release APK. Install it by direct download (sideload). The server URL is a build constant (`BuildConfig.RUKO_BASE_URL`).

---

## 8. Low-Level Design (LLD)

### 8.1 Repository layout

```
ruko/
  README.md                         (ASCII banner, setup steps)
  docs/diagrams.md                  (ASCII diagrams)
  android/
    settings.gradle.kts
    gradle/libs.versions.toml
    app/
      build.gradle.kts
      src/main/AndroidManifest.xml
      src/main/assets/
        audio/hold-message.wav
        audio/greet-hold-<lang>.wav   (11 files)
        audio/greet-mute-<lang>.wav   (11 files)
        audio/greet-after-<lang>.wav  (11 files)
        audio/q-<id>-<lang>.wav       (touch mode questions, 5 x 11 files)
        lottie/*.lottie
      src/main/java/in/ruko/
        RukoApp.kt
        telecom/  RukoInCallService.kt  CallRegistry.kt  CallController.kt
                  IncomingCallNotifier.kt  ModeProbe.kt
        audio/    HoldMessagePlayer.kt  VoiceEngine.kt  WavEncoder.kt
                  TtsPlayer.kt  SilenceGuard.kt
        net/      RukoApiClient.kt  EventStream.kt  Models.kt
        data/     ProfileStore.kt  Profile.kt
        session/  RukoSessionMachine.kt  RukoSessionViewModel.kt
        ui/       theme/  incall/  ruko/  dialer/  setup/  golden/  settings/
                  components/ (RukoButton, Caption, VerdictCard, ChoiceBar)
      src/test/ src/androidTest/
  server/
    Dockerfile  .env.example  next.config.ts  package.json
    public/  lottie/  icons/  audio/greet-sim-<lang>.wav
    scripts/ gen-audio.ts          (makes all static WAV files for app and simulator)
    src/app/
      try/page.tsx                 (web simulator, auricle)
      bind/[code]/page.tsx         (QR landing page for the family)
      api/  (same routes as section 8.4)
    src/lib/  (server modules, section 8.7 to 8.16)
    tests/  unit/  contract/  eval/  e2e/  audio/
```

### 8.2 Android manifest and permissions

| Item | Value | Reason |
| --- | --- | --- |
| `<service RukoInCallService>` | permission `BIND_INCALL_SERVICE`, intent-filter `android.telecom.InCallService`, meta-data `android.telecom.IN_CALL_SERVICE_UI = true`, `IN_CALL_SERVICE_RINGING = true` | Default phone app |
| Dial activity | intent-filters `ACTION_DIAL` (with and without `tel:` data) and `ACTION_VIEW` with `tel:` | Role requirement |
| `RECORD_AUDIO` | runtime | Ruko listens |
| `CALL_PHONE` | runtime | Place calls (family, 1930) |
| `READ_CONTACTS` | runtime | Names and the "not in contacts" check |
| `READ_CALL_LOG` | runtime | Recent calls screen |
| `READ_PHONE_STATE` | runtime | Phone account details |
| `POST_NOTIFICATIONS` | runtime | Incoming-call notification |
| `USE_FULL_SCREEN_INTENT` | normal | Incoming-call screen on the lock screen |
| `MODIFY_AUDIO_SETTINGS` | normal | Audio route |
| `VIBRATE`, `WAKE_LOCK`, `INTERNET` | normal | - |
| `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MICROPHONE` | normal | The voice capture continues if the screen rotates or the activity restarts |

Minimal dialer scope (required by the role): dial pad, recent calls list, contacts list (read-only, with search), incoming-call screen (Answer, Decline), in-call screen (Mute, Speaker, Keypad, Hold, End, Ruko). Nothing more.

### 8.3 Shared server types (`server/src/lib/shared/types.ts`)

Kotlin data classes in `net/Models.kt` mirror these types with `@Serializable`.

```ts
export type Lang =
  | 'hi-IN' | 'en-IN' | 'bn-IN' | 'gu-IN' | 'kn-IN' | 'ml-IN'
  | 'mr-IN' | 'od-IN' | 'pa-IN' | 'ta-IN' | 'te-IN';

export type SessionMode = 'in_call_hold' | 'in_call_mute' | 'touch_only' | 'after_call' | 'simulator';

export interface CallContext {
  inContacts: boolean | null;     // null in after_call and simulator
  international: boolean | null;  // number does not start with +91 or 0
  direction: 'incoming' | 'outgoing' | null;
}

export type Authority =
  | 'police' | 'cbi' | 'ed' | 'narcotics' | 'customs' | 'court' | 'trai' | 'dot'
  | 'rbi' | 'bank' | 'income_tax' | 'courier' | 'electricity' | 'telecom'
  | 'relative' | 'employer' | 'investment_advisor' | 'other' | 'none' | 'unknown';

export type Threat =
  | 'arrest' | 'account_freeze' | 'sim_block' | 'legal_case' | 'parcel_drugs'
  | 'power_cut' | 'kyc_expiry' | 'relative_in_danger' | 'none' | 'unknown';

export type PayMethod =
  | 'upi' | 'bank_transfer' | 'rtgs_neft' | 'cash' | 'gift_card' | 'crypto' | 'none' | 'unknown';

export type Channel = 'phone_call' | 'whatsapp_call' | 'whatsapp_video' | 'sms' | 'unknown';
export type Tri = 'yes' | 'no' | 'unknown';

export type UserCommand =
  | 'none' | 'repeat' | 'slower' | 'yes' | 'no' | 'call_family' | 'call_1930'
  | 'disconnect' | 'return_to_call' | 'stop' | 'paid';

export interface Signals {
  authority: Authority;
  threat: Threat;
  moneyRequest: Tri;
  payMethod: PayMethod;
  secrecyDemand: Tri;
  stayOnCallDemand: Tri;
  credentialRequest: Tri;
  remoteAppRequest: Tri;
  urgency: Tri;
  fakeDocuments: Tri;
  moneyAlreadySent: Tri;
  amountInr: number | null;
  channel: Channel;
  elderInitiatedContact: Tri;
}

export type Risk = 'HIGH' | 'MEDIUM' | 'LOW';

export type PlaybookId =
  | 'digital_arrest' | 'bank_kyc_block' | 'parcel_drugs_customs'
  | 'electricity_disconnection' | 'relative_emergency' | 'sim_block_trai'
  | 'investment_trading' | 'refund_wrong_transfer' | 'generic';

export interface RiskResult {
  risk: Risk;
  score: number;
  hardRule: string | null;
  playbook: PlaybookId;
  firedSignals: string[];
}

export type DialogState = 'LISTEN' | 'ASK' | 'VERDICT' | 'ALERT_OFFER' | 'GOLDEN_HOUR' | 'CLOSE';
export type QuestionId = 'Q_MONEY' | 'Q_SECRECY' | 'Q_CREDENTIAL_APP';

export interface Session {
  id: string;
  mode: SessionMode;
  lang: Lang;
  callContext: CallContext;
  elderName: string;
  familyName: string | null;
  familyToken: string | null;
  autoAlert: boolean;
  signals: Signals;
  state: DialogState;
  asked: QuestionId[];
  turns: number;
  lastReply: string;
  pace: number;              // 0.85 or 0.7
  result: RiskResult | null;
  alertSent: boolean;
  createdAt: number;
  updatedAt: number;
  verdictAt: number | null;
}

export type RukoEvent =
  | { type: 'state'; state: DialogState }
  | { type: 'verdict'; risk: Risk; playbook: PlaybookId; firedSignals: string[]; factText: string }
  | { type: 'command'; command: 'disconnect' | 'return_to_call' | 'call_family' | 'call_1930' }
  | { type: 'alert_sent'; familyName: string }
  | { type: 'alert_failed' }
  | { type: 'golden_hour' }
  | { type: 'pace'; pace: number };
```

### 8.4 API contracts

All `/api/v1/*` requests need the headers `X-Ruko-Session` and `Authorization: Bearer <sessionToken>`. Without valid headers, return `401`.

| Method and path | Request | Response | Timeout |
| --- | --- | --- | --- |
| `POST /api/session` | `{ mode, lang, callContext, elderName, familyName, familyToken, autoAlert }` | `201 { sessionId, sessionToken }` | 2 s |
| `POST /api/v1/audio/transcriptions` | multipart: `file` (WAV 16 kHz mono), `model` | `200 { text }` | 8 s |
| `POST /api/v1/chat/completions` | OpenAI body, `stream: true` | `text/event-stream`, OpenAI chunk format, ends with `data: [DONE]` | 12 s |
| `POST /api/v1/audio/speech` | `{ model, input, voice, response_format: 'wav' }` | `200 audio/wav` | 8 s |
| `GET /api/session/:id/events?token=` | - | `text/event-stream` of `RukoEvent` | Open until the session ends |
| `POST /api/session/:id/answers` | `{ answers: Partial<Signals> }` (touch mode) | `200 { result, replyText }` | 4 s |
| `POST /api/session/:id/call-event` | `{ event: 'caller_disconnected' \| 'elder_disconnected' \| 'returned_to_call' }` | `200` | 2 s |
| `POST /api/alert` | `{ sessionId, sessionToken, callerNumber, elderChoice }` | `200 { sent: true }` | 6 s |
| `POST /api/family/bind` | `{ elderName }` | `201 { code, deepLink, qrSvg }` | 2 s |
| `GET /api/family/bind/:code` | - | `{ status: 'pending' }` or `{ status: 'bound', familyToken, familyFirstName }` | 2 s |
| `POST /api/telegram/webhook` | Telegram update, header `X-Telegram-Bot-Api-Secret-Token` | `200` | 5 s |
| `GET /api/health` | - | `200 { ok: true }` | 1 s |

The Android app makes one chat call for each turn. It reads the full stream, then calls `/audio/speech` for each sentence.

### 8.5 In-call state machine (Android, `RukoSessionMachine`)

```
            +---------+  touch Ruko   +----------------+  message done   +-------------+
  call  --> |  READY  |-------------->| HOLD_MESSAGE   |---------------->| SECURING    |
 ACTIVE     +---------+               | speaker ON,    |                 | hold() or   |
                                       | play 6-7 s     |                 | setMuted()  |
                                       +----------------+                 +------+------+
                                                                                 |
                       STATE_HOLDING or muted (max 3 s; else mute fallback)      |
                                                                                 v
 +-----------+  silenced   +-------------+   greeting done   +--------------------+
 | TOUCH     |<------------| MIC_CHECK   |<------------------| GREETING           |
 | (Flow E)  |             +------+------+                   +--------------------+
 +-----+-----+                    | not silenced
       |                          v
       |                   +-------------+ speech end +----------+ reply ready +----------+
       |                   | LISTENING   |----------->| THINKING |------------>| SPEAKING |
       |                   +-------------+            +----------+             +----+-----+
       |                          ^                                                 |
       |                          +---------------- reply done ---------------------+
       |                                                         (or barge-in)
       v                                verdict event
 +-------------+ <-----------------------------------------------------------------
 |  VERDICT    |
 +------+------+
        | Disconnect            | Return to call                 | Call family / 1930
        v                       v                                v
 +-------------+         +---------------+                 +----------------+
 | ENDED       |         | RESUMING      |                 | DIALING_OTHER  |
 | disconnect()|         | unhold() or   |                 | disconnect(),  |
 +-------------+         | unmute, spkr  |                 | placeCall()    |
                         | OFF           |                 +----------------+
                         +---------------+
```

Rules:

1. The Ruko button works only when the call state is `STATE_ACTIVE`.
2. During `HOLD_MESSAGE`, show the `holding.lottie` animation and the text "The caller hears a short message."
3. In `SECURING`, if `call.details.can(Call.Details.CAPABILITY_HOLD)` is false, use `setMuted(true)` immediately.
4. If the call goes to `STATE_DISCONNECTED` in any Ruko state, change `mode` to `after_call` (`call-event` request). Ruko says the DISCONNECTED_BY_CALLER template.
5. After a HIGH verdict, "Return to call" shows a confirmation: "This is a scam. Do you still want to return?" [Yes, return] [No]. Voice commands cannot return to the call after a HIGH verdict.
6. The command `disconnect` (voice or button) disconnects without confirmation. Disconnect is always safe.
7. On `RESUMING`, stop capture, stop playback, turn the speaker off, and restore the proximity wake lock.

### 8.6 Device mode probe (`ModeProbe`, setup step 8)

1. Ask the family contact to call the elder's phone. The elder answers.
2. The elder touches Ruko. The app runs the normal sequence up to `MIC_CHECK`.
3. The app asks the family contact on screen: "Did you hear the message?" [Yes] [No]. Save `holdMessageHeard`.
4. The app saves `holdWorked` (true if `STATE_HOLDING` came within 3 s).
5. The app records 3 s of audio and asks the elder to say "Ruko". It saves `micWorks` (not silenced and peak level above -45 dBFS).
6. Set the device mode:

| `holdWorked` | `micWorks` | Device mode |
| --- | --- | --- |
| true | true | `HOLD_VOICE` |
| false | true (with mute) | `MUTE_VOICE` |
| any | false | `TOUCH_ONLY` |

7. If `holdMessageHeard` is false, increase the message volume to the maximum and test again one time. If it fails again, keep the mode. Show the family contact: "The caller may not hear the message on this phone. The hold still protects the elder."

### 8.7 Hold message

| Property | Value |
| --- | --- |
| Text (Hindi) | कृपया लाइन पर बने रहिए। जानकारी की जाँच हो रही है। |
| Text (English) | Please stay on the line. We are checking the information. |
| Order | Hindi, then a 400 ms pause, then English |
| Voice | Sarvam Bulbul v3, speaker `TTS_SPEAKER`, pace 0.9 |
| Length | 7 s or less |
| File | `assets/audio/hold-message.wav`, 16 kHz mono, peak normalised to -1 dBFS |
| Playback | `AudioTrack`, `USAGE_VOICE_COMMUNICATION`, route SPEAKER, `STREAM_VOICE_CALL` volume at maximum during playback, then restore |
| Played | One time, before the hold. Never during the hold |

The message does not say "fraud" or "scam". It does not warn the caller.

### 8.8 Voice engine (`VoiceEngine`)

| Step | Value |
| --- | --- |
| Capture | `AudioRecord`, `VOICE_RECOGNITION`, 16000 Hz, mono, PCM 16-bit, buffer 4 × minimum |
| Echo control | `AcousticEchoCanceler.create(sessionId)` if available. Also `NoiseSuppressor` if available |
| Silence check | `SilenceGuard` registers `AudioRecordingCallback`. If `isClientSilenced()` is true for 1 s, go to TOUCH |
| VAD | Silero, sample rate 16 kHz, frame size 512, mode NORMAL, `speechDurationMs` 250, `silenceDurationMs` 1000 |
| Pre-roll | Keep 500 ms of audio before speech start |
| Maximum segment | 25 s. At 25 s, end the segment and start a new one |
| Output | WAV (`WavEncoder`), sent to `/api/v1/audio/transcriptions` |
| During TTS playback | Keep capture on. Barge-in only if VAD finds speech for 600 ms continuously |
| On barge-in | Stop `AudioTrack`. Discard the remaining sentences of the reply |
| Speaker | Speaker route stays ON during the Ruko panel |

### 8.9 Speech-to-text adapter (server)

1. Receive the WAV file.
2. If it is longer than 28 s, split it into parts of 25 s or less at the lowest-energy 100 ms window.
3. For each part, call `POST https://api.sarvam.ai/speech-to-text`:
   - `model`: `saaras:v3`
   - `language_code`: the session language
   - `mode`: `codemix` for `hi-IN`. `transcribe` for all other languages.
4. Join the part transcripts with a space. Store `lastTranscript` in the session.
5. On HTTP 429 or 5xx, retry one time after 500 ms. If it fails again, return `{ text: '' }`.

### 8.10 Signal extractor and keyword fallback (server)

- OpenAI Chat Completions, model `LLM_MODEL`, `temperature: 0`, `max_tokens: 400`.
- `response_format: { type: 'json_schema', json_schema: { name: 'ruko_signals', strict: true, schema } }`. Make `schema` from the zod `ExtractionSchema` with `z.toJSONSchema()`.
- `ExtractionSchema` = all `Signals` fields + `userCommand` + `evidence` (maximum 3 short quotes).
- Input: the system prompt, then a user message with the current `Signals`, the last Ruko question, the session mode, and the new transcript.

System prompt (fixed text):

```
You extract facts from what an older person in India says about a phone call.
The caller is on hold now. The person can speak Hindi, English, a mix, or another
Indian language. Return only facts that the person said or clearly meant. Do not guess.
Use "unknown" when the person did not say it.
Do not change a "yes" or "no" to "unknown".
If the person answers Ruko's last question with yes or no, set that field.
Set userCommand when the person asks to repeat, to go slower, to call family,
to call 1930, to disconnect ("call kaato", "phone rakh do"), to return to the call
("wapas jao", "baat karni hai"), to stop, or says that they already paid.
Otherwise set "none".
Map: "CBI", "crime branch", "police", "thana" -> authority police or cbi.
"paise bhejo", "transfer", "UPI", "account mein daalo" -> moneyRequest yes.
"kisi ko mat batana" -> secrecyDemand yes. "phone mat katna", "video on rakho"
-> stayOnCallDemand yes. "OTP", "PIN" -> credentialRequest yes.
"AnyDesk", "screen share", "app download" -> remoteAppRequest yes.
"bhej diye", "already paid", "transfer kar diya" -> moneyAlreadySent yes.
```

- Merge rule: a new value replaces an old value only if the old value is `'unknown'`.
- Exception: a yes or no answer to the last Ruko question always sets the field of that question.
- On a timeout or an invalid result, use the keyword fallback (`keywords.ts`). It has a minimum of 10 Hindi (Devanagari and Roman) and English keywords for each signal and each command.

### 8.11 Risk engine (server, pure function)

`evaluate(signals: Signals, ctx: CallContext): RiskResult`. No network calls. No randomness.

**Step 1. Hard rules (result HIGH).** Check in this order:

| ID | Condition | Playbook |
| --- | --- | --- |
| H1 | `authority` in {police, cbi, ed, narcotics, customs, court, trai, dot} AND (`moneyRequest`=yes OR `secrecyDemand`=yes OR `stayOnCallDemand`=yes) | `digital_arrest` |
| H2 | `credentialRequest`=yes | `bank_kyc_block` if authority is bank or rbi, else `generic` |
| H3 | `remoteAppRequest`=yes | `generic` |
| H4 | `payMethod` in {gift_card, crypto} | `generic` |
| H5 | `threat`=parcel_drugs | `parcel_drugs_customs` |
| H6 | `threat`=relative_in_danger AND `moneyRequest`=yes | `relative_emergency` |

**Step 2. Score**, if no hard rule is true:

| Signal | Points |
| --- | --- |
| `moneyRequest`=yes | 3 |
| `secrecyDemand`=yes | 3 |
| `stayOnCallDemand`=yes | 3 |
| `threat` not in {none, unknown} | 2 |
| `fakeDocuments`=yes | 2 |
| `ctx.international` = true | 2 |
| `urgency`=yes | 1 |
| `authority` not in {none, unknown, relative} | 1 |
| `channel`=whatsapp_video | 1 |
| `ctx.inContacts` = false | 1 |
| `elderInitiatedContact`=yes | -3 |
| `ctx.inContacts` = true | -1 |

Score 6 or more: HIGH. Score 3 to 5: MEDIUM. Score 2 or less: LOW.

**Step 3. Playbook.** Select the playbook with the most matched signals. On a tie, use the order of the `PlaybookId` type. If none matches, use `generic`.

**Step 4. Golden Hour override.** If `moneyAlreadySent`=yes, the dialogue goes to `GOLDEN_HOUR`. The risk stays as calculated.

### 8.12 Playbooks

| ID | Fact (English master text) |
| --- | --- |
| `digital_arrest` | Indian law has no "digital arrest". Police never ask for money on a call. |
| `bank_kyc_block` | Banks never ask for an OTP, a PIN or a password on a call. |
| `parcel_drugs_customs` | Customs and police do not settle a parcel case on a phone call. |
| `electricity_disconnection` | The electricity company does not cut power after one call. Check the bill on the official app. |
| `relative_emergency` | Fraudsters can copy a voice. Call your relative on the number you know. |
| `sim_block_trai` | TRAI does not block SIM cards by phone call. |
| `investment_trading` | Nobody can promise fixed high profit. Do not send money to a stranger's app. |
| `refund_wrong_transfer` | Nobody needs your PIN to send you money. |
| `generic` | A real officer never asks you to keep a secret from your family. |

Before the demo, check each fact against one official source (MHA, I4C, RBI or the police). Add the link in `playbooks.ts`.

### 8.13 Dialogue manager and templates (server)

```
LISTEN / ASK --(turn)-->
   userCommand = repeat         -> same state, reply = lastReply
   userCommand = slower         -> pace = 0.7, event pace, reply = lastReply
   userCommand = disconnect     -> event command disconnect, reply DISCONNECTING
   userCommand = return_to_call -> if result.risk = HIGH: reply RETURN_BLOCKED
                                   else: event command return_to_call, reply RETURNING
   userCommand = call_family    -> event command call_family, reply CALL_FAMILY
   userCommand = call_1930      -> event command call_1930
   userCommand = paid or moneyAlreadySent = yes -> GOLDEN_HOUR
   userCommand = stop           -> CLOSE
   empty transcript             -> same state, reply NOT_HEARD
   result = evaluate(signals, ctx)
   result.hardRule              -> VERDICT
   next question exists and asked < 3 -> ASK
   else                         -> VERDICT

VERDICT:
   HIGH   + autoAlert + familyToken -> reply VERDICT_HIGH + ALERT_SENDING, send alert, CLOSE
   HIGH   (no family)               -> reply VERDICT_HIGH, CLOSE
   MEDIUM + familyToken             -> reply VERDICT_MEDIUM + ALERT_OFFER -> ALERT_OFFER
   MEDIUM (no family)               -> reply VERDICT_MEDIUM, CLOSE
   LOW                              -> reply VERDICT_LOW, CLOSE
ALERT_OFFER: yes -> send alert, reply ALERT_SENDING, CLOSE.  no -> CLOSE
GOLDEN_HOUR: reply GOLDEN_HOUR, event golden_hour, alert with "MONEY SENT", CLOSE
CLOSE: the session stays open. Commands still work. Maximum 8 turns, then VERDICT.
```

Question order: `Q_MONEY` if `moneyRequest` is unknown. Then `Q_SECRECY` if `secrecyDemand` and `stayOnCallDemand` are both unknown. Then `Q_CREDENTIAL_APP` if `credentialRequest` and `remoteAppRequest` are both unknown. Never ask a question two times.

Tier 1 languages (`hi-IN`, `en-IN`): hand-written templates. Tier 2 (the other 9): at first use, translate the English template with `LLM_MODEL` (temperature 0) and cache it. Before the demo, a native speaker checks the demo languages.

| ID | English | Hindi |
| --- | --- | --- |
| Q_MONEY | Did they ask you to send money? | क्या उन्होंने पैसे भेजने को कहा? |
| Q_SECRECY | Did they tell you to tell nobody, or not to disconnect? | क्या उन्होंने कहा कि किसी को मत बताना, या फ़ोन मत काटना? |
| Q_CREDENTIAL_APP | Did they ask for an OTP, a PIN, or an app download? | क्या उन्होंने OTP, PIN, या कोई ऐप डाउनलोड करने को कहा? |
| VERDICT_HIGH (in call) | This is a scam. {fact} Touch the red button to disconnect. Do not pay. | यह धोखा है। {fact} लाल बटन दबाकर फ़ोन काटिए। पैसे मत भेजिए। |
| VERDICT_HIGH (after call) | This was a scam. {fact} Do not pay. Do not call them back. | यह धोखा था। {fact} पैसे मत भेजिए। उन्हें वापस फ़ोन मत कीजिए। |
| VERDICT_MEDIUM | This can be a scam. Do not pay. Talk to your family first. | यह धोखा हो सकता है। पैसे मत भेजिए। पहले परिवार से बात कीजिए। |
| VERDICT_LOW | I found no known scam pattern. Still, do not pay before you talk to your family. | मुझे कोई जाना-पहचाना धोखा नहीं दिखा। फिर भी, परिवार से बात किए बिना पैसे मत भेजिए। |
| ALERT_OFFER | Shall I send a message to {family}? Say yes or no. | क्या मैं {family} को खबर भेजूँ? हाँ या ना बोलिए। |
| ALERT_SENDING | I am sending a message to {family} now. | मैं अभी {family} को खबर भेज रही हूँ। |
| ALERT_SENT | I sent a message to {family}. | मैंने {family} को खबर भेज दी है। |
| ALERT_FAILED | I could not send the message. Touch "Call {family}". | मैं खबर नहीं भेज पाई। "{family} को फ़ोन करें" दबाइए। |
| DISCONNECTING | I am disconnecting the call. | मैं फ़ोन काट रही हूँ। |
| RETURNING | I am returning you to the call. The caller can hear you now. | मैं आपको वापस कॉल पर ले जा रही हूँ। अब सामने वाला आपको सुन सकता है। |
| RETURN_BLOCKED | This is a scam. To return, touch "Return to call" on the screen. | यह धोखा है। वापस जाने के लिए स्क्रीन पर "कॉल पर वापस" दबाइए। |
| CALL_FAMILY | I am disconnecting this call and calling {family}. | मैं यह फ़ोन काटकर {family} को फ़ोन लगा रही हूँ। |
| GOLDEN_HOUR | Call 1930 now. Then call your bank. The buttons are on the screen. | अभी 1930 पर फ़ोन कीजिए। फिर अपने बैंक को फ़ोन कीजिए। बटन स्क्रीन पर हैं। |
| DISCONNECTED_BY_CALLER | The caller disconnected. Tell me the rest. | सामने वाले ने फ़ोन काट दिया। बाकी बात मुझे बताइए। |
| NOT_HEARD | I did not hear you. Please say it again. | मैंने सुना नहीं। कृपया फिर से बोलिए। |

Greetings are static files on the phone (no server call):

| File | English | Hindi |
| --- | --- | --- |
| `greet-hold` | I am Ruko. The call is on hold. The caller cannot hear you. Tell me what they said. | मैं रुको हूँ। कॉल होल्ड पर है, सामने वाला आपको नहीं सुन सकता। बताइए, उन्होंने क्या कहा? |
| `greet-mute` | I am Ruko. Your microphone is off for the caller. The caller cannot hear you. Tell me what they said. | मैं रुको हूँ। सामने वाला आपको नहीं सुन सकता। बताइए, उन्होंने क्या कहा? |
| `greet-after` | I am Ruko. Tell me what the caller said. | मैं रुको हूँ। बताइए, फ़ोन करने वाले ने क्या कहा? |

### 8.14 Family service (server)

**Binding:**

1. Setup step 6 calls `POST /api/family/bind`. The server makes a 6-character code (A–Z without O and I, digits 2–9).
2. The server stores `{ code, elderName, chatId: null }` for 15 minutes. It returns `deepLink` (`https://t.me/<bot>?start=<code>`) and `qrSvg`.
3. The app shows the QR image. The family contact scans it. Telegram sends `/start <code>` to the webhook.
4. The server saves `chatId`. The bot replies: "You will get Ruko alerts for {elderName}."
5. The app polls `GET /api/family/bind/:code` every 2 s. On `bound`, it stores `familyToken` in DataStore.

**Family token:** `base64url(JSON{chatId, elderName, iat}) + "." + HMAC_SHA256(TOKEN_SECRET, payload)`.

**Alert:** a Hindi block, then an English block. Fields: risk, elder name, time (IST), caller number, "in contacts" yes/no, playbook label, up to 4 fired signals in plain words, money sent, the choice of the elder (disconnected, returned, still on hold), "Please call now". The app sends `elderChoice` when the elder chooses. If the alert went before the choice, the server sends a second short message with the choice.

**Limits:** a maximum of 3 alerts for each session and 10 for each family token in one hour.

### 8.15 Security

- Keep all API keys on the server.
- Session token = `HMAC_SHA256(TOKEN_SECRET, sessionId)`.
- Rate limits: 60 requests per minute for each IP address on `/api/v1/*`. 10 per minute on `/api/session` and `/api/family/bind`.
- Maximum audio upload: 2 MB.
- Check the Telegram secret token header on each webhook call.
- Android: `usesCleartextTraffic="false"`. The app accepts only the server domain over HTTPS.
- The web simulator sends `Permissions-Policy: microphone=(self)` and a strict `Content-Security-Policy`.

### 8.16 Logging

- Server: one JSON line for each turn: `sessionIdHash`, `mode`, `lang`, `turn`, `state`, `risk`, `playbook`, `sttMs`, `llmMs`, `ttsMs`, `fallbackUsed`.
- Android: Logcat tag `Ruko` with state changes and timings: `holdMessageMs`, `secureMs`, `endToFirstAudioMs`, `silenced`.
- Never log transcripts, names, phone numbers, chat IDs or audio.

### 8.17 Error handling

| Failure | Behaviour |
| --- | --- |
| Hold fails (no `STATE_HOLDING` in 3 s) | Call `unhold()` to cancel, then `setMuted(true)`. Play `greet-mute` |
| Microphone silenced | Touch mode (Flow E). The call stays on hold or muted |
| STT fails 2 times | NOT_HEARD. After 2 NOT_HEARD in a row, show the touch mode button at full size |
| LLM fails or times out | Keyword fallback |
| TTS fails | Show the caption. Vibrate. Continue |
| No internet during the Ruko panel | Touch mode with on-phone rules: the app has a Kotlin copy of the hard rules H1 to H6 and the static question files. It gives a verdict offline. It sends the alert when the internet returns |
| Telegram fails | Event `alert_failed`. Caption ALERT_FAILED, vibrate, large "Call {family}" button |
| SSE disconnects | Reconnect after 1 s, 2 s, then 4 s |
| Caller disconnects | Mode `after_call`. Play DISCONNECTED_BY_CALLER. Continue the session |
| Second incoming call during the Ruko panel | Telecom shows it as call waiting. Ruko ignores it until the panel closes |
| App process stops | The call continues on hold in Telecom. On restart, the in-call screen shows "Return to call" and "Disconnect" |

---

## 9. Integration and Test Design (ITD)

### 9.1 Day 1 spikes (go or no-go)

Do these tests first, on 3 phones: one Samsung, one Xiaomi or Redmi, one Motorola or Pixel, all Android 10 or newer. Use SIM cards from 2 different operators (for example Jio and Airtel).

| ID | Question | Pass | If it fails |
| --- | --- | --- | --- |
| S1 | Does the caller hear the hold message from the speaker? | Clear on 2 of 3 phones | Keep the design. The hold still protects the elder. Say in the demo that the message depends on the phone |
| S2 | Does `call.hold()` reach `STATE_HOLDING` on both operators? | Yes on 2 of 3 phones | Use `MUTE_VOICE` as the default |
| S3 | During hold, does `AudioRecord` get audio (not silenced, peak above -45 dBFS)? | Yes on 2 of 3 phones | Use `TOUCH_ONLY` on failed phones. Ruko still speaks to the elder |
| S4 | During mute, does `AudioRecord` get audio? | Record the result | Decides `MUTE_VOICE` or `TOUCH_ONLY` |
| S5 | During hold, can the caller hear Ruko's speaker audio? | Must be No on all phones | Stop. Do not continue until it is No |

Make the spike app with `RukoInCallService`, `CallController`, `HoldMessagePlayer` and a test `AudioRecord` only. Time limit: 4 hours.

### 9.2 Integration order

| Step | Integration | Pass condition |
| --- | --- | --- |
| I1 | Default phone app: role, dial pad, incoming screen, in-call screen | The phone makes and receives calls with Ruko as the phone app |
| I2 | Ruko touch: hold message, hold or mute, greeting | Sequence in section 8.5 completes on the 3 phones |
| I3 | Server shim with stubs + web simulator (auricle `testConnection()`) | `ok: true` for stt, llm and tts |
| I4 | Shim + Sarvam STT and TTS | T2 passes |
| I5 | Extractor + risk engine + dialogue | T1 and T3 pass |
| I6 | Android `VoiceEngine` + `RukoApiClient` + SSE | A full voice session on a held call gives a verdict |
| I7 | Verdict choices: disconnect, return, call family, 1930 | Each choice does the correct call action |
| I8 | Telegram binding and alert | A real Telegram account receives an alert within 5 s |
| I9 | Touch mode and offline rules | M2 passes |

### 9.3 Test levels

| ID | Level | Tool | What it tests | Pass condition |
| --- | --- | --- | --- | --- |
| T1 | Unit, server | Vitest | Risk engine (each hard rule, score band, call context points, playbook, Golden Hour), dialogue transitions and commands, templates, tokens | 100% pass. 95% line coverage on `risk/` and `dialog/` |
| T1A | Unit, Android | JUnit 4 | `RukoSessionMachine` transitions, offline hard rules (same cases as T1), `WavEncoder`, `ModeProbe` table | 100% pass |
| T2 | Contract | Vitest + `fetch` | Shim formats: multipart, SSE chunks, `[DONE]`, WAV, 401 | All pass |
| T3 | Evaluation | Vitest script | 40 written stories: 28 scams (all 8 playbooks, 3+ each), 12 genuine calls. 20 in Hindi or Hinglish, 12 in English, 8 in Tamil, Bengali or Marathi | Scams: HIGH or MEDIUM 90% or more. Genuine: HIGH 10% or less |
| T4 | Audio | Playwright on the web simulator, Chromium flags `--use-fake-device-for-media-stream --use-file-for-fake-audio-capture=<wav>` | 12 recorded stories, voice to verdict | Correct band on 10 of 12. Median `endToFirstAudioMs` 3.5 s or less |
| T5 | UI | Compose UI tests + Playwright (simulator) | Setup, in-call panel states (with a fake `CallController`), touch mode, Golden Hour | All pass |
| T6 | Accessibility | Android Accessibility Test Framework checks in Compose tests, Accessibility Scanner, axe on the simulator | All screens | Zero critical results |
| M1 | Manual | Real calls between two phones, TalkBack on | Flow A, B, E, F | Each step can be done |
| M2 | Manual | Airplane mode after the call is on hold | Touch mode, offline verdict, Golden Hour buttons | Pass |
| M3 | Manual | 3 older people (relatives, with consent) | Flow B on a staged scam call | 2 of 3 complete it without help |

### 9.4 Test data rules

- Write T3 stories as an older person speaks: out of order, with repeats and mixed languages.
- Do not use real names, real phone numbers or real account numbers.
- Get written consent before you record a voice. Delete the recordings after the hackathon.
- For staged calls, a team member is the "caller". Never call a real stranger.

### 9.5 Continuous integration

GitHub Actions on each push to `main`:

1. Server: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (T1, T2), `pnpm e2e` (simulator T5, T6).
2. Android: `./gradlew lint testDebugUnitTest assembleDebug` (T1A).

Run T3, T4 and all manual tests by hand before the demo.

---

## 10. Schedule and team

"A", "B" and "C" are the three team roles. With fewer people, one person does more than one role.

| Role | Responsibility |
| --- | --- |
| A, Android telephony and audio | Spikes, default phone app, `CallController`, hold message, `VoiceEngine`, `TtsPlayer`, `ModeProbe` |
| B, server brain | Shim, Sarvam adapters, extractor, keyword fallback, risk engine, playbooks, dialogue, templates, T1, T2, T3 |
| C, UI, family and simulator | Compose screens, design system, Lottie and icons, accessibility, Telegram, web simulator, T5, T6 |

| Day | A | B | C | End-of-day check |
| --- | --- | --- | --- | --- |
| 1 | Spikes S1–S5 (4 h). Then role request and dial pad | Server repo, Railway deploy, stub shim, types, risk engine + T1 | Compose theme, tokens, Lottie files (Creator MCP), icons, web simulator page with auricle | Spike results. Device mode default decided by the table in 9.1. I3 passes |
| 2 | Incoming and in-call screens, `CallController`, hold message | Sarvam STT and TTS, extractor, keyword fallback | Ruko panel states, captions, VerdictCard, ChoiceBar | I1, I2, I4 pass |
| 3 | `VoiceEngine`, `TtsPlayer`, `RukoApiClient`, SSE | Dialogue manager, templates, `scripts/gen-audio.ts`, T3 first run | Setup flow, touch mode, Golden Hour, Flow F | I5, I6 pass |
| 4 | `ModeProbe`, error handling, offline hard rules | Tune rules from T3, Tier 2 translation, security, logs | Telegram binding and alerts, settings, T5 | I7, I8, I9 pass |
| 5 | Tests on 3 phones, latency tuning | T3 final run, T4 runs, fact sources in playbooks | T6, TalkBack test, M3 test | All acceptance criteria in section 1.6 met |
| 6 | Demo APK, staged demo call | Demo script and stories | Demo video recording | Demo recorded |

### 10.1 Demo script (90 seconds)

1. Show the phone with Ruko as the phone app. A team member calls as "CBI officer".
2. The "elder" answers. The Ruko button shows.
3. The "caller" says: "You are under digital arrest. Do not disconnect. Transfer money now."
4. The elder touches Ruko. The caller's phone (on speaker for the audience) plays the hold message, then the hold tone.
5. The elder speaks in Hinglish. Ruko asks one question. Ruko says the HIGH verdict with the fact.
6. The family phone receives the Telegram alert.
7. The elder touches "Disconnect".
8. Repeat quickly with a genuine courier call to show the LOW verdict and "Return to call".

### 10.2 Definition of done

1. All the "must" items in section 1.4 work on at least 2 of the 3 test phones.
2. T1, T1A, T2, T5 and T6 pass in CI.
3. T3 and T4 meet the targets in section 1.6.
4. The demo script runs 3 times without a failure.
5. The README tells a new developer how to build the APK and run the server in less than 15 minutes.

---

## 11. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| The elder does not want to change the phone app | The family installs it. Ruko's dialer is simple, with large buttons. The elder can change back in Settings |
| The caller does not hear the hold message on some phones | Spike S1. The hold still protects the elder. The family hears the test in setup step 8 |
| Hold does not work on an operator or phone | Mute fallback. `ModeProbe` sets the mode for each phone |
| The microphone is silenced during hold or mute | `isClientSilenced()` check, then touch mode. Ruko still speaks |
| The caller hears the elder talk to Ruko | Spike S5 must pass. Ruko listens only after `STATE_HOLDING` or a confirmed mute |
| The elder returns to a scam call by mistake | After HIGH, return needs a confirmation touch. Voice cannot return |
| False HIGH on a genuine call | Several signals are needed. The elder can always return to the call. T3 has 12 genuine stories |
| Missed scam | Never say "safe". LOW still says "do not pay before you talk to your family" |
| WhatsApp scam calls | Out of scope for the call panel. "Check a call" (Flow F) works after the call |
| Telegram is less common than WhatsApp in India | Prototype only. "Call family" works for all families. Production uses the WhatsApp Business API |
| Play Store policy for phone apps | Not needed for the prototype (sideload). A store release needs a policy review |

---

## 12. Sources

- Android InCallService and the default phone app role: https://developer.android.com/reference/android/telecom/InCallService
- Android audio input sharing: https://developer.android.com/media/platform/sharing-audio-input
- AOSP concurrent capture during a call: https://source.android.com/docs/core/audio/concurrent
- AudioRecordingConfiguration (`isClientSilenced`): https://developer.android.com/reference/android/media/AudioRecordingConfiguration
- Audio injection into a call is not possible through public APIs (developer forum answer): https://www.b4x.com/android/forum/threads/radio-gaga.49942
- android-vad (Silero VAD for Android): https://github.com/gkonovalov/android-vad
- dotLottie Android: https://developers.lottiefiles.com/docs/dotlottie-player/dotlottie-android/
- auricle: https://www.npmjs.com/package/auricle and https://github.com/himanshu007-creator/auricle
- Sarvam speech-to-text: https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe
- Sarvam Bulbul text-to-speech: https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert.md
- LottieFiles MCP: https://docs.lottiefiles.com/en/platform/mcp
- Generative Icons: https://generativeicons.com/
- Digital arrest losses 2022 to May 2026: https://www.newsbytesapp.com/news/science/india-s-digital-arrest-scam-causes-4-000cr-losses-in-3-years/story
- Pune senior citizen losses: https://www.punekarnews.in/?p=245348
- Google scam detection in India (Pixel 9 only): https://www.storyboard18.com/digital/google-rolls-out-on-device-scam-detection-in-india-as-digital-fraud-losses-top-%e2%82%b970-billion-84553.htm
- Hackathon page: https://hackos.scaler.com/wispr/
