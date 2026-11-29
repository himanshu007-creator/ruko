# app-gotchas.md

Things that will bite you when Ruko becomes a real Android app. Each entry is a trap we hit, read
about, or can prove from the platform docs — not general advice. Written in the same Simplified
Technical English as `Plan.MD`.

Sections: [Android telephony](#1-android-telephony) · [Audio](#2-audio-the-hard-part) ·
[Speech](#3-speech-recognition) · [Elderly users](#4-elderly-users-what-the-research-says) ·
[Low literacy](#5-low-literacy-and-first-time-users) · [Risk engine](#6-risk-engine) ·
[Web prototype](#7-web-prototype) · [Privacy](#8-privacy-and-consent) · [Before the pilot](#9-before-any-real-pilot)

---

## 1. Android telephony

**Only the default phone app can hold a call.** `Call.hold()` and `setMuted()` come from
`InCallService`, which Android grants only to the app holding `ROLE_DIALER`. An overlay drawn with
`SYSTEM_ALERT_WINDOW` over the stock dialer cannot hold anything, so the caller would hear the
elder talking to Ruko. This single rule forces Ruko to be the phone app, which forces a dial pad, a
recent-calls list, an incoming-call screen and an in-call screen. Budget for that dialer.

**`CAPABILITY_HOLD` is not guaranteed.** Check `call.details.can(Call.Details.CAPABILITY_HOLD)`
before calling `hold()`. Some operators and some VoLTE stacks refuse. Fall back to `setMuted(true)`
and change the greeting, because muting does *not* silence the caller.

**Hold can time out.** Some networks drop or reconnect a call held for tens of seconds. Do not
assume the hold lasts as long as the elder talks. Plan a verdict in about 75 seconds, and re-check
`STATE_HOLDING` on every state callback.

**Dual SIM means two answers.** Hold may work on SIM 1 and fail on SIM 2. The device-mode probe in
`Plan.MD` §8.6 tests one SIM. Store the mode per `PhoneAccountHandle`, not per device.

**Emergency calls bypass you.** Android routes `112` and `108` to the preloaded dialer. Never try to
intercept them, and never put Ruko between an elder and an ambulance.

**Call waiting during a Ruko session.** A second incoming call arrives while the panel is open.
`Plan.MD` §8.17 ignores it — but it may be the family contact calling back after the alert. Compare
the number against the family contact and show an Answer button if it matches.

**Battery optimisation kills the session.** The foreground service needs
`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, especially on Xiaomi, Oppo, Vivo and Realme, whose OEM power
managers are more aggressive than stock Android. Ask during setup, not during a scam call.

**The Play Store treats phone apps as a special case.** A default-dialer app needs the
Default-Handler declaration and a policy review. Sideload for the prototype; start the review early
for anything real.

---

## 2. Audio, the hard part

**There is no public API to inject audio into a call.** The hold message cannot be sent "into" the
line digitally. It plays on the loudspeaker, and the microphone carries it to the caller. This is
why spike S1 exists, and why the message must be short and loud.

**Mute does not silence the caller — it silences you.** In `MUTE_VOICE` mode the fraudster keeps
shouting into the earpiece while Ruko listens, and that voice reaches `AudioRecord`. The extractor
then reads the *caller's* demands as the elder's words. Set `STREAM_VOICE_CALL` to 0 while Ruko
listens in mute mode, and restore it on return. **This is the most dangerous audio bug in the
design.** `Plan.MD` does not cover it.

**Android silences the microphone for apps with no visible screen.** The Ruko panel must stay
visible for the whole session. Combine this with the next item and you get a real failure.

**The proximity sensor blanks the screen at the ear.** The elder lifts the phone out of habit, the
screen goes dark, and the microphone goes silent. Release the proximity wake lock when the panel
opens, and if `isClientSilenced()` turns true mid-session, say "Take the phone away from your ear
and look at the screen", then fall back to touch mode.

**`isClientSilenced()` is the only honest microphone check.** Peak level alone is not enough: a
silenced client returns a valid buffer full of zeroes. Register an `AudioRecordingCallback` and
watch it for the whole session, not only at the start.

**Forcing the speaker route breaks hearing aids.** Many elders pair a Bluetooth hearing aid or a
neckband. Do not force `setAudioRoute(ROUTE_SPEAKER)` when a Bluetooth SCO device is connected —
play Ruko through it instead.

**OEM call recorders fight you for the microphone.** Concurrent capture rules decide who wins, and
the loser gets silence. Detect it, do not try to out-rank it.

**Acoustic echo cancellation is optional hardware.** `AcousticEchoCanceler.isAvailable()` returns
false on many low-cost phones. Without it, Ruko's own speech re-enters the microphone and triggers
false barge-in. Suppress barge-in for the first 1.5 seconds of each Ruko sentence, and require
continuous speech, not a single loud frame.

**Ramp the hold-message volume.** Jumping `STREAM_VOICE_CALL` to maximum beside an elderly ear is
painful. Ramp over about 300 ms.

---

## 3. Speech recognition

**Elders whisper, and VAD misses it.** The fraudster demanded secrecy, so the victim lowers their
voice even on hold. A Silero positive threshold of 0.5 may never fire. Lower the threshold after one
silent turn, apply automatic gain, and say plainly: "The caller cannot hear you. You can speak
normally."

**Pauses are not the end of a turn.** *"woh bola ki… … aur phir…"* is one sentence with two long
gaps. Ending the turn after 1 second cuts the elder off mid-story, which is exactly how a nervous
person speaks. Wait about 2 seconds, longer after a connector word, and let any new sound cancel the
countdown. v2 of the prototype does this in `src/lib/dialog/turn.ts`.

**The profile language is often wrong.** A `hi-IN` profile speaking Marathi yields garbage, and the
elder has no way to know why. After two empty or nonsense transcripts, retry with automatic language
detection and show a language button.

**Reported speech breaks attribution.** The elder quotes the fraudster in the first person: *"bola,
main CBI se hoon"*. Without an explicit attribution rule the extractor credits the elder with the
claim. State it in the system prompt: every demand belongs to the caller unless the elder clearly
says otherwise.

**Keyword matching without negation is a false-positive machine.** *"paise **nahi** maange"*
contains "paise" and would set `moneyRequest=yes`. Use a negation window of about four tokens around
*nahi*, *mat*, *na*, *not*, *didn't*.

**Indic numbers are not plain numerals.** *"do lakh"*, *"dhai lakh"*, *"2.5 lakh"*, *"पचास हज़ार"* all
mean an amount. Parse lakh and crore, in words and digits, in both scripts.

**Code-mixed output uses two scripts in one line.** Sarvam's `codemix` mode returns Devanagari and
Latin together. Every keyword list needs both: `पैसे` and `paise`, `ओटीपी` and `OTP`.

**Sarvam's synchronous endpoint caps at about 30 seconds.** Split longer audio at the lowest-energy
window, and keep segments to 25 seconds.

**Browser speech recognition needs HTTPS.** `getUserMedia` is blocked on insecure origins, so
testing the web prototype on a phone over `http://192.168.x.x` fails silently. Deploy behind TLS
before any phone test.

---

## 4. Elderly users: what the research says

**Touch targets: 44 dp is the floor, 48 dp is safer.** A 2025 review of senior mobile accessibility
settles on 44 × 44 dp with at least 8 dp between adjacent targets. Work on age-friendly touch
interfaces argues for about 10 mm × 10 mm to absorb hand tremor. Ruko's in-call button is 120 dp for
a reason.

**Tremor causes double-taps and drags, not clean taps.** Debounce every destructive control by about
600 ms, ignore a second tap within that window, and never place a destructive button where a
dismissive one was a moment earlier. Disconnect stays red and on the left on every screen.

**Spoken output is harder than spoken input.** Field studies with low-literacy and novice users in
India found speech came naturally as *input*, while spoken output was sometimes hard to follow. So
never let voice be the only channel: caption every sentence, keep the caption on screen, and offer
Repeat and Slower as buttons, not only as voice commands.

**Presbyopia, cataract and glare.** Age reduces contrast sensitivity before it reduces acuity, and
cataract scatters light, which makes thin grey-on-white text disappear. Body text at 20 px, captions
at 24 px, contrast at 7:1, and no pure-white backgrounds at full brightness.

**Colour alone never carries meaning.** Age-related yellowing of the lens shifts blue and green
perception. Every verdict needs an icon, a word and a colour. Ruko never uses green, because green
reads as "safe" and Ruko never says safe.

**Fear narrows attention.** A frightened person does not read a menu. After the verdict, show one
large action and move everything else behind a secondary control.

**Time pressure is the scammer's weapon, so Ruko must have none.** No countdowns, no auto-dismiss, no
timeout that loses the session.

---

## 5. Low literacy and first-time users

**Text-only interfaces are unusable for first-time low-literacy users**, and error-prone even for
literate novices. The practical rules from that work: graphical cues, voice annotation on every
element, local language throughout, no complex navigation, and a navigation tree no deeper than
about five levels with five to ten items per level. An Indian ATM pilot went further: avoid text
entirely and loop slow, simple spoken instructions.

**Icons are not universal.** A floppy disk, a hamburger or an abstract shield means nothing to
someone who has never used an app. Pair every icon with a word in the local script, and let the
screen title be spoken aloud.

**Numbers are the one literacy that usually survives.** Most people who cannot read text can read
digits — they dial phone numbers. Lean on `1930`, on the caller's number, and on amounts.

**Design for the "feature phone" mental model.** Green key answers, red key ends. Keep red for
hang-up everywhere, and never make a red button mean anything else.

**Assume someone else set the phone up.** The adult child installs Ruko, grants permissions and runs
the test call. The elder's first contact with Ruko is during a real scam. Nothing may require
configuration at that moment.

---

## 6. Risk engine

**Any `credentialRequest` cannot mean scam.** Indian couriers ask for a delivery OTP on every
parcel. A hard rule on OTP alone marks each genuine delivery as fraud and destroys trust. Treat a
plain courier OTP as the middle verdict, with the line "Give a delivery OTP only at your door. Never
give a bank OTP."

**"The elder placed the call" is not proof of safety.** A senior who searches for a bank helpline,
finds a planted number and dials it is the classic victim. Score the *source* of the number: a saved
contact or a printed bill lowers risk; a web search result or an SMS link raises it.

**A number in contacts can still be a fraudster.** The elder may have saved it last week as "Bank".
Cap the discount for a known contact, and never let it cancel a hard rule.

**Caller ID is spoofable.** A call can display `100`, a bank's real number, or a `+91` prefix from
abroad. Never treat the displayed number as evidence of identity.

**A verdict reached by exhaustion is not a clean verdict.** Eight turns with no signals currently
returns the lowest risk, which reads as reassurance. Say instead: "I could not understand enough. Do
not pay. Talk to your family."

**Never say "safe".** The lowest verdict is "no known scam pattern", and it still ends with "do not
pay before you talk to your family". A missed scam must not become permission.

---

## 7. Web prototype

**Sessions must not live in server memory on serverless.** Each Vercel function instance has its own
heap. Ruko seals the whole session into an AES-256-GCM bearer token instead, so any instance can
serve any turn. Set `SESSION_SECRET` explicitly, or a key rotation silently invalidates live
sessions.

**`speechSynthesis` sounds robotic and inconsistent.** Voice quality, language coverage and even
whether a voice exists vary by browser and OS. It is fine as a no-key fallback and wrong for a demo.

**`getVoices()` is empty on first call** in Chrome. Wait for the `voiceschanged` event.

**iOS Safari needs a user gesture before any audio.** The first `speak()` or `AudioContext.resume()`
must happen inside a tap handler, or everything is silent with no error.

**Reduced motion is a real setting, not a nicety.** Honour `prefers-reduced-motion` and show a still
frame of each Lottie animation.

---

## 8. Privacy and consent

**The elder must consent, not only the family.** It is the elder's voice and the elder's calls. A
consent screen answered by the adult child during setup is not consent. Add a first-run screen that
Ruko reads aloud.

**Never record the caller.** Ruko captures audio only while the call is held or muted. Recording the
other party raises consent law in several states and destroys the product's defence.

**Keep no transcripts.** Hold extracted facts only, in memory, for the session. Keep names, numbers,
chat IDs and audio out of every log line.

**The caller's number goes to exactly one place:** the family alert, so the family can report it.
Never to a log, never to analytics.

**Alerts are powerful and must be rate-limited.** Cap them per session and per family token, or a
confused elder triggers a dozen 3 a.m. messages.

---

## 9. Before any real pilot

1. Run spikes S1–S5 from `Plan.MD` §9.1 on three phones and two operators **before** writing
   anything else. If S5 fails — if the caller can hear Ruko — stop.
2. Check every playbook fact against an official source (MHA, I4C, RBI or state police) and keep the
   link next to the text. A wrong "fact" spoken in a crisis is worse than silence.
3. Test with three real people aged 60+, with consent, on a staged call. Two of three must finish
   without help.
4. Never call a real stranger during testing. A team member plays the fraudster.
5. Decide, in writing, what happens when Ruko is wrong. It will be.

---

**Sources.** [Senior mobile accessibility recommendations (arXiv 2025)](https://arxiv.org/html/2504.12690v1) ·
[Touchscreen design guidelines for older adults (arXiv)](https://arxiv.org/pdf/1703.06317) ·
[Medhi & Thies, UI design for low-literate and novice users](https://courses.cs.washington.edu/courses/cse490c/18au/readings/medhi-thies-2015.pdf) ·
[Actionable UI guidelines for smartphone users in India (CSCW 2021)](https://anupriyatuli.github.io/publications/2021_CSCW.pdf) ·
[Android InCallService](https://developer.android.com/reference/android/telecom/InCallService) ·
[AudioRecordingConfiguration](https://developer.android.com/reference/android/media/AudioRecordingConfiguration) ·
[Sharing audio input](https://developer.android.com/media/platform/sharing-audio-input) ·
[Sarvam speech-to-text](https://docs.sarvam.ai/api-reference-docs/models/saaras)
