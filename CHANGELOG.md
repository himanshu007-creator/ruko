# Changelog

## 2.0.0

### New
- **Landing page** (`/`): a visual, short page with an animated phone that plays the whole story, the Ruko mascot, live counters, a "how it decides" diagram and a language marquee. It's a static Server Component; only small islands hydrate.
- **Live demo** (`/demo`), mobile first:
  - On a phone the screen is the elder's phone: full screen, with a status bar and a "Demo remote" island.
  - One-tap scam call with a ringtone, vibration, slide to answer and a self-playing scammer script.
  - The RUKO button morphs into the hold screen.
  - A voice orb that follows the voice in real time, captions that appear word by word, and a pinned verdict card.
  - The family alert drops in as a notification.
  - On desktop: the scammer's remote, the elder's phone, and the family's phone side by side.
- **auricle VAD** (Rust/WASM) for listening when the server can transcribe audio, with our energy VAD as a fallback and browser speech in keyless mode. All three are behind one `Listener` interface.
- **Patient turn-taking for elders**:
  - Waits 2 s of silence (3.5 s after "aur / ki / and…"), and pauses join into one turn.
  - A gold patience ring while waiting, and a **Done / बस** button.
- **Groq**: `GROQ_API_KEY` alone powers fact extraction (`openai/gpt-oss-120b`, strict JSON) and speech-to-text (Whisper `whisper-large-v3`). It's read only on the server and set as a Vercel Sensitive variable.
- **Stateless sessions**: the session is sealed into an AES-256-GCM token, so the app works on Vercel serverless as well as in one Docker container. `vercel.json` sets the Mumbai region.
- **Lottie animations** made in code (`pnpm lottie`): a mascot with five states, hold music, alert sent, and a heartbeat. LottieFiles Generative Icons are used for animated icons, and the dotLottie WASM is self-hosted.
- Motion animations, shadcn/ui components, `next/font` (Plus Jakarta Sans and Noto Sans Devanagari), a PWA manifest and icons, wake lock during calls, and immutable caching for animation assets.

### Fixed
- The family alert from **Check a call** was rejected by the alert API: the caller label was longer than 20 characters.
- The "key not set" caption no longer says "on the right" on phones.

### Tests
- 111 tests, up from 77. New tests cover turn timing, the turn assembler, sealed tokens, provider resolution, the Groq Whisper request, and the alert route. The evaluation gates stay at 100 % / 0 % / 100 %.
