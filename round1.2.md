# Round 1 / Activity 2 — The builder prompt

Hackathon: Wispr, Everyday access track. Activity 2 asks for one artefact: the prompt we would
give an AI app builder to get a working prototype of Ruko.

Written in ASD-STE100 (Simplified Technical English): one instruction per sentence, active voice,
imperative mood, one word for one meaning.

Copy everything inside the block below.

---

```
Build Ruko, a "stop" button inside a phone call. An older person touches it. The caller goes
on hold. The person tells Ruko what the caller said. Ruko gives a calm verdict and alerts the
family.

**Stack.** Use Next.js, React, TypeScript and Tailwind. Capture audio with the Web Audio API.
Transcribe with Sarvam Saaras v3, mode=codemix. Speak with Sarvam Bulbul v3, pace 0.85. Extract
facts with one LLM call, temperature 0, strict JSON schema. Keep keys server-side. Store no
audio and no transcript. Production wraps this screen in an Android default-dialer app: only
InCallService can hold a real call. Simulate the hold here.

**Users.** Primary: a person aged 60 or more in India, often alone, on a low-cost phone. They
speak Hindi, Hinglish, English, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Gujarati,
Punjabi or Odia. They mix two languages in one sentence. They have strong regional accents. Many
hear poorly and read slowly. Secondary: an adult child in another city, who gets the alert.

**Screens.** Build five views: the in-call screen, a caller panel with six scammer lines, the
Ruko panel, Golden Hour, and the family alert.

**Voice flow.**
1. The call starts. Show the RUKO button. Enlarge it if the number is unknown. Vibrate once at
90 seconds.
2. The user touches RUKO. Play to the caller, 7 seconds: "कृपया लाइन पर बने रहिए। जानकारी की जाँच हो रही
है। Please stay on the line. We are checking the information." Never say "fraud".
3. Hold the call. Ruko says: "I am Ruko. The call is on hold. The caller cannot hear you. Tell me
what they said."
4. The user speaks freely: "Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang
raha hai." End the turn after 1000 ms of silence. Caption every sentence at 24 px.
5. Extract 14 facts: authority, threat, money request, pay method, secrecy demand, stay-on-call
demand, credential request, remote-app request, urgency, fake documents, money already sent,
amount, channel, and number source. Attribute every demand to the caller, not to the user.
6. Ask a maximum of three questions, one at a time, for example: "Did they tell you to tell
nobody?" Accept yes, no, or "I do not know". Never ask one question twice.
7. Decide with fixed rules, not with a guess. HIGH if the caller claims police, CBI, ED, customs,
court or TRAI and also demands money, secrecy or no disconnection. HIGH for a remote-app request,
a gift card, crypto, or a drugs-parcel threat. Otherwise score the facts: 6 or more is HIGH, 3 to
5 is MEDIUM, 2 or less is LOW.
8. Speak the verdict slowly and show it: "यह धोखा है। This is a scam. Indian law has no digital
arrest. Police never ask for money on a call. Touch the red button to disconnect." Never say
"safe". The lowest verdict is "I found no known scam pattern".
9. Show five buttons: Disconnect (red, left), Return to call, Call family, 1930, I already paid.
After HIGH, Return to call needs a second touch, and a voice command cannot return.
10. Give the user one sentence to say if they return: "I will call the police station myself."
Offer "Block this number".
11. Send the family a Telegram alert in Hindi and English: risk, time, caller number, pattern,
facts, and the choice of the user.
12. "I already paid" opens the Golden Hour screen: Call 1930, Call my bank, Call family. It works
offline.

**When things go wrong.**
- Noise: drop a segment below the noise floor. Say "There is noise. Come close, or touch the
buttons."
- Two bad transcripts: retry with automatic language detection. Then show a language button. Then
show five yes/no questions as buttons.
- Silence for 10 seconds: ask one yes/no question. After 20 seconds, show the buttons.
- Negation: ignore a keyword within four words of "nahi", "mat" or "not".
- Mixed language: keep the words as spoken. Never translate the user. Reply in the profile
language.
- Delivery OTP: a courier asks for it. Use MEDIUM, never HIGH. Say "Give a delivery OTP only at
your door. Never give a bank OTP."
- A number from a web search or an SMS link raises the risk. Only a contact or a bill lowers it.
- Video call: do not speak. Show captions and vibrate, because the caller watches the user.
- No internet: run the same rules in the browser. Send the alert later.
- The caller hangs up: continue. Say "The caller disconnected. Tell me the rest."

**Rules.** Text 20 px or more. Contrast 7:1. Give every voice action a button. No time limit.
Never ask for an OTP, PIN or Aadhaar number.
```

---

## Notes

Four defects in `Plan.MD` are corrected in this prompt:

1. **Delivery OTP.** `Plan.MD` rule H2 makes any credential request HIGH. Indian couriers ask for
   the delivery OTP on every parcel, so H2 would call each genuine delivery a scam. The prompt
   adds the courier exemption and keeps the bank-OTP warning.
2. **Number source.** `Plan.MD` subtracts 3 points when the elder placed the call. A senior who
   finds a fake bank helpline in a web search and dials it is the classic victim. The prompt makes
   the source of the number a fact: contacts or a bill lowers the risk, a search result or an SMS
   link raises it.
3. **Video calls.** In a digital-arrest case the fraudster keeps the victim on video for hours and
   can watch them touch Ruko. The prompt adds a silent path: captions and vibration only.
4. **Safe exit.** `Plan.MD` lets the user return to a known scam call with nothing to say, and lets
   the fraudster call again. The prompt gives one sentence to say, and a Block action.
